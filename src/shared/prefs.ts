import type { GbcFxKind } from './constants.js';

export type GbcPresetId = 'togenashi' | 'nina' | 'momoka' | 'subaru' | 'tomo' | 'rupa';
export type GbcIntensity = 'rehearsal' | 'livehouse';

export interface GbcThemePrefs {
  enabled: boolean;
  preset: GbcPresetId;
  intensity: GbcIntensity;
  wallpaperEnabled: boolean;
  dynamicFx: boolean;
  startupSplash: boolean;
  wallpaperOpacity: number; // 40..100 (% brightness/visibility of live wallpaper)
  glassBlur: number; // 0..20 (px backdrop-filter blur)
  chordSyntax: boolean;
  bandStrip: boolean;
  easterEggQuotes: boolean;
}

export const PRESET_IDS: readonly GbcPresetId[] = [
  'togenashi',
  'nina',
  'momoka',
  'subaru',
  'tomo',
  'rupa',
] as const;

export const INTENSITIES: readonly GbcIntensity[] = ['rehearsal', 'livehouse'] as const;

export const DEFAULT_PREFS: Readonly<GbcThemePrefs> = Object.freeze({
  enabled: true,
  preset: 'togenashi',
  intensity: 'rehearsal',
  wallpaperEnabled: true,
  dynamicFx: true,
  startupSplash: true,
  wallpaperOpacity: 100,
  glassBlur: 4,
  chordSyntax: true,
  bandStrip: true,
  easterEggQuotes: true,
});

export interface PresetMeta {
  readonly id: GbcPresetId;
  readonly title: string;
  readonly shortName: string;
  readonly roleBadge: string;
  readonly accent: string;
  readonly fxKind: GbcFxKind;
  readonly fxLabel: string;
  readonly sceneDesc: string;
  readonly lightName: string;
  readonly darkName: string;
}

export const PRESET_CATALOG: readonly PresetMeta[] = [
  {
    id: 'togenashi',
    title: 'TOGENASHI TOGEARI · 合体舞台',
    shortName: '无刺有刺 · 合体',
    roleBadge: 'ALL 5 MEMBERS',
    accent: '#E5394A',
    fxKind: 'stage',
    fxLabel: '五色舞台光束 + 摇滚声波 + 火星',
    sceneDesc: '五人同台川崎露天 Livehouse，红蓝绿粉金五道聚光灯交汇。',
    lightName: '浅色 · 极净冰白',
    darkName: '深色 · 川崎之夜',
  },
  {
    id: 'nina',
    title: '井芹仁菜 · Iseri Nina',
    shortName: '井芹仁菜',
    roleBadge: 'VOCAL · RED',
    accent: '#E5394A',
    fxKind: 'embers',
    fxLabel: '炽热火星漂升 + 绯红霓虹呼吸',
    sceneDesc: '川崎天台夜色、立麦与发光台灯，燃烧感绯红摇滚主调。',
    lightName: '浅色 · 冰白绯红',
    darkName: '深色 · 天台绯夜',
  },
  {
    id: 'momoka',
    title: '河原木桃香 · Kawaragi Momoka',
    shortName: '河原木桃香',
    roleBadge: 'GUITAR · BLUE',
    accent: '#3B82F6',
    fxKind: 'rain',
    fxLabel: '《空の箱》斜雨丝 + 霓虹水涟漪',
    sceneDesc: '川崎站前雨夜砖地、路灯冷蓝倒影与街头电吉他。',
    lightName: '浅色 · 雨后冰蓝',
    darkName: '深色 · 街头雨夜',
  },
  {
    id: 'subaru',
    title: '安和昴 · Awa Subaru',
    shortName: '安和昴',
    roleBadge: 'DRUMS · GREEN',
    accent: '#22C57E',
    fxKind: 'rhythm',
    fxLabel: '翡翠鼓点脉冲环 + 节拍光粒',
    sceneDesc: '闪耀架子鼓与翡翠薄荷舞台灯，灵动护眼的青春节奏。',
    lightName: '浅色 · 薄荷冰白',
    darkName: '深色 · 翡翠节拍',
  },
  {
    id: 'tomo',
    title: '海老冢智 · Ebizuka Tomo',
    shortName: '海老冢智',
    roleBadge: 'KEYBOARD · PINK',
    accent: '#EC4899',
    fxKind: 'synth',
    fxLabel: '合成器洋红光柱 + 霓虹光棱镜',
    sceneDesc: '锐利洋红舞台追光与发光合成器，高对比都市锋芒。',
    lightName: '浅色 · 樱粉冰白',
    darkName: '深色 · 霓虹琴键',
  },
  {
    id: 'rupa',
    title: 'Rupa · ルパ',
    shortName: 'Rupa',
    roleBadge: 'BASS · AMBER',
    accent: '#EAB308',
    fxKind: 'warmdust',
    fxLabel: '琥珀暖金浮尘 + 柔和钨丝光斑',
    sceneDesc: '川崎深夜巷口暖光与日落色电贝斯，沉稳护眼低音氛围。',
    lightName: '浅色 · 暖金冰白',
    darkName: '深色 · 深夜琥珀',
  },
] as const;

export function getPresetMeta(id: GbcPresetId): PresetMeta {
  return PRESET_CATALOG.find((p) => p.id === id) ?? PRESET_CATALOG[0];
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function normalizePrefs(raw: unknown): GbcThemePrefs {
  const input = raw !== null && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    enabled: typeof input.enabled === 'boolean' ? input.enabled : DEFAULT_PREFS.enabled,
    preset:
      typeof input.preset === 'string' && (PRESET_IDS as readonly string[]).includes(input.preset)
        ? (input.preset as GbcPresetId)
        : DEFAULT_PREFS.preset,
    intensity:
      typeof input.intensity === 'string' && (INTENSITIES as readonly string[]).includes(input.intensity)
        ? (input.intensity as GbcIntensity)
        : DEFAULT_PREFS.intensity,
    wallpaperEnabled:
      typeof input.wallpaperEnabled === 'boolean'
        ? input.wallpaperEnabled
        : DEFAULT_PREFS.wallpaperEnabled,
    dynamicFx: typeof input.dynamicFx === 'boolean' ? input.dynamicFx : DEFAULT_PREFS.dynamicFx,
    startupSplash:
      typeof input.startupSplash === 'boolean' ? input.startupSplash : DEFAULT_PREFS.startupSplash,
    wallpaperOpacity: clampInt(input.wallpaperOpacity, 40, 100, DEFAULT_PREFS.wallpaperOpacity),
    glassBlur: clampInt(input.glassBlur, 0, 20, DEFAULT_PREFS.glassBlur),
    chordSyntax:
      typeof input.chordSyntax === 'boolean' ? input.chordSyntax : DEFAULT_PREFS.chordSyntax,
    bandStrip: typeof input.bandStrip === 'boolean' ? input.bandStrip : DEFAULT_PREFS.bandStrip,
    easterEggQuotes:
      typeof input.easterEggQuotes === 'boolean'
        ? input.easterEggQuotes
        : DEFAULT_PREFS.easterEggQuotes,
  };
}
