import { STORAGE_KEY } from '../shared/constants.js';
import { DEFAULT_PREFS, normalizePrefs, type GbcThemePrefs } from '../shared/prefs.js';

export interface ConfigFormLike {
  getSnapshot: () => { value?: unknown; writable?: boolean };
  subscribe: (listener: () => void) => () => void;
  set?: (field: string, value: unknown) => Promise<boolean> | boolean;
}

export interface SyncedRefLike<T = unknown> {
  get?: () => T | undefined;
  subscribe?: (listener: () => void) => () => void;
}

export type SyncedConfigLike = Record<string, SyncedRefLike | undefined>;

function readLocalCache(): Partial<GbcThemePrefs> | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<GbcThemePrefs>;
  } catch {
    return null;
  }
}

function writeLocalCache(prefs: GbcThemePrefs): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

function readSynced(synced?: SyncedConfigLike): Partial<GbcThemePrefs> {
  if (!synced || typeof synced !== 'object') return {};
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(DEFAULT_PREFS)) {
    const ref = synced[key];
    if (ref && typeof ref.get === 'function') {
      const val = ref.get();
      if (val !== undefined) out[key] = val;
    }
  }
  return out as Partial<GbcThemePrefs>;
}

export class GbcPrefsStore {
  private prefs: GbcThemePrefs;
  private customRev = 0;
  private readonly listeners = new Set<() => void>();
  private form: ConfigFormLike | null = null;
  private formUnsub: (() => void) | null = null;
  private pendingWrites = 0;

  constructor(synced?: SyncedConfigLike) {
    const cached = readLocalCache();
    const fromSynced = readSynced(synced);
    this.prefs = normalizePrefs({
      ...DEFAULT_PREFS,
      ...(cached ?? {}),
      ...fromSynced,
    });
  }

  getSnapshot = (): GbcThemePrefs => this.prefs;

  getCustomRev = (): number => this.customRev;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  attachForm(form: ConfigFormLike): void {
    this.detachForm();
    this.form = form;
    const adopt = (): void => {
      if (this.pendingWrites > 0) return;
      const snap = form.getSnapshot?.();
      if (!snap || snap.value === undefined || snap.value === null) return;
      const next = normalizePrefs({ ...this.prefs, ...(snap.value as Record<string, unknown>) });
      this.commitLocal(next);
    };
    this.formUnsub = form.subscribe(adopt);
    adopt();
  }

  detachForm(): void {
    if (this.formUnsub) {
      this.formUnsub();
      this.formUnsub = null;
    }
    this.form = null;
  }

  update<K extends keyof GbcThemePrefs>(key: K, value: GbcThemePrefs[K]): void {
    const next = normalizePrefs({ ...this.prefs, [key]: value });
    this.commitLocal(next);

    const form = this.form;
    if (form && typeof form.set === 'function') {
      const snap = form.getSnapshot?.();
      if (snap?.writable !== false) {
        this.pendingWrites += 1;
        Promise.resolve(form.set(key, next[key]))
          .catch(() => {
            // Keep local state working even if host settings doc is read-only.
          })
          .finally(() => {
            this.pendingWrites = Math.max(0, this.pendingWrites - 1);
          });
      }
    }
  }

  notifyCustomWallpaperChanged(): void {
    this.customRev += 1;
    this.emit();
  }

  reset(): void {
    for (const [k, v] of Object.entries(DEFAULT_PREFS)) {
      this.update(k as keyof GbcThemePrefs, v as never);
    }
  }

  dispose(): void {
    this.detachForm();
    this.listeners.clear();
  }

  private commitLocal(next: GbcThemePrefs): void {
    const prev = this.prefs;
    if (
      prev.enabled === next.enabled &&
      prev.preset === next.preset &&
      prev.intensity === next.intensity &&
      prev.wallpaperEnabled === next.wallpaperEnabled &&
      prev.dynamicFx === next.dynamicFx &&
      prev.startupSplash === next.startupSplash &&
      prev.wallpaperOpacity === next.wallpaperOpacity &&
      prev.glassBlur === next.glassBlur &&
      prev.chordSyntax === next.chordSyntax &&
      prev.bandStrip === next.bandStrip &&
      prev.easterEggQuotes === next.easterEggQuotes
    ) {
      return;
    }
    this.prefs = next;
    writeLocalCache(next);
    this.emit();
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}
