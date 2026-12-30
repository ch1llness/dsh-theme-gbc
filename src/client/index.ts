import { ENTRY_ID, PACKAGE_NAME, SETTINGS_SECTION_ID } from '../shared/constants.js';
import { refreshHostMediaCatalog } from './assets.js';
import { GbcBackdropController } from './backdrop.js';
import { GbcSectionIcon } from './GbcSectionIcon.js';
import { GbcSettingsSection } from './GbcSettingsSection.js';
import { GbcSplashController } from './splash.js';
import { GbcPrefsStore, type ConfigFormLike, type SyncedConfigLike } from './store.js';
import { applyManagedStyle, removeManagedStyle } from './style-sheet.js';
import { resolveThemeBundle, type ThemeTokenOverrides } from './tokens.js';

export type ThemePreferenceMode = 'light' | 'dark' | 'system';

interface ThemeServiceLike {
  overrideTokens: (source: string, tokens: ThemeTokenOverrides) => () => void;
  getTheme?: () => {
    preference?: ThemePreferenceMode;
    active?: { colorScheme?: 'light' | 'dark' };
  };
  setTheme?: (id: ThemePreferenceMode) => void;
}

interface SlotsServiceLike {
  inject: (slotName: string, register: () => () => void) => () => void;
  register: (
    opts: {
      name: string;
      id?: string;
      key?: string;
      order?: number;
      label?: () => string;
      inject?: () => Record<string, unknown>;
    },
    component: unknown,
  ) => () => void;
}

interface ConfigFormsServiceLike {
  get: (entryId: string) => ConfigFormLike;
}

interface ClientContextLike {
  theme?: ThemeServiceLike;
  slots?: SlotsServiceLike;
  configForms?: ConfigFormsServiceLike;
  on?: (event: string, listener: (...args: unknown[]) => void) => () => void;
  effect: (fn: () => (() => void) | void, label?: string) => void;
  inject?: (deps: string[], cb: (scope: ClientContextLike) => void) => void;
}

export const name = PACKAGE_NAME;

function readDomColorScheme(): 'light' | 'dark' {
  if (typeof document !== 'undefined' && document.body?.hasAttribute('data-ds-dark-theme')) {
    return 'dark';
  }
  return 'light';
}

export function apply(ctx: ClientContextLike, syncedConfig?: SyncedConfigLike): void {
  const store = new GbcPrefsStore(syncedConfig);
  const backdrop = new GbcBackdropController();
  const splash = new GbcSplashController();

  // Never access `ctx.theme` directly on un-injected Cordis root context (throws in Cordis 4).
  let themeService: ThemeServiceLike | null = null;
  let disposeTokenLayer: (() => void) | null = null;
  const schemeListeners = new Set<() => void>();

  const getColorScheme = (): 'light' | 'dark' => {
    const fromService = themeService?.getTheme?.()?.active?.colorScheme;
    if (fromService === 'light' || fromService === 'dark') return fromService;
    return readDomColorScheme();
  };

  const getThemePreference = (): ThemePreferenceMode => {
    const pref = themeService?.getTheme?.()?.preference;
    if (pref === 'light' || pref === 'dark' || pref === 'system') return pref;
    return getColorScheme();
  };

  const setThemePreference = (pref: ThemePreferenceMode): void => {
    try {
      themeService?.setTheme?.(pref);
    } catch (err) {
      console.error('[dsh-theme-gbc] setTheme error:', err);
    }
    for (const listener of schemeListeners) {
      listener();
    }
  };

  const subscribeColorScheme = (listener: () => void): (() => void) => {
    schemeListeners.add(listener);
    return () => {
      schemeListeners.delete(listener);
    };
  };

  const syncVisuals = (): void => {
    const prefs = store.getSnapshot();
    const scheme = getColorScheme();

    try {
      applyManagedStyle(prefs);
      backdrop.update(prefs, scheme);
    } catch (err) {
      console.error('[dsh-theme-gbc] backdrop/style sync error:', err);
    }

    if (!themeService) return;
    try {
      if (prefs.enabled) {
        const bundle = resolveThemeBundle(prefs.preset, prefs.intensity, prefs.wallpaperEnabled);
        disposeTokenLayer = themeService.overrideTokens(PACKAGE_NAME, bundle.tokens);
      } else if (disposeTokenLayer) {
        const release = disposeTokenLayer;
        disposeTokenLayer = null;
        release();
      }
    } catch (err) {
      console.error('[dsh-theme-gbc] theme token override error:', err);
    }
  };

  const handleThemeChange = (): void => {
    backdrop.update(store.getSnapshot(), getColorScheme());
    for (const listener of schemeListeners) {
      listener();
    }
  };

  ctx.effect(() => {
    const unsub = store.subscribe(syncVisuals);
    syncVisuals();
    let cancelled = false;
    void refreshHostMediaCatalog().then((updated) => {
      if (!cancelled && updated) {
        store.notifyCustomWallpaperChanged();
        splash.maybePlayOnStartup(store.getSnapshot());
      }
    });
    return () => {
      cancelled = true;
      unsub();
      if (disposeTokenLayer) {
        const release = disposeTokenLayer;
        disposeTokenLayer = null;
        release();
      }
      splash.dispose();
      backdrop.dispose();
      removeManagedStyle();
      store.dispose();
    };
  }, `${PACKAGE_NAME}: lifecycle`);

  const bindConfigForms = (scope: ClientContextLike): void => {
    if (!scope.configForms) return;
    const form = scope.configForms.get(ENTRY_ID);
    scope.effect(() => {
      store.attachForm(form);
      return () => {
        store.detachForm();
      };
    }, `${PACKAGE_NAME}: configForms binding`);
  };

  const bindTheme = (scope: ClientContextLike): void => {
    if (!scope.theme) return;
    scope.effect(() => {
      themeService = scope.theme ?? null;
      syncVisuals();
      const unsubEvent =
        typeof scope.on === 'function' ? scope.on('theme/change', handleThemeChange) : undefined;
      return () => {
        if (unsubEvent) unsubEvent();
        if (disposeTokenLayer) {
          const release = disposeTokenLayer;
          disposeTokenLayer = null;
          release();
        }
        if (themeService === scope.theme) themeService = null;
      };
    }, `${PACKAGE_NAME}: theme runtime`);
  };

  const bindSlots = (scope: ClientContextLike): void => {
    if (!scope.slots) return;
    const sharedInject = () => ({
      store,
      getColorScheme,
      getThemePreference,
      setThemePreference,
      subscribeColorScheme,
      onReplaySplash: () => splash.replay(),
    });

    // Call scope.slots.inject directly (SlotRegistry binds its own ctx.effect onto the caller scope)
    scope.slots.inject('settings.section', () =>
      scope.slots!.register(
        {
          name: 'settings.section',
          id: SETTINGS_SECTION_ID,
          order: 55,
          label: () => 'GBC 主题',
          inject: sharedInject,
        },
        GbcSettingsSection,
      ),
    );

    scope.slots.inject('settings.section.icon', () =>
      scope.slots!.register(
        {
          name: 'settings.section.icon',
          id: SETTINGS_SECTION_ID,
        },
        GbcSectionIcon,
      ),
    );

    // Also expose full GBC controls directly inside Plugins -> dsh-theme-gbc detail page
    scope.slots.inject('plugins.bundle.config', () =>
      scope.slots!.register(
        {
          name: 'plugins.bundle.config',
          key: PACKAGE_NAME,
          inject: sharedInject,
        },
        GbcSettingsSection,
      ),
    );
  };

  if (typeof ctx.inject === 'function') {
    ctx.inject(['theme'], bindTheme);
    ctx.inject(['slots'], bindSlots);
    ctx.inject(['configForms'], bindConfigForms);
  } else {
    bindTheme(ctx);
    bindSlots(ctx);
    bindConfigForms(ctx);
  }
}
