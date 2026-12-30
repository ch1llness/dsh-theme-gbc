import { CUSTOM_WALLPAPER_KEY } from '../shared/constants.js';
import type { GbcPresetId } from '../shared/prefs.js';

declare const __GBC_WALLPAPER_MANIFEST__: Record<GbcPresetId, string> | undefined;
declare const __dshResolveAsset: ((relPath: string) => string) | null | undefined;

export const HOST_MEDIA_PREFIX = '/dsh-theme-gbc/media';

const FALLBACK_MANIFEST: Record<GbcPresetId, string> = {
  togenashi: 'plugins/dsh-theme-gbc/assets/wallpapers/togenashi.jpg',
  nina: 'plugins/dsh-theme-gbc/assets/wallpapers/nina.jpg',
  momoka: 'plugins/dsh-theme-gbc/assets/wallpapers/momoka.jpg',
  subaru: 'plugins/dsh-theme-gbc/assets/wallpapers/subaru.jpg',
  tomo: 'plugins/dsh-theme-gbc/assets/wallpapers/tomo.jpg',
  rupa: 'plugins/dsh-theme-gbc/assets/wallpapers/rupa.jpg',
};

export interface HostMediaEntry {
  customUrl: string | null;
  customKind: 'video' | 'image' | null;
  builtinVideoUrl: string | null;
}

export interface ResolvedWallpaperMedia {
  kind: 'video' | 'image';
  url: string;
  posterUrl: string;
  isCustom: boolean;
}

let hostMediaCatalog: Partial<Record<GbcPresetId, HostMediaEntry>> = {};
let hostStartupVideoUrl: string | null = null;

export function getStartupVideoUrl(): string | null {
  return hostStartupVideoUrl;
}

function getManifest(): Record<GbcPresetId, string> {
  if (typeof __GBC_WALLPAPER_MANIFEST__ === 'object' && __GBC_WALLPAPER_MANIFEST__ !== null) {
    return __GBC_WALLPAPER_MANIFEST__;
  }
  return FALLBACK_MANIFEST;
}

export function getBuiltinWallpaperUrl(preset: GbcPresetId): string {
  const rel = getManifest()[preset] ?? FALLBACK_MANIFEST[preset];
  try {
    if (typeof __dshResolveAsset === 'function') {
      return __dshResolveAsset(rel);
    }
  } catch {
    // Fall back to relative URL.
  }
  return rel;
}

type CustomWallpaperMap = Partial<Record<GbcPresetId, string>>;

function readLocalCustomMap(): CustomWallpaperMap {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(CUSTOM_WALLPAPER_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as CustomWallpaperMap) : {};
  } catch {
    return {};
  }
}

function writeLocalCustomMap(map: CustomWallpaperMap): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(CUSTOM_WALLPAPER_KEY, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}

export async function refreshHostMediaCatalog(): Promise<boolean> {
  if (typeof fetch !== 'function') return false;
  try {
    const res = await fetch(`${HOST_MEDIA_PREFIX}/status`, { cache: 'no-store' });
    if (!res.ok) return false;
    const data = (await res.json()) as {
      ok?: boolean;
      catalog?: Partial<Record<GbcPresetId, HostMediaEntry>>;
      startupVideoUrl?: string | null;
    };
    if (data?.ok && data.catalog) {
      hostMediaCatalog = data.catalog;
      hostStartupVideoUrl =
        typeof data.startupVideoUrl === 'string' && data.startupVideoUrl.length > 0
          ? data.startupVideoUrl
          : null;
      return true;
    }
  } catch {
    // Host media route may be unavailable in pure static previews.
  }
  return false;
}

export async function uploadCustomMedia(
  preset: GbcPresetId,
  file: File,
): Promise<{ ok: boolean; message: string }> {
  const name = file.name || '';
  const dot = name.lastIndexOf('.');
  const ext = dot >= 0 ? name.slice(dot).toLowerCase() : '';
  const allowed = ['.mp4', '.webm', '.webp', '.gif', '.jpg', '.jpeg', '.png'];
  if (!allowed.includes(ext)) {
    return { ok: false, message: '仅支持 MP4 / WebM / 动态 WebP / GIF / JPG / PNG 格式。' };
  }

  // Prefer Host streaming upload route (supports up to 80MB real MP4/WebM live wallpapers)
  if (typeof fetch === 'function') {
    try {
      const res = await fetch(
        `${HOST_MEDIA_PREFIX}/upload?preset=${encodeURIComponent(preset)}&ext=${encodeURIComponent(ext)}`,
        {
          method: 'POST',
          headers: { 'content-type': file.type || 'application/octet-stream' },
          body: file,
        },
      );
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; url?: string; kind?: 'video' | 'image' };
        if (data?.ok && data.url) {
          hostMediaCatalog[preset] = {
            ...(hostMediaCatalog[preset] ?? { builtinVideoUrl: null, customKind: null, customUrl: null }),
            customUrl: data.url,
            customKind: data.kind ?? (ext === '.mp4' || ext === '.webm' ? 'video' : 'image'),
          };
          // Clear legacy localStorage image if Host route handled it
          setLocalCustomImage(preset, null);
          return {
            ok: true,
            message:
              data.kind === 'video'
                ? '已导入真·动态视频壁纸（原生 60fps 循环播放）！'
                : '已导入自定义壁纸！',
          };
        }
      }
    } catch {
      // Fall back to localStorage for small images when host route is absent
    }
  }

  if (ext === '.mp4' || ext === '.webm') {
    return {
      ok: false,
      message: '视频壁纸需要 DSH Host 媒体路由可用（请在完整 DSH 桌面端/Web 服务中导入）。',
    };
  }
  if (file.size > 3.5 * 1024 * 1024) {
    return { ok: false, message: '当前离线回退模式下图片上限为 3.5 MB，请压缩后重试。' };
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        resolve({ ok: false, message: '读取图片失败。' });
        return;
      }
      const saved = setLocalCustomImage(preset, reader.result);
      resolve(
        saved
          ? { ok: true, message: '已导入自定义壁纸！' }
          : { ok: false, message: '浏览器本地存储空间不足。' },
      );
    };
    reader.onerror = () => resolve({ ok: false, message: '读取文件失败。' });
    reader.readAsDataURL(file);
  });
}

export async function clearCustomMedia(preset: GbcPresetId): Promise<void> {
  setLocalCustomImage(preset, null);
  if (hostMediaCatalog[preset]) {
    hostMediaCatalog[preset] = {
      ...hostMediaCatalog[preset]!,
      customUrl: null,
      customKind: null,
    };
  }
  if (typeof fetch === 'function') {
    try {
      await fetch(`${HOST_MEDIA_PREFIX}/custom?preset=${encodeURIComponent(preset)}`, {
        method: 'DELETE',
      });
    } catch {
      // Ignore if host route unavailable.
    }
  }
}

export function setLocalCustomImage(preset: GbcPresetId, dataUrl: string | null): boolean {
  const map = readLocalCustomMap();
  if (!dataUrl) delete map[preset];
  else map[preset] = dataUrl;
  return writeLocalCustomMap(map);
}

export function hasCustomMedia(preset: GbcPresetId): boolean {
  const entry = hostMediaCatalog[preset];
  if (entry?.customUrl) return true;
  const local = readLocalCustomMap()[preset];
  return typeof local === 'string' && local.length > 0;
}

export function resolveWallpaperMedia(preset: GbcPresetId): ResolvedWallpaperMedia {
  const posterUrl = getBuiltinWallpaperUrl(preset);
  const entry = hostMediaCatalog[preset];

  // 1. User-uploaded custom video or image on Host media directory
  if (entry?.customUrl) {
    return {
      kind: entry.customKind === 'video' ? 'video' : 'image',
      url: entry.customUrl,
      posterUrl,
      isCustom: true,
    };
  }

  // 2. LocalStorage custom image fallback
  const local = readLocalCustomMap()[preset];
  if (typeof local === 'string' && local.length > 0) {
    return {
      kind: 'image',
      url: local,
      posterUrl,
      isCustom: true,
    };
  }

  // 3. Built-in MP4/WebM live video bundled in lib/assets/videos/<preset>.mp4
  if (entry?.builtinVideoUrl) {
    return {
      kind: 'video',
      url: entry.builtinVideoUrl,
      posterUrl,
      isCustom: false,
    };
  }

  // 4. Built-in canon-accurate GBC anime wallpaper (animated by WebGL living shader!)
  return {
    kind: 'image',
    url: posterUrl,
    posterUrl,
    isCustom: false,
  };
}

export function resolveThumbnailUrl(preset: GbcPresetId): string {
  const media = resolveWallpaperMedia(preset);
  return media.kind === 'image' ? media.url : media.posterUrl;
}
