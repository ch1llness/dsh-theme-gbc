import { BACKDROP_ELEMENT_ID } from '../shared/constants.js';
import { getPresetMeta, type GbcThemePrefs } from '../shared/prefs.js';
import { resolveWallpaperMedia } from './assets.js';
import { WebGlLivingWallpaper } from './webgl-live.js';

/**
 * Full-viewport Live Wallpaper Engine behind DSH `#root`:
 * - Mode A (Primary - True Video): Plays native hardware-accelerated `<video autoplay loop muted playsinline>`
 *   at full clarity for bundled or user-imported MP4/WebM character-performance live wallpapers.
 * - Mode B (WebGL Fallback for Static Art): Only displays once the texture uploads cleanly (never
 *   covers the underlying `<img>` with a blank/black canvas), providing subtle depth parallax without
 *   any rain/particle gimmicks or heavy dimming scrims.
 * - Mode C (Crisp `<img>`): Always visible underneath as instant zero-flash layer and fallback.
 */
export class GbcBackdropController {
  private rootEl: HTMLDivElement | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private imgEl: HTMLImageElement | null = null;
  private glCanvasEl: HTMLCanvasElement | null = null;
  private glLive: WebGlLivingWallpaper | null = null;
  private scrimEl: HTMLDivElement | null = null;

  private rafId: number | null = null;
  private width = 1280;
  private height = 720;
  private activePrefs: GbcThemePrefs | null = null;
  private isVideoActive = false;
  private glTextureReady = false;
  private reducedMotion = false;
  private resizeHandler: (() => void) | null = null;
  private pointerHandler: ((e: PointerEvent) => void) | null = null;
  private visHandler: (() => void) | null = null;

  update(prefs: GbcThemePrefs, colorScheme: 'light' | 'dark'): void {
    this.activePrefs = prefs;

    if (typeof document === 'undefined' || !document.body) return;

    if (!prefs.enabled || !prefs.wallpaperEnabled) {
      this.unmount();
      return;
    }

    this.ensureMounted();
    if (!this.rootEl || !this.imgEl || !this.videoEl || !this.scrimEl) return;

    const meta = getPresetMeta(prefs.preset);
    const media = resolveWallpaperMedia(prefs.preset);
    const visibility = Math.max(0.4, Math.min(1.0, prefs.wallpaperOpacity / 100));
    this.reducedMotion =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const motionOn = prefs.dynamicFx && !this.reducedMotion;
    const isAnimatedGifOrWebp =
      media.kind === 'image' && /\.(gif|webp)(\?|$)/i.test(media.url);

    // 1. Choose True Video vs WebGL Living Shader vs Crisp <img>
    // Always keep crisp full-brightness <img> rendered underneath for zero-flash preset switches
    if (this.imgEl.getAttribute('data-gbc-src') !== media.posterUrl) {
      this.imgEl.setAttribute('data-gbc-src', media.posterUrl);
      this.imgEl.src = media.posterUrl;
      this.glTextureReady = false;
    }
    this.imgEl.style.display = 'block';
    this.imgEl.style.opacity = String(visibility);

    if (media.kind === 'video' && motionOn) {
      this.isVideoActive = true;
      this.stopLoop();
      this.videoEl.style.display = 'block';
      this.videoEl.style.opacity = String(visibility);
      this.videoEl.poster = media.posterUrl;
      if (this.videoEl.getAttribute('data-gbc-src') !== media.url) {
        this.videoEl.setAttribute('data-gbc-src', media.url);
        this.videoEl.src = media.url;
        this.videoEl.load?.();
      }
      void Promise.resolve(this.videoEl.play?.()).catch(() => {});
      if (this.glCanvasEl) this.glCanvasEl.style.display = 'none';
    } else {
      // Static wallpaper mode (or image media): pause & hide <video> so crisp static artwork shows cleanly
      this.isVideoActive = false;
      this.videoEl.pause?.();
      this.videoEl.style.display = 'none';

      // When custom image differs from built-in poster, show the custom image URL
      const staticUrl = media.kind === 'image' ? media.url : media.posterUrl;
      if (this.imgEl.getAttribute('data-gbc-src') !== staticUrl) {
        this.imgEl.setAttribute('data-gbc-src', staticUrl);
        this.imgEl.src = staticUrl;
        this.glTextureReady = false;
      }

      const useWebGl =
        media.kind === 'image' &&
        motionOn &&
        !isAnimatedGifOrWebp &&
        this.glLive !== null &&
        this.glCanvasEl !== null;
      if (useWebGl && this.glLive && this.glCanvasEl) {
        this.glLive.setMode(meta.fxKind, prefs.intensity === 'livehouse' ? 1.15 : 0.85);
        this.glCanvasEl.style.opacity = String(visibility);
        // Never show the WebGL canvas until texture upload actually succeeds
        this.glCanvasEl.style.display = this.glTextureReady ? 'block' : 'none';
        this.imgEl.className = 'dsh-gbc-bg-img';
        const targetUrl = staticUrl;
        this.glLive.loadImage(
          targetUrl,
          () => {
            if (!this.glCanvasEl || this.isVideoActive || this.imgEl?.getAttribute('data-gbc-src') !== targetUrl) {
              return;
            }
            this.glTextureReady = true;
            this.glCanvasEl.style.display = 'block';
            this.startLoop();
          },
          () => {
            this.glTextureReady = false;
            if (this.glCanvasEl) this.glCanvasEl.style.display = 'none';
            this.stopLoop();
          },
        );
        if (this.glTextureReady) this.startLoop();
      } else {
        this.stopLoop();
        if (this.glCanvasEl) this.glCanvasEl.style.display = 'none';
        this.imgEl.className = 'dsh-gbc-bg-img';
      }
    }

    // 2. Zero heavy scrim: at 100% visibility keep artwork/video completely unobstructed;
    // only apply a gentle softening wash when the user explicitly dials visibility below 100%.
    const wash = Math.max(0, 1 - visibility);
    if (wash <= 0.01) {
      this.scrimEl.style.background = 'none';
    } else if (colorScheme === 'light') {
      const a = Math.min(0.45, wash * 0.65).toFixed(2);
      this.scrimEl.style.background = `rgba(248, 251, 255, ${a})`;
    } else {
      const a = Math.min(0.48, wash * 0.7).toFixed(2);
      this.scrimEl.style.background = `rgba(10, 12, 18, ${a})`;
    }
  }

  dispose(): void {
    this.unmount();
  }

  private ensureMounted(): void {
    if (this.rootEl && this.rootEl.isConnected) return;
    if (typeof document === 'undefined' || !document.body) return;

    const existing = document.getElementById(BACKDROP_ELEMENT_ID);
    if (existing) existing.remove();

    const root = document.createElement('div');
    root.id = BACKDROP_ELEMENT_ID;
    root.setAttribute('aria-hidden', 'true');

    const img = document.createElement('img');
    img.className = 'dsh-gbc-bg-img';
    img.alt = '';
    img.decoding = 'async';

    const glCanvas = document.createElement('canvas');
    glCanvas.className = 'dsh-gbc-bg-gl';
    glCanvas.style.display = 'none';
    const glLive = WebGlLivingWallpaper.tryCreate(glCanvas);

    const video = document.createElement('video');
    video.className = 'dsh-gbc-bg-video';
    video.autoplay = true;
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.style.display = 'none';
    video.style.background = 'transparent';

    const scrim = document.createElement('div');
    scrim.className = 'dsh-gbc-bg-scrim';

    root.appendChild(img);
    if (glLive) root.appendChild(glCanvas);
    root.appendChild(video);
    root.appendChild(scrim);
    document.body.insertBefore(root, document.body.firstChild);

    this.rootEl = root;
    this.imgEl = img;
    this.glCanvasEl = glLive ? glCanvas : null;
    this.glLive = glLive;
    this.videoEl = video;
    this.scrimEl = scrim;

    this.resize();
    this.resizeHandler = () => this.resize();
    this.pointerHandler = (e: PointerEvent) => {
      if (!this.glLive || this.width <= 0 || this.height <= 0) return;
      const nx = (e.clientX / this.width - 0.5) * 2;
      const ny = (e.clientY / this.height - 0.5) * 2;
      this.glLive.setPointer(nx, ny);
    };
    this.visHandler = () => {
      if (document.hidden) {
        this.stopLoop();
        if (this.isVideoActive) this.videoEl?.pause?.();
      } else if (this.activePrefs?.enabled && this.activePrefs.wallpaperEnabled && this.activePrefs.dynamicFx && !this.reducedMotion) {
        if (this.isVideoActive) {
          void Promise.resolve(this.videoEl?.play?.()).catch(() => {});
        } else if (this.glTextureReady) {
          this.startLoop();
        }
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.resizeHandler, { passive: true });
      window.addEventListener('pointermove', this.pointerHandler, { passive: true });
    }
    document.addEventListener('visibilitychange', this.visHandler);
  }

  private unmount(): void {
    this.stopLoop();
    if (this.resizeHandler && typeof window !== 'undefined') {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
    if (this.pointerHandler && typeof window !== 'undefined') {
      window.removeEventListener('pointermove', this.pointerHandler);
      this.pointerHandler = null;
    }
    if (this.visHandler && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visHandler);
      this.visHandler = null;
    }
    if (this.glLive) {
      this.glLive.dispose();
      this.glLive = null;
    }
    if (this.videoEl) {
      this.videoEl.pause?.();
      this.videoEl.removeAttribute?.('src');
    }
    if (this.rootEl) {
      this.rootEl.remove();
      this.rootEl = null;
    }
    this.imgEl = null;
    this.glCanvasEl = null;
    this.videoEl = null;
    this.scrimEl = null;
    this.isVideoActive = false;
    this.glTextureReady = false;
  }

  private resize(): void {
    if (typeof window === 'undefined') return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.width = Math.max(320, window.innerWidth || 1280);
    this.height = Math.max(240, window.innerHeight || 720);

    if (this.glLive) {
      this.glLive.resize(this.width, this.height, dpr);
    }
  }

  private startLoop(): void {
    if (this.rafId !== null || typeof requestAnimationFrame !== 'function') return;
    if (!this.glLive || !this.glTextureReady || this.isVideoActive) return;
    const tick = (now: number): void => {
      if (!this.isVideoActive && this.glLive && this.glTextureReady) {
        this.glLive.render(now * 0.001);
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.rafId = null;
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
