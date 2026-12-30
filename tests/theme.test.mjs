import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function hexToRgb(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return null;
  const n = Number.parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA, hexB) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  assert.ok(a && b, `Expected hex colors, got ${hexA} and ${hexB}`);
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function createFakeDom() {
  const elementsById = new Map();
  const bodyAttrs = new Map();
  const bodyChildren = [];
  const headChildren = [];

  function makeElement(tag) {
    const nodeAttrs = new Map();
    const children = [];
    const el = {
      tagName: tag.toUpperCase(),
      id: '',
      className: '',
      src: '',
      alt: '',
      decoding: '',
      textContent: '',
      width: 0,
      height: 0,
      style: {},
      isConnected: false,
      children,
      setAttribute(k, v) {
        nodeAttrs.set(k, String(v));
        if (k === 'id') this.id = String(v);
      },
      getAttribute(k) {
        return nodeAttrs.has(k) ? nodeAttrs.get(k) : null;
      },
      hasAttribute(k) {
        return nodeAttrs.has(k);
      },
      removeAttribute(k) {
        nodeAttrs.delete(k);
      },
      appendChild(child) {
        children.push(child);
        child.isConnected = true;
        if (child.id) elementsById.set(child.id, child);
        return child;
      },
      getContext() {
        return null;
      },
      pause() {},
      play() {
        return Promise.resolve();
      },
      load() {},
      remove() {
        this.isConnected = false;
        if (this.id) elementsById.delete(this.id);
        const hi = headChildren.indexOf(this);
        if (hi !== -1) headChildren.splice(hi, 1);
        const bi = bodyChildren.indexOf(this);
        if (bi !== -1) bodyChildren.splice(bi, 1);
      },
    };
    return el;
  }

  const body = {
    firstChild: null,
    setAttribute(k, v) {
      bodyAttrs.set(k, String(v));
    },
    getAttribute(k) {
      return bodyAttrs.has(k) ? bodyAttrs.get(k) : null;
    },
    hasAttribute(k) {
      return bodyAttrs.has(k);
    },
    removeAttribute(k) {
      bodyAttrs.delete(k);
    },
    insertBefore(node) {
      bodyChildren.unshift(node);
      node.isConnected = true;
      if (node.id) elementsById.set(node.id, node);
      this.firstChild = bodyChildren[0] ?? null;
      return node;
    },
  };

  const head = {
    appendChild(node) {
      headChildren.push(node);
      node.isConnected = true;
      if (node.id) elementsById.set(node.id, node);
      return node;
    },
  };

  const document = {
    body,
    head,
    hidden: false,
    getElementById(id) {
      return elementsById.get(id) ?? null;
    },
    createElement(tag) {
      return makeElement(tag);
    },
    addEventListener() {},
    removeEventListener() {},
  };

  return { document, body, elementsById };
}

test('Build emits all 6 content-hashed GBC wallpapers and all 6 1080p live MP4 loops', () => {
  const dir = path.join(root, 'lib', 'assets', 'wallpapers');
  const files = fs.readdirSync(dir);
  for (const id of ['togenashi', 'nina', 'momoka', 'subaru', 'tomo', 'rupa']) {
    const match = files.find((f) => new RegExp(`^${id}-[0-9a-f]{12}\\.jpg$`).test(f));
    assert.ok(match, `Expected hashed wallpaper for ${id} in lib/assets/wallpapers/`);
  }

  const vidDir = path.join(root, 'lib', 'assets', 'videos');
  assert.ok(fs.existsSync(vidDir), 'Expected lib/assets/videos/ directory');
  for (const id of ['startup', 'togenashi', 'nina', 'momoka', 'subaru', 'tomo', 'rupa']) {
    const vidPath = path.join(vidDir, `${id}.mp4`);
    assert.ok(fs.existsSync(vidPath), `Expected built-in live video ${id}.mp4 in lib/assets/videos/`);
    assert.ok(fs.statSync(vidPath).size > 100_000, `Expected non-empty MP4 for ${id}`);
  }
});

test('Host /dsh-theme-gbc media routes report all 6 built-in videos and stream HTTP 206 Range chunks', async () => {
  const hostMod = await import(new URL('../lib/host/index.js', import.meta.url));
  let routeHandler = null;
  hostMod.apply({
    fiber: { id: 'ui-theme-gbc' },
    inject(deps, cb) {
      if (deps.includes('webServer')) {
        cb({
          webServer: {
            register(route) {
              routeHandler = route.handler;
              return () => {};
            },
          },
          effect(fn) {
            fn();
          },
        });
      }
    },
  });
  assert.equal(typeof routeHandler, 'function');

  // 1. Check /media/status returns builtinVideoUrl for all 6 presets
  let statusResCode = 0;
  let statusBody = Buffer.alloc(0);
  await routeHandler(
    { method: 'GET', url: '/dsh-theme-gbc/media/status', headers: {}, socket: { remoteAddress: '127.0.0.1' } },
    {
      writeHead(code) {
        statusResCode = code;
      },
      end(chunk) {
        if (chunk) statusBody = Buffer.from(chunk);
      },
    },
    { principal: { kind: 'owner' } },
  );
  assert.equal(statusResCode, 200);
  const parsed = JSON.parse(statusBody.toString('utf8'));
  assert.equal(parsed.ok, true);
  for (const id of ['togenashi', 'nina', 'momoka', 'subaru', 'tomo', 'rupa']) {
    assert.ok(
      parsed.catalog[id]?.builtinVideoUrl?.startsWith(`/dsh-theme-gbc/media/builtin/${id}.mp4?v=`),
      `Expected builtinVideoUrl for ${id}`,
    );
  }
  assert.ok(
    parsed.startupVideoUrl?.startsWith('/dsh-theme-gbc/media/builtin/startup.mp4?v='),
    'Expected startupVideoUrl in /media/status',
  );

  // 2. Check Range request on /media/builtin/togenashi.mp4 and startup.mp4 returns 206 Partial Content
  for (const vidName of ['togenashi.mp4', 'startup.mp4']) {
    let rangeStatus = 0;
    let rangeHeaders = {};
    await routeHandler(
      {
        method: 'HEAD',
        url: `/dsh-theme-gbc/media/builtin/${vidName}`,
        headers: { range: 'bytes=0-1023' },
        socket: { remoteAddress: '127.0.0.1' },
      },
      {
        writeHead(code, headers) {
          rangeStatus = code;
          rangeHeaders = headers;
        },
        end() {},
        on() {},
      },
      { principal: { kind: 'owner' } },
    );
    assert.equal(rangeStatus, 206, `Expected 206 Range response for ${vidName}`);
    assert.equal(rangeHeaders['content-type'], 'video/mp4');
    assert.equal(rangeHeaders['content-length'], '1024');
    assert.ok(String(rangeHeaders['content-range']).startsWith('bytes 0-1023/'));
  }
});

test('Host entry exports name, hides auto form, and registers /dsh-theme-gbc media routes cleanly', async () => {
  const hostMod = await import(new URL('../lib/host/index.js', import.meta.url));
  assert.equal(hostMod.name, 'dsh-theme-gbc');
  assert.equal(typeof hostMod.apply, 'function');

  let configured = null;
  let registeredRoute = null;
  let disposedCount = 0;
  hostMod.apply({
    fiber: { id: 'ui-theme-gbc' },
    inject(deps, cb) {
      if (deps.includes('settings')) {
        cb({
          settings: {
            configure(opts, fiber) {
              configured = { opts, fiber };
              return () => {
                disposedCount += 1;
              };
            },
          },
          effect(fn) {
            const d = fn();
            if (d) d();
          },
        });
      }
      if (deps.includes('webServer')) {
        cb({
          webServer: {
            register(route) {
              registeredRoute = route;
              return () => {
                disposedCount += 1;
              };
            },
          },
          effect(fn) {
            const d = fn();
            if (d) d();
          },
        });
      }
    },
  });

  assert.deepEqual(configured?.opts, { auto: false });
  assert.equal(registeredRoute?.path, '/dsh-theme-gbc');
  assert.equal(registeredRoute?.kind, 'prefix');
  assert.equal(disposedCount, 2);
});

test('Client bundle loads all 6 presets (Band + 5 members), mounts animated backdrop, passes WCAG AA, and disposes cleanly', () => {
  const clientCode = fs.readFileSync(path.join(root, 'lib', 'client.js'), 'utf8');
  const loaded = [];
  const { document, body } = createFakeDom();

  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(entry) {
          loaded.push(entry);
        },
      },
      innerWidth: 1440,
      innerHeight: 900,
      devicePixelRatio: 1,
      addEventListener() {},
      removeEventListener() {},
    },
    document,
    localStorage: {
      _m: new Map(),
      getItem(k) {
        return this._m.get(k) ?? null;
      },
      setItem(k, v) {
        this._m.set(k, String(v));
      },
    },
    console,
  };

  vm.runInNewContext(clientCode, sandbox, { filename: 'lib/client.js' });
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].id, 'dsh-theme-gbc');

  const fakeReact = {
    useRef: (v) => ({ current: v }),
    useState: (v) => [v, () => {}],
    useSyncExternalStore: (_sub, get) => get(),
  };
  const fakeJsx = { jsx: () => null, jsxs: () => null, Fragment: Symbol('Fragment') };
  const fakeRequire = (id) => {
    if (id === 'react') return fakeReact;
    if (id === 'react/jsx-runtime') return fakeJsx;
    throw new Error(`Unexpected runtime require: ${id}`);
  };
  fakeRequire.asset = (rel) => `/resolved/${rel}`;

  const clientExports = loaded[0].factory(fakeRequire);

  const overrides = new Map();
  const registeredSlots = [];
  const disposers = [];

  let themePref = 'dark';
  const rawServices = {
    theme: {
      getTheme: () => ({
        preference: themePref,
        active: { colorScheme: themePref === 'light' ? 'light' : 'dark' },
      }),
      setTheme(next) {
        themePref = next;
      },
      overrideTokens(source, tokens) {
        for (const [k, v] of Object.entries(tokens)) {
          assert.equal(typeof v, 'object', `Token ${k} must be { light, dark }`);
          assert.equal(typeof v.light, 'string', `Token ${k}.light must be string`);
          assert.equal(typeof v.dark, 'string', `Token ${k}.dark must be string`);
        }
        const record = { source, tokens };
        overrides.set(source, record);
        return () => {
          if (overrides.get(source) === record) overrides.delete(source);
        };
      },
    },
    slots: {
      inject(_slotName, fn) {
        const d = fn();
        const cleanup = () => {
          if (d) d();
        };
        disposers.push(cleanup);
        return cleanup;
      },
      register(opts, comp) {
        registeredSlots.push({ opts, comp });
        return () => {
          const i = registeredSlots.findIndex((r) => r.opts === opts);
          if (i !== -1) registeredSlots.splice(i, 1);
        };
      },
    },
    configForms: {
      get() {
        return {
          getSnapshot: () => ({ value: {}, writable: true }),
          subscribe: () => () => {},
          set: () => Promise.resolve(true),
        };
      },
    },
  };

  // Simulate Cordis 4 strict inject guard: accessing theme/slots/configForms without ctx.inject throws!
  function createStrictCtx(allowedServices) {
    const allowed = new Set(allowedServices);
    const base = {
      on: () => () => {},
      effect(fn) {
        const d = fn();
        if (typeof d === 'function') disposers.push(d);
      },
      inject(deps, cb) {
        cb(createStrictCtx([...allowed, ...deps]));
      },
    };
    return new Proxy(base, {
      get(target, prop, receiver) {
        if (typeof prop === 'string' && Object.hasOwn(rawServices, prop)) {
          if (!allowed.has(prop)) {
            throw new Error(`cannot get property "${prop}" without inject`);
          }
          return rawServices[prop];
        }
        return Reflect.get(target, prop, receiver);
      },
    });
  }

  clientExports.apply(createStrictCtx([]));

  const sectionEntry = registeredSlots.find((r) => r.opts.name === 'settings.section');
  assert.ok(sectionEntry, 'settings.section must be registered');
  const bundleConfigEntry = registeredSlots.find(
    (r) => r.opts.name === 'plugins.bundle.config' && r.opts.key === 'dsh-theme-gbc',
  );
  assert.ok(bundleConfigEntry, 'plugins.bundle.config must be registered for dsh-theme-gbc');
  const { store, onReplaySplash, getThemePreference, setThemePreference } = sectionEntry.opts.inject();
  assert.equal(typeof onReplaySplash, 'function', 'onReplaySplash callback must be injected');
  assert.equal(typeof setThemePreference, 'function', 'setThemePreference callback must be injected');
  assert.equal(getThemePreference(), 'dark');
  setThemePreference('light');
  assert.equal(getThemePreference(), 'light');
  setThemePreference('system');
  assert.equal(getThemePreference(), 'system');
  setThemePreference('dark');
  assert.equal(store.getSnapshot().startupSplash, true, 'startupSplash should default to true');
  store.update('startupSplash', false);
  assert.equal(store.getSnapshot().startupSplash, false);
  store.update('startupSplash', true);

  // Verify backdrop mounted with resolved togenashi wallpaper
  const backdrop = document.getElementById('dsh-theme-gbc-backdrop');
  assert.ok(backdrop, 'Animated backdrop container must be mounted');
  const imgEl = backdrop.children.find((c) => c.tagName === 'IMG');
  assert.ok(imgEl && imgEl.src.includes('/resolved/plugins/dsh-theme-gbc/assets/wallpapers/togenashi-'));

  // Test all 6 presets & both intensities for WCAG AA primary button contrast + wallpaper swap
  for (const preset of ['togenashi', 'nina', 'momoka', 'subaru', 'tomo', 'rupa']) {
    store.update('preset', preset);
    assert.ok(
      imgEl.src.includes(`wallpapers/${preset}-`),
      `Backdrop wallpaper should switch to ${preset}, got ${imgEl.src}`,
    );

    for (const intensity of ['rehearsal', 'livehouse']) {
      store.update('intensity', intensity);
      const t = overrides.get('dsh-theme-gbc').tokens;
      const lightBtn = contrastRatio(
        t['--dsw-alias-label-primary-foreground'].light,
        t['--dsw-alias-button-primary-fill'].light,
      );
      const darkBtn = contrastRatio(
        t['--dsw-alias-label-primary-foreground'].dark,
        t['--dsw-alias-button-primary-fill'].dark,
      );
      assert.ok(
        lightBtn >= 4.5,
        `${preset}/${intensity} light primary button contrast ${lightBtn.toFixed(2)} < 4.5`,
      );
      assert.ok(
        darkBtn >= 4.5,
        `${preset}/${intensity} dark primary button contrast ${darkBtn.toFixed(2)} < 4.5`,
      );
    }
  }

  // Toggling between dynamic video mode and static artwork mode hides <video> cleanly and keeps <img> crisp
  const videoEl = backdrop.children.find((c) => c.tagName === 'VIDEO');
  assert.ok(videoEl, 'Backdrop must mount a <video> element');
  store.update('dynamicFx', false);
  assert.equal(videoEl.style.display, 'none', 'Static mode must hide <video>');
  assert.equal(imgEl.style.display, 'block', 'Static mode must display crisp <img>');
  store.update('dynamicFx', true);

  // Disabling wallpaper unmounts backdrop cleanly while keeping colors active
  store.update('wallpaperEnabled', false);
  assert.equal(document.getElementById('dsh-theme-gbc-backdrop'), null);
  assert.equal(body.getAttribute('data-dsh-gbc-wallpaper'), 'off');

  // Re-enabling wallpaper remounts backdrop; full dispose cleans everything up
  store.update('wallpaperEnabled', true);
  assert.ok(document.getElementById('dsh-theme-gbc-backdrop'));
  for (const d of disposers.reverse()) d();
  assert.equal(overrides.has('dsh-theme-gbc'), false);
  assert.equal(registeredSlots.length, 0);
  assert.equal(document.getElementById('dsh-theme-gbc-backdrop'), null);
  assert.equal(document.getElementById('dsh-theme-gbc-style'), null);
});
