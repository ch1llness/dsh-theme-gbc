import { SPLASH_ELEMENT_ID, SPLASH_SESSION_KEY } from '../shared/constants.js';
import type { GbcThemePrefs } from '../shared/prefs.js';
import { getStartupVideoUrl } from './assets.js';

function hasPlayedThisSession(): boolean {
  try {
    if (typeof sessionStorage === 'undefined') return false;
    return sessionStorage.getItem(SPLASH_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markPlayedThisSession(): void {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    }
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

/**
 * Full-screen GBC × DeepSeek Harness startup splash controller.
 * - Plays once per app session when `enabled && startupSplash` and `startup.mp4` is bundled.
 * - Instant skip via click anywhere or pressing Escape / Space / Enter.
 * - Automatic 320ms fade-out on video end, playback error, or safety timeout (10s max).
 * - Exposes `replay()` so users can preview the splash anytime from Settings.
 */
export class GbcSplashController {
  private rootEl: HTMLDivElement | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private keyHandler: ((e: KeyboardEvent) => void) | null = null;
  private safetyTimer: ReturnType<typeof setTimeout> | null = null;
  private removeTimer: ReturnType<typeof setTimeout> | null = null;
  private closing = false;

  maybePlayOnStartup(prefs: GbcThemePrefs): boolean {
    if (!prefs.enabled || !prefs.startupSplash) return false;
    const url = getStartupVideoUrl();
    if (!url) return false;
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    if (hasPlayedThisSession()) return false;
    markPlayedThisSession();
    return this.play(url);
  }

  replay(): boolean {
    const url = getStartupVideoUrl();
    if (!url) return false;
    return this.play(url);
  }

  play(url: string): boolean {
    if (typeof document === 'undefined' || !document.body) return false;
    this.unmountImmediate();

    const root = document.createElement('div');
    root.id = SPLASH_ELEMENT_ID;
    root.className = 'dsh-gbc-splash';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Girls Band Cry 启动动画');

    const video = document.createElement('video');
    video.className = 'dsh-gbc-splash-video';
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = url;

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'dsh-gbc-splash-skip';
    skipBtn.textContent = '跳过 · ESC / 点击';

    const finish = (): void => {
      this.fadeOutAndUnmount();
    };

    skipBtn.addEventListener?.('click', (e: Event) => {
      e.stopPropagation?.();
      finish();
    });
    root.addEventListener?.('click', finish);
    video.addEventListener?.('ended', finish);
    video.addEventListener?.('error', finish);

    root.appendChild(video);
    root.appendChild(skipBtn);
    document.body.appendChild(root);

    this.rootEl = root;
    this.videoEl = video;
    this.closing = false;

    this.keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        finish();
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener?.('keydown', this.keyHandler);
    }

    // Hard safety cap (10s) so user can never get blocked if decoding stalls
    if (typeof setTimeout === 'function') {
      this.safetyTimer = setTimeout(finish, 10_000);
    }

    void Promise.resolve(video.play?.()).catch(() => {
      // If autoplay is blocked in a restricted environment, dismiss gracefully.
      finish();
    });

    return true;
  }

  dispose(): void {
    this.unmountImmediate();
  }

  private fadeOutAndUnmount(): void {
    if (this.closing) return;
    this.closing = true;
    if (this.safetyTimer !== null) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
    if (this.keyHandler && typeof window !== 'undefined') {
      window.removeEventListener?.('keydown', this.keyHandler);
      this.keyHandler = null;
    }
    if (this.rootEl) {
      this.rootEl.setAttribute('data-closing', 'true');
      if (typeof setTimeout === 'function') {
        this.removeTimer = setTimeout(() => {
          this.unmountImmediate();
        }, 320);
      } else {
        this.unmountImmediate();
      }
    }
  }

  private unmountImmediate(): void {
    if (this.safetyTimer !== null) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
    if (this.removeTimer !== null) {
      clearTimeout(this.removeTimer);
      this.removeTimer = null;
    }
    if (this.keyHandler && typeof window !== 'undefined') {
      window.removeEventListener?.('keydown', this.keyHandler);
      this.keyHandler = null;
    }
    if (this.videoEl) {
      this.videoEl.pause?.();
      this.videoEl.removeAttribute?.('src');
      this.videoEl = null;
    }
    if (this.rootEl) {
      this.rootEl.remove();
      this.rootEl = null;
    }
    this.closing = false;
  }
}
