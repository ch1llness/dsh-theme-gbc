import type { GbcIntensity, GbcPresetId } from '../shared/prefs.js';

export interface ThemeTokenModes {
  light: string;
  dark: string;
}

export type ThemeTokenOverrides = Record<string, ThemeTokenModes>;

export interface ShikiPalette {
  constant: string;
  string: string;
  stringExpression: string;
  comment: string;
  keyword: string;
  parameter: string;
  function: string;
  punctuation: string;
  link: string;
}

export interface GbcThemeBundle {
  readonly tokens: ThemeTokenOverrides;
  readonly shiki: {
    readonly light: ShikiPalette;
    readonly dark: ShikiPalette;
  };
  readonly accentRgb: {
    readonly light: string;
    readonly dark: string;
  };
}

interface PresetSeed {
  // Primary brand button fill (verified WCAG AA >= 4.5:1 with #FFFFFF)
  primaryLight: string;
  primaryLightHover: string;
  primaryDark: string;
  primaryDarkHover: string;
  primaryLightLive: string;
  primaryDarkLive: string;
  primaryTintLight: string;
  primaryTintDark: string;
  // Secondary / link / trajectory accent
  linkLight: string;
  linkDark: string;
  linkTintLight: string;
  linkTintDark: string;
  // Canvas & Sidebar (solid mode; wallpaper mode uses frosted rgba variants of these)
  lightBg: string;
  lightSidebar: string;
  lightBubble: string;
  darkBg: string;
  darkBgLive: string;
  darkSidebar: string;
  darkSidebarLive: string;
  darkLayer1: string;
  darkLayer2: string;
  darkBubble: string;
  accentRgbLight: string;
  accentRgbDark: string;
}

const PRESET_SEEDS: Record<GbcPresetId, PresetSeed> = {
  // 合体：极净冰白（浅）/ 川崎之夜（深），仁菜红 × 桃香蓝双主调
  togenashi: {
    primaryLight: '#DF2B49',
    primaryLightHover: '#C61F3C',
    primaryDark: '#D9344E',
    primaryDarkHover: '#EC4B63',
    primaryLightLive: '#E61E42',
    primaryDarkLive: '#DE2849',
    primaryTintLight: 'rgba(223, 43, 73, 0.10)',
    primaryTintDark: 'rgba(230, 69, 91, 0.20)',
    linkLight: '#2563EB',
    linkDark: '#6CA2FF',
    linkTintLight: '#EBF2FF',
    linkTintDark: '#1C2947',
    lightBg: '#FCFDFF',
    lightSidebar: '#F2F6FC',
    lightBubble: '#F0F5FF',
    darkBg: '#13151B',
    darkBgLive: '#0C0E14',
    darkSidebar: '#0F1117',
    darkSidebarLive: '#080A0F',
    darkLayer1: '#1A1D26',
    darkLayer2: '#202430',
    darkBubble: '#1E2536',
    accentRgbLight: '223, 43, 73',
    accentRgbDark: '230, 69, 91',
  },
  // 井芹仁菜：炽热摇滚绯红 + 川崎天台夜
  nina: {
    primaryLight: '#D92642',
    primaryLightHover: '#BC1C36',
    primaryDark: '#D9304C',
    primaryDarkHover: '#F04864',
    primaryLightLive: '#E31B3B',
    primaryDarkLive: '#DE2444',
    primaryTintLight: 'rgba(217, 38, 66, 0.10)',
    primaryTintDark: 'rgba(235, 64, 92, 0.22)',
    linkLight: '#C82848',
    linkDark: '#FF7A8F',
    linkTintLight: '#FDECEF',
    linkTintDark: '#361923',
    lightBg: '#FDFCFE',
    lightSidebar: '#F8F2F4',
    lightBubble: '#FCEFF2',
    darkBg: '#151217',
    darkBgLive: '#0E0B10',
    darkSidebar: '#100D12',
    darkSidebarLive: '#09070B',
    darkLayer1: '#1E1820',
    darkLayer2: '#261F29',
    darkBubble: '#2B1B24',
    accentRgbLight: '217, 38, 66',
    accentRgbDark: '240, 72, 100',
  },
  // 河原木桃香：街头雨夜电音钴蓝
  momoka: {
    primaryLight: '#1F5CE0',
    primaryLightHover: '#1749BD',
    primaryDark: '#2663E6',
    primaryDarkHover: '#4480FF',
    primaryLightLive: '#1A54E6',
    primaryDarkLive: '#2464F2',
    primaryTintLight: 'rgba(31, 92, 224, 0.10)',
    primaryTintDark: 'rgba(72, 134, 255, 0.22)',
    linkLight: '#1D56D8',
    linkDark: '#70ACFF',
    linkTintLight: '#EAF2FF',
    linkTintDark: '#172747',
    lightBg: '#FAFCFF',
    lightSidebar: '#EEF4FD',
    lightBubble: '#EBF2FF',
    darkBg: '#0F141E',
    darkBgLive: '#090D16',
    darkSidebar: '#0B1018',
    darkSidebarLive: '#060910',
    darkLayer1: '#161D2B',
    darkLayer2: '#1D2638',
    darkBubble: '#1A2842',
    accentRgbLight: '31, 92, 224',
    accentRgbDark: '92, 158, 255',
  },
  // 安和昴：清透翡翠薄荷绿
  subaru: {
    primaryLight: '#0E7F54',
    primaryLightHover: '#0A6945',
    primaryDark: '#128258',
    primaryDarkHover: '#1FA371',
    primaryLightLive: '#0B8556',
    primaryDarkLive: '#11875B',
    primaryTintLight: 'rgba(14, 127, 84, 0.10)',
    primaryTintDark: 'rgba(46, 209, 146, 0.20)',
    linkLight: '#0E7C53',
    linkDark: '#4BE0A2',
    linkTintLight: '#E7F9F1',
    linkTintDark: '#143328',
    lightBg: '#FAFEFC',
    lightSidebar: '#EEF8F4',
    lightBubble: '#EBF8F2',
    darkBg: '#0F1716',
    darkBgLive: '#09100F',
    darkSidebar: '#0B1211',
    darkSidebarLive: '#060B0B',
    darkLayer1: '#162220',
    darkLayer2: '#1D2C2A',
    darkBubble: '#162D28',
    accentRgbLight: '14, 127, 84',
    accentRgbDark: '58, 217, 152',
  },
  // 海老冢智：锐利霓虹洋红 / 樱粉
  tomo: {
    primaryLight: '#C71E76',
    primaryLightHover: '#A81662',
    primaryDark: '#C9247C',
    primaryDarkHover: '#E63D97',
    primaryLightLive: '#D1197A',
    primaryDarkLive: '#D42282',
    primaryTintLight: 'rgba(199, 30, 118, 0.10)',
    primaryTintDark: 'rgba(236, 72, 153, 0.22)',
    linkLight: '#BD1E73',
    linkDark: '#F784C8',
    linkTintLight: '#FDECF6',
    linkTintDark: '#36192C',
    lightBg: '#FDFBFF',
    lightSidebar: '#F7F0F7',
    lightBubble: '#FCEFF7',
    darkBg: '#16111B',
    darkBgLive: '#0E0A13',
    darkSidebar: '#110D16',
    darkSidebarLive: '#09060D',
    darkLayer1: '#201828',
    darkLayer2: '#292033',
    darkBubble: '#2D1C36',
    accentRgbLight: '199, 30, 118',
    accentRgbDark: '244, 114, 182',
  },
  // Rupa：醇厚琥珀暖金（按钮深琥珀确保白字 >= 4.5:1 AA，文字高光为温暖金色）
  rupa: {
    primaryLight: '#9E5A00',
    primaryLightHover: '#824900',
    primaryDark: '#A35E00',
    primaryDarkHover: '#C2740A',
    primaryLightLive: '#A65B00',
    primaryDarkLive: '#AB6100',
    primaryTintLight: 'rgba(158, 90, 0, 0.10)',
    primaryTintDark: 'rgba(242, 191, 79, 0.20)',
    linkLight: '#9A5700',
    linkDark: '#F5C453',
    linkTintLight: '#FEF6E7',
    linkTintDark: '#332612',
    lightBg: '#FDFDFB',
    lightSidebar: '#F6F4EE',
    lightBubble: '#FAF4E8',
    darkBg: '#161311',
    darkBgLive: '#0F0C0A',
    darkSidebar: '#110E0C',
    darkSidebarLive: '#090706',
    darkLayer1: '#201C18',
    darkLayer2: '#29241F',
    darkBubble: '#2B231A',
    accentRgbLight: '184, 110, 8',
    accentRgbDark: '242, 191, 79',
  },
};

function hexToRgbTuple(hex: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return '19, 21, 27';
  const n = Number.parseInt(m[1], 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

export function resolveThemeBundle(
  preset: GbcPresetId,
  intensity: GbcIntensity,
  wallpaperEnabled = false,
): GbcThemeBundle {
  const s = PRESET_SEEDS[preset] ?? PRESET_SEEDS.togenashi;
  const isLive = intensity === 'livehouse';

  const darkBaseHex = isLive ? s.darkBgLive : s.darkBg;
  const darkSidebarHex = isLive ? s.darkSidebarLive : s.darkSidebar;
  const lightBaseHex = isLive ? '#FFFFFF' : s.lightBg;

  const darkBaseRgb = hexToRgbTuple(darkBaseHex);
  const darkSidebarRgb = hexToRgbTuple(darkSidebarHex);
  const darkLayer1Rgb = hexToRgbTuple(s.darkLayer1);
  const lightSidebarRgb = hexToRgbTuple(s.lightSidebar);

  const primaryLight = isLive ? s.primaryLightLive : s.primaryLight;
  const primaryDark = isLive ? s.primaryDarkLive : s.primaryDark;

  // When live wallpaper/video is ON, keep main canvas genuinely transparent so characters/videos
  // shine at full clarity, while sidebars/cards use light frosted glass for crisp readability.
  const bgBase: ThemeTokenModes = wallpaperEnabled
    ? { light: 'transparent', dark: 'transparent' }
    : { light: lightBaseHex, dark: darkBaseHex };

  const sidebarFill: ThemeTokenModes = wallpaperEnabled
    ? { light: `rgba(${lightSidebarRgb}, 0.62)`, dark: `rgba(${darkSidebarRgb}, 0.56)` }
    : { light: s.lightSidebar, dark: darkSidebarHex };

  const layer1Fill: ThemeTokenModes = wallpaperEnabled
    ? { light: 'rgba(255, 255, 255, 0.72)', dark: `rgba(${darkLayer1Rgb}, 0.62)` }
    : { light: '#FFFFFF', dark: s.darkLayer1 };

  const inputFill: ThemeTokenModes = wallpaperEnabled
    ? { light: 'rgba(255, 255, 255, 0.76)', dark: `rgba(${darkLayer1Rgb}, 0.66)` }
    : { light: '#FFFFFF', dark: s.darkLayer1 };

  const codeBlockFill: ThemeTokenModes = wallpaperEnabled
    ? { light: 'rgba(255, 255, 255, 0.80)', dark: `rgba(${darkBaseRgb}, 0.72)` }
    : { light: '#FFFFFF', dark: s.darkLayer1 };

  const tokens: ThemeTokenOverrides = {
    '--dsw-alias-bg-base': bgBase,
    '--dsw-alias-bg-layer-1': layer1Fill,
    '--dsw-alias-bg-layer-2': wallpaperEnabled
      ? { light: 'rgba(246, 249, 254, 0.86)', dark: `rgba(${hexToRgbTuple(s.darkLayer2)}, 0.86)` }
      : { light: '#F6F9FE', dark: s.darkLayer2 },
    '--dsw-alias-bg-layer-3': { light: '#EEF4FC', dark: s.darkLayer2 },
    '--dsw-alias-bg-overlay': wallpaperEnabled
      ? { light: 'rgba(255, 255, 255, 0.92)', dark: `rgba(${darkLayer1Rgb}, 0.92)` }
      : { light: '#FFFFFF', dark: s.darkLayer2 },
    '--dsw-alias-bg-module-platform': sidebarFill,
    '--dsw-alias-bg-multi-select': sidebarFill,
    '--dsw-alias-bg-document-preview': { light: '#F4F7FC', dark: darkSidebarHex },
    '--dsw-alias-card-fill': layer1Fill,
    '--dsw-alias-card-fill-hover': wallpaperEnabled
      ? { light: 'rgba(248, 251, 255, 0.92)', dark: `rgba(${hexToRgbTuple(s.darkLayer2)}, 0.90)` }
      : { light: '#F5F8FD', dark: s.darkLayer2 },
    '--dsw-alias-card-tile-fill': {
      light: 'rgba(255, 255, 255, 0.72)',
      dark: 'rgba(255, 255, 255, 0.06)',
    },

    '--dsw-specific-sidebar-fill': sidebarFill,
    '--dsw-specific-sidebar-nav-item-active': {
      light: 'rgba(255, 255, 255, 0.92)',
      dark: s.primaryTintDark,
    },
    '--dsw-specific-sidebar-nav-item-active-accent': {
      light: s.primaryTintLight,
      dark: s.primaryTintDark,
    },
    '--dsw-specific-input-major': inputFill,
    '--dsw-specific-login-input': inputFill,
    '--dsw-specific-selector': layer1Fill,
    '--dsw-specific-tip': layer1Fill,
    '--dsw-menu-surface-fill': {
      light: 'rgba(252, 253, 255, 0.88)',
      dark: `rgba(${darkLayer1Rgb}, 0.88)`,
    },
    '--dsw-alias-menu-group-header-fill': {
      light: 'rgba(245, 248, 253, 0.96)',
      dark: `rgba(${darkLayer1Rgb}, 0.96)`,
    },
    '--dsw-specific-menu': {
      light: 'rgba(252, 253, 255, 0.92)',
      dark: `rgba(${darkLayer1Rgb}, 0.92)`,
    },
    '--dsw-specific-bubble': wallpaperEnabled
      ? {
          light: `rgba(${hexToRgbTuple(s.lightBubble)}, 0.88)`,
          dark: `rgba(${hexToRgbTuple(s.darkBubble)}, 0.86)`,
        }
      : { light: s.lightBubble, dark: s.darkBubble },
    '--dsw-specific-bubble-highlight': { light: s.linkTintLight, dark: s.linkTintDark },

    // Borders
    '--dsw-alias-border-l1': {
      light: isLive ? 'rgba(20, 42, 88, 0.13)' : 'rgba(25, 45, 85, 0.10)',
      dark: isLive ? 'rgba(235, 242, 255, 0.13)' : 'rgba(235, 240, 255, 0.09)',
    },
    '--dsw-alias-border-l2': {
      light: isLive ? 'rgba(20, 42, 88, 0.18)' : 'rgba(25, 45, 85, 0.14)',
      dark: isLive ? 'rgba(235, 242, 255, 0.18)' : 'rgba(235, 240, 255, 0.14)',
    },
    '--dsw-alias-border-l2-darkmode-thin': {
      light: 'rgba(25, 45, 85, 0.10)',
      dark: 'rgba(235, 240, 255, 0.10)',
    },
    '--dsw-alias-border-l3': {
      light: 'rgba(25, 45, 85, 0.19)',
      dark: 'rgba(235, 240, 255, 0.20)',
    },
    '--dsw-alias-border-l4': {
      light: 'rgba(25, 45, 85, 0.25)',
      dark: 'rgba(235, 240, 255, 0.26)',
    },
    '--dsw-alias-border-selected': { light: primaryLight, dark: primaryDark },
    '--dsw-alias-appearance-selected-fill': {
      light: s.primaryTintLight,
      dark: s.primaryTintDark,
    },
    '--dsw-alias-appearance-selected-border': { light: primaryLight, dark: primaryDark },

    // Typography & ink
    '--dsw-alias-label-primary': { light: '#121826', dark: '#F2F4FA' },
    '--dsw-alias-label-primary-bluish': { light: '#121C33', dark: '#F2F5FC' },
    '--dsw-alias-label-primary-dimmed': { light: '#232B3D', dark: '#DCE1EE' },
    '--dsw-alias-label-secondary': { light: '#4E5D75', dark: '#A2ABC0' },
    '--dsw-alias-label-tertiary': { light: '#6B7992', dark: '#7E88A0' },
    '--dsw-alias-label-caption': { light: '#8390A8', dark: '#6B758C' },
    '--dsw-alias-label-on-color': { light: '#FFFFFF', dark: '#FFFFFF' },
    '--dsw-alias-label-primary-foreground': { light: '#FFFFFF', dark: '#FFFFFF' },
    '--dsw-alias-label-primary-inverted': { light: '#FFFFFF', dark: '#13151B' },
    '--dsw-alias-menu-icon': { light: '#2C374E', dark: '#DCE1EE' },
    '--dsw-alias-label-deep-diving': { light: s.linkLight, dark: s.linkDark },
    '--dsw-alias-label-deep-diving-shimmer': { light: primaryLight, dark: s.linkDark },

    // Brand & Primary controls (AA >= 4.5:1 with #FFFFFF)
    '--dsw-alias-brand-primary': { light: primaryLight, dark: primaryDark },
    '--dsw-alias-brand-primary-invert': { light: primaryLight, dark: s.linkDark },
    '--dsw-alias-brand-primary-new-colorprimary-new-color': {
      light: primaryLight,
      dark: primaryDark,
    },
    '--dsw-alias-brand-text': { light: '#FFFFFF', dark: '#FFFFFF' },
    '--dsw-alias-button-primary-fill': { light: primaryLight, dark: primaryDark },
    '--dsw-alias-button-primary-hover': { light: s.primaryLightHover, dark: s.primaryDarkHover },
    '--dsw-alias-button-primary-dimmed': { light: s.primaryTintLight, dark: s.primaryTintDark },
    '--dsw-alias-button-elevated-fill': layer1Fill,
    '--dsw-alias-button-floating-fill': layer1Fill,
    '--dsw-alias-button-floating-hover': { light: '#F2F6FC', dark: s.darkLayer2 },
    '--dsw-alias-button-ghost-active-fill': { light: s.primaryTintLight, dark: s.primaryTintDark },
    '--dsw-alias-button-ghost-active-hover': { light: s.primaryTintLight, dark: s.primaryTintDark },
    '--dsw-alias-button-ghost-active-border': { light: primaryLight, dark: primaryDark },

    // Links, info buttons, trajectory
    '--dsw-alias-button-info-fill': { light: s.linkLight, dark: primaryDark },
    '--dsw-alias-button-info-hover': { light: s.primaryLightHover, dark: s.primaryDarkHover },
    '--dsw-alias-link': { light: s.linkLight, dark: s.linkDark },
    '--dsw-alias-state-business-primary': { light: s.linkLight, dark: s.linkDark },
    '--dsw-alias-state-business-tertiary': { light: s.linkTintLight, dark: s.linkTintDark },
    '--dsw-alias-trajectory-accent': { light: s.linkLight, dark: s.linkDark },
    '--dsw-focus-ring-color': {
      light: `rgba(${s.accentRgbLight}, 0.55)`,
      dark: `rgba(${s.accentRgbDark}, 0.65)`,
    },

    // Interactive states
    '--dsw-alias-interactive-bg-hover': {
      light: 'rgba(25, 55, 110, 0.06)',
      dark: 'rgba(235, 240, 255, 0.08)',
    },
    '--dsw-alias-interactive-bg-hover-solid': { light: '#EDF3FC', dark: s.darkLayer2 },
    '--dsw-alias-interactive-bg-active': { light: s.primaryTintLight, dark: s.primaryTintDark },
    '--dsw-alias-interactive-bg-hover-accent': { light: s.linkTintLight, dark: s.linkTintDark },

    // Markdown & code blocks
    '--dsw-alias-markdown-code-block': codeBlockFill,
    '--dsw-alias-markdown-code-block-banner': wallpaperEnabled
      ? { light: 'rgba(244, 247, 252, 0.90)', dark: `rgba(${hexToRgbTuple(s.darkLayer2)}, 0.88)` }
      : { light: '#F4F7FC', dark: s.darkLayer2 },
    '--dsw-alias-markdown-inline-code': { light: '#F0F4FA', dark: s.darkLayer2 },
    '--dsw-alias-markdown-citation': { light: '#EBF1FA', dark: s.darkLayer2 },
    '--dsw-alias-markdown-tag': { light: '#EFF4FC', dark: s.darkLayer2 },

    // Five-member semantic status mapping
    '--dsw-alias-state-success-primary': { light: '#168A5B', dark: '#3AD190' },
    '--dsw-alias-state-success-secondary': { light: '#22A872', dark: '#5CE0A6' },
    '--dsw-alias-state-success-tertiary': { light: '#E7F8F0', dark: '#143326' },
    '--dsw-alias-state-warn-primary': { light: '#C87A08', dark: '#F2BF4F' },
    '--dsw-alias-state-warn-secondary': { light: '#DF941A', dark: '#F7CF74' },
    '--dsw-alias-state-warn-label': { light: '#A86200', dark: '#F5C85E' },
    '--dsw-alias-state-warn-tertiary': { light: '#FEF5E4', dark: '#332814' },
    '--dsw-alias-state-error-primary': { light: '#D62442', dark: '#FF5E75' },
    '--dsw-alias-state-error-secondary': { light: '#E84862', dark: '#FF7D90' },
    '--dsw-alias-state-done-primary': { light: '#C4207B', dark: '#F47CC2' },

    // Context chart categories
    '--dsw-alias-chart-messages': { light: '#2563EB', dark: '#6CA2FF' },
    '--dsw-alias-chart-tools': { light: '#D63384', dark: '#F47CC2' },
    '--dsw-alias-chart-system': { light: '#D48A0F', dark: '#F2BF4F' },

    // Scrollbars, toasts, tooltips
    '--dsw-alias-scrollbar-bg-l1': { light: '#D7E0EE', dark: '#2F3547' },
    '--dsw-alias-scrollbar-bg-l2': { light: '#C7D3E6', dark: '#3B4257' },
    '--dsw-alias-scrollbar-hover-l1': { light: '#B0C0D9', dark: '#475069' },
    '--dsw-alias-scrollbar-hover-l2': { light: '#99ADC9', dark: '#55607D' },
    '--dsw-alias-toast-bg': { light: '#161C2C', dark: '#232838' },
    '--dsw-alias-toast-label': { light: '#F8FAFF', dark: '#F5F7FC' },
    '--dsw-alias-toast-action': { light: '#7EB0FF', dark: '#7EB0FF' },
    '--dsw-alias-tooltip-bg': { light: '#161C2C', dark: '#252B3C' },
    '--dsw-alias-tooltip-label': { light: '#F8FAFF', dark: '#F5F7FC' },
    '--dsw-alias-turn-trigger-bg': layer1Fill,
    '--dsw-alias-turn-trigger-bg-hover': { light: '#EAF0FA', dark: s.darkLayer2 },
  };

  const shiki = isLive
    ? {
        light: {
          keyword: '#DE193B',
          function: '#1950E0',
          string: '#0A8554',
          stringExpression: '#0A8554',
          constant: '#D11A80',
          parameter: '#B56400',
          comment: '#6E7A94',
          punctuation: '#3B485E',
          link: s.linkLight,
        },
        dark: {
          keyword: '#FF5773',
          function: '#5CA0FF',
          string: '#3AE39B',
          stringExpression: '#3AE39B',
          constant: '#FF6EC7',
          parameter: '#FFD04D',
          comment: '#7A85A3',
          punctuation: '#C4CEE3',
          link: s.linkDark,
        },
      }
    : {
        light: {
          keyword: '#D42240',
          function: '#2058DB',
          string: '#108256',
          stringExpression: '#108256',
          constant: '#C4207B',
          parameter: '#AB6300',
          comment: '#78849B',
          punctuation: '#475569',
          link: s.linkLight,
        },
        dark: {
          keyword: '#FF6B81',
          function: '#6DA8FF',
          string: '#4BD697',
          stringExpression: '#4BD697',
          constant: '#F47CC2',
          parameter: '#F2BF4F',
          comment: '#727C94',
          punctuation: '#B6C0D4',
          link: s.linkDark,
        },
      };

  return {
    tokens,
    shiki,
    accentRgb: { light: s.accentRgbLight, dark: s.accentRgbDark },
  };
}
