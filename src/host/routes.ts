import {
  createReadStream,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { homedir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PACKAGE_NAME } from '../shared/constants.js';
import { PRESET_IDS, type GbcPresetId } from '../shared/prefs.js';

export const ROUTE_PREFIX = '/dsh-theme-gbc';

const ALLOWED_MEDIA_MIME: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

const MAX_UPLOAD_BYTES = 80 * 1024 * 1024; // 80 MiB max for local MP4/WebM live wallpapers

interface WebServerLike {
  register: (route: {
    kind: 'exact' | 'prefix';
    path: string;
    handler: (req: IncomingMessage, res: ServerResponse, peer?: unknown) => void | Promise<void>;
  }) => (() => void) | void;
}

interface HostRouteContext {
  get?: (key: string) => unknown;
  logger?: { warn?: (msg: string) => void };
}

function isLoopback(addr: string | undefined): boolean {
  if (!addr) return false;
  const plain = addr.startsWith('::ffff:') ? addr.slice(7) : addr;
  return plain === '::1' || /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(plain);
}

function checkAllowed(ctx: HostRouteContext, req: IncomingMessage, peer?: unknown): number | null {
  if (peer !== undefined) {
    if (peer === null || typeof peer !== 'object') return 403;
    const p = peer as { signal?: { aborted?: boolean }; principal?: { kind?: string } };
    if (p.signal?.aborted === true) return 403;
    return p.principal?.kind === 'owner' ? null : 403;
  }
  const connection = ctx.get?.('connection') as
    | { requestRejection?: (r: IncomingMessage) => number | undefined }
    | undefined;
  if (typeof connection?.requestRejection === 'function') {
    const code = connection.requestRejection(req);
    return code === undefined ? null : code;
  }
  if (!isLoopback(req.socket?.remoteAddress)) return 403;
  const site = req.headers['sec-fetch-site'];
  if (site !== undefined && site !== 'same-origin' && site !== 'none') return 403;
  return null;
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = Buffer.from(JSON.stringify(payload));
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(body.byteLength),
    'cache-control': 'no-store',
  });
  res.end(body);
}

function getPackageRoot(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  return resolve(here, '..', '..');
}

function getUserMediaDir(ctx: HostRouteContext): string {
  const resolver = ctx.get?.('dshHomePath') as ((...segs: string[]) => string) | undefined;
  if (typeof resolver === 'function') return resolver(PACKAGE_NAME, 'media');
  return join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), PACKAGE_NAME, 'media');
}

function findMediaFile(dir: string, stem: string): { filePath: string; ext: string } | null {
  if (!existsSync(dir)) return null;
  for (const ext of ['.mp4', '.webm', '.webp', '.gif', '.jpg', '.jpeg', '.png']) {
    const candidate = join(dir, `${stem}${ext}`);
    if (existsSync(candidate)) return { filePath: candidate, ext };
  }
  return null;
}

function streamMediaWithRange(
  req: IncomingMessage,
  res: ServerResponse,
  filePath: string,
  mime: string,
  cacheControl = 'no-cache',
): void {
  const stat = statSync(filePath, { throwIfNoEntry: false });
  if (!stat || !stat.isFile()) {
    res.writeHead(404);
    res.end();
    return;
  }

  const total = stat.size;
  const method = req.method ?? 'GET';
  const rangeHeader = req.headers.range;

  const pipeCleanly = (start?: number, end?: number): void => {
    const stream =
      start !== undefined && end !== undefined
        ? createReadStream(filePath, { start, end })
        : createReadStream(filePath);
    const cleanup = (): void => {
      if (!stream.destroyed) stream.destroy();
    };
    res.on('close', cleanup);
    stream.on('error', () => {
      cleanup();
      if (!res.writableEnded) res.end();
    });
    stream.pipe(res);
  };

  if (typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (match) {
      const start = match[1] === '' ? 0 : Number.parseInt(match[1], 10);
      const end = match[2] === '' ? total - 1 : Math.min(total - 1, Number.parseInt(match[2], 10));
      if (Number.isFinite(start) && Number.isFinite(end) && start <= end && start < total) {
        const chunkLen = end - start + 1;
        res.writeHead(206, {
          'content-type': mime,
          'content-range': `bytes ${start}-${end}/${total}`,
          'accept-ranges': 'bytes',
          'content-length': String(chunkLen),
          'cache-control': cacheControl,
        });
        if (method === 'HEAD') {
          res.end();
          return;
        }
        pipeCleanly(start, end);
        return;
      }
    }
  }

  res.writeHead(200, {
    'content-type': mime,
    'accept-ranges': 'bytes',
    'content-length': String(total),
    'cache-control': cacheControl,
  });
  if (method === 'HEAD') {
    res.end();
    return;
  }
  pipeCleanly();
}

function readBody(req: IncomingMessage, limit: number): Promise<Buffer | null> {
  return new Promise((settle) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let exceeded = false;
    req.on('data', (chunk: Buffer | string) => {
      if (exceeded) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buf.length;
      if (size > limit) {
        exceeded = true;
        settle(null);
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (!exceeded) settle(Buffer.concat(chunks));
    });
    req.on('error', () => {
      if (!exceeded) settle(null);
    });
  });
}

function clearPresetCustomFiles(dir: string, preset: GbcPresetId): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    const ext = extname(entry).toLowerCase();
    if (entry === `${preset}${ext}` && Object.hasOwn(ALLOWED_MEDIA_MIME, ext)) {
      rmSync(join(dir, entry), { force: true });
    }
  }
}

export function registerMediaRoutes(
  ctx: HostRouteContext,
  scope: {
    webServer?: WebServerLike;
    effect?: (fn: () => (() => void) | void, label?: string) => void;
  },
): void {
  const server = scope.webServer;
  if (!server || typeof server.register !== 'function' || typeof scope.effect !== 'function') {
    return;
  }

  const builtinVideoDir = join(getPackageRoot(), 'lib', 'assets', 'videos');

  scope.effect(() => {
    const dispose = server.register({
      kind: 'prefix',
      path: ROUTE_PREFIX,
      handler: async (req, res, peer) => {
        const denied = checkAllowed(ctx, req, peer);
        if (denied !== null) {
          sendJson(res, denied, { ok: false, error: 'forbidden' });
          return;
        }

        const url = new URL(req.url ?? '/', 'http://local');
        const sub = url.pathname.slice(ROUTE_PREFIX.length);
        const method = req.method ?? 'GET';
        const userDir = getUserMediaDir(ctx);

        // GET /dsh-theme-gbc/media/status -> reports built-in videos & user-uploaded custom media per preset
        if (sub === '/media/status' && (method === 'GET' || method === 'HEAD')) {
          const catalog: Record<
            string,
            { customUrl: string | null; customKind: 'video' | 'image' | null; builtinVideoUrl: string | null }
          > = {};
          for (const preset of PRESET_IDS) {
            const custom = findMediaFile(userDir, preset);
            const builtinVid = findMediaFile(builtinVideoDir, preset);
            const customStat = custom ? statSync(custom.filePath, { throwIfNoEntry: false }) : null;
            const builtinStat = builtinVid ? statSync(builtinVid.filePath, { throwIfNoEntry: false }) : null;
            const customKind = custom
              ? custom.ext === '.mp4' || custom.ext === '.webm'
                ? 'video'
                : 'image'
              : null;
            catalog[preset] = {
              customUrl: custom
                ? `${ROUTE_PREFIX}/media/custom/${preset}${custom.ext}?v=${Math.round(customStat?.mtimeMs ?? 0)}`
                : null,
              customKind,
              builtinVideoUrl:
                builtinVid && (builtinVid.ext === '.mp4' || builtinVid.ext === '.webm')
                  ? `${ROUTE_PREFIX}/media/builtin/${preset}${builtinVid.ext}?v=${Math.round(builtinStat?.mtimeMs ?? 0)}`
                  : null,
            };
          }
          const startupVid = findMediaFile(builtinVideoDir, 'startup');
          const startupStat = startupVid ? statSync(startupVid.filePath, { throwIfNoEntry: false }) : null;
          const startupVideoUrl =
            startupVid && (startupVid.ext === '.mp4' || startupVid.ext === '.webm')
              ? `${ROUTE_PREFIX}/media/builtin/startup${startupVid.ext}?v=${Math.round(startupStat?.mtimeMs ?? 0)}`
              : null;
          sendJson(res, 200, { ok: true, catalog, startupVideoUrl });
          return;
        }

        // GET /dsh-theme-gbc/media/custom/<preset>.<ext>
        if (sub.startsWith('/media/custom/') && (method === 'GET' || method === 'HEAD')) {
          const filename = sub.slice('/media/custom/'.length);
          const ext = extname(filename).toLowerCase();
          const stem = filename.slice(0, -ext.length) as GbcPresetId;
          if (!filename.includes('/') && (PRESET_IDS as readonly string[]).includes(stem) && ALLOWED_MEDIA_MIME[ext]) {
            const target = join(userDir, `${stem}${ext}`);
            streamMediaWithRange(req, res, target, ALLOWED_MEDIA_MIME[ext]);
            return;
          }
          res.writeHead(404);
          res.end();
          return;
        }

        // GET /dsh-theme-gbc/media/builtin/<preset|startup>.<ext>
        if (sub.startsWith('/media/builtin/') && (method === 'GET' || method === 'HEAD')) {
          const filename = sub.slice('/media/builtin/'.length);
          const ext = extname(filename).toLowerCase();
          const stem = filename.slice(0, -ext.length);
          const isAllowedStem =
            stem === 'startup' || (PRESET_IDS as readonly string[]).includes(stem);
          if (!filename.includes('/') && isAllowedStem && ALLOWED_MEDIA_MIME[ext]) {
            const target = join(builtinVideoDir, `${stem}${ext}`);
            streamMediaWithRange(req, res, target, ALLOWED_MEDIA_MIME[ext], 'public, max-age=86400');
            return;
          }
          res.writeHead(404);
          res.end();
          return;
        }

        // POST /dsh-theme-gbc/media/upload?preset=<id>&ext=<.mp4|.webm|.webp|.gif|.jpg|.png>
        if (sub === '/media/upload' && method === 'POST') {
          const preset = url.searchParams.get('preset') as GbcPresetId;
          const ext = (url.searchParams.get('ext') ?? '').toLowerCase();
          if (!(PRESET_IDS as readonly string[]).includes(preset) || !ALLOWED_MEDIA_MIME[ext]) {
            sendJson(res, 400, { ok: false, error: 'invalid preset or media extension' });
            return;
          }
          const body = await readBody(req, MAX_UPLOAD_BYTES);
          if (body === null || body.byteLength === 0) {
            sendJson(res, 413, { ok: false, error: 'file empty or exceeds 80 MiB limit' });
            return;
          }
          mkdirSync(userDir, { recursive: true });
          clearPresetCustomFiles(userDir, preset);
          const dest = join(userDir, `${preset}${ext}`);
          writeFileSync(dest, body);
          const kind = ext === '.mp4' || ext === '.webm' ? 'video' : 'image';
          sendJson(res, 200, {
            ok: true,
            url: `${ROUTE_PREFIX}/media/custom/${preset}${ext}?v=${Date.now()}`,
            kind,
          });
          return;
        }

        // DELETE /dsh-theme-gbc/media/custom?preset=<id>
        if (sub === '/media/custom' && method === 'DELETE') {
          const preset = url.searchParams.get('preset') as GbcPresetId;
          if (!(PRESET_IDS as readonly string[]).includes(preset)) {
            sendJson(res, 400, { ok: false, error: 'invalid preset' });
            return;
          }
          clearPresetCustomFiles(userDir, preset);
          sendJson(res, 200, { ok: true });
          return;
        }

        res.writeHead(404);
        res.end();
      },
    });

    return typeof dispose === 'function' ? dispose : undefined;
  }, `${PACKAGE_NAME}: live video/media routes`);
}
