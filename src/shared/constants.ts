export const PACKAGE_NAME = 'dsh-theme-gbc';
export const ENTRY_ID = 'ui-theme-gbc';
export const SETTINGS_SECTION_ID = 'gbc-theme';
export const STYLE_ELEMENT_ID = 'dsh-theme-gbc-style';
export const BACKDROP_ELEMENT_ID = 'dsh-theme-gbc-backdrop';
export const SPLASH_ELEMENT_ID = 'dsh-theme-gbc-splash';
export const STORAGE_KEY = 'dsh-theme-gbc:prefs:v2';
export const CUSTOM_WALLPAPER_KEY = 'dsh-theme-gbc:custom-wallpaper:v1';
export const SPLASH_SESSION_KEY = 'dsh-theme-gbc:splash-played:v1';

export type GbcFxKind = 'stage' | 'embers' | 'rain' | 'rhythm' | 'synth' | 'warmdust';

export interface MemberChordSpec {
  readonly id: 'nina' | 'momoka' | 'subaru' | 'tomo' | 'rupa';
  readonly nameZh: string;
  readonly nameJa: string;
  readonly role: string;
  readonly syntaxRole: string;
  readonly swatch: string;
}

export const MEMBER_CHORDS: readonly MemberChordSpec[] = [
  {
    id: 'nina',
    nameZh: '井芹仁菜',
    nameJa: 'Iseri Nina',
    role: 'Vocal',
    syntaxRole: '关键字 · Keyword',
    swatch: '#E5394A',
  },
  {
    id: 'momoka',
    nameZh: '河原木桃香',
    nameJa: 'Kawaragi Momoka',
    role: 'Guitar',
    syntaxRole: '函数名 · Function',
    swatch: '#3B82F6',
  },
  {
    id: 'subaru',
    nameZh: '安和昴',
    nameJa: 'Awa Subaru',
    role: 'Drums',
    syntaxRole: '字符串 · String',
    swatch: '#22C57E',
  },
  {
    id: 'tomo',
    nameZh: '海老冢智',
    nameJa: 'Ebizuka Tomo',
    role: 'Keyboard',
    syntaxRole: '常量/数字 · Constant',
    swatch: '#EC4899',
  },
  {
    id: 'rupa',
    nameZh: 'Rupa',
    nameJa: 'ルパ',
    role: 'Bass',
    syntaxRole: '参数 · Parameter',
    swatch: '#EAB308',
  },
] as const;

export interface GbcQuote {
  readonly id: string;
  readonly tag: string;
  readonly text: string;
  readonly sub: string;
}

export const GBC_QUOTES: readonly GbcQuote[] = [
  {
    id: 'zattou',
    tag: 'OP · 川崎街头',
    text: '雑踏、僕らの街 — 哪怕逆着人潮，代码也要照自己的节拍跑。',
    sub: 'TOGENASHI TOGEARI · Kawasaki',
  },
  {
    id: 'pinky',
    tag: '小拇指暗号',
    text: '编译报错、需求乱改、心情不爽的时候——就对世界竖起小拇指吧。',
    sub: '小指を立てる · Iseri Nina',
  },
  {
    id: 'lamp',
    tag: '台灯梗',
    text: '川崎出租屋的台灯今天也还亮着，深夜调 Bug 别忘护眼。',
    sub: 'Kawasaki Room Lamp · Late Night Session',
  },
  {
    id: 'sora-no-hako',
    tag: '空の箱',
    text: '空の箱 — 致每一个雨夜里不甘妥协、仍在重写逻辑的你。',
    sub: 'La Cittadella Rainy Night · Momoka',
  },
  {
    id: 'hazete-saku',
    tag: '爆ぜて咲く',
    text: '爆ぜて咲く — 五色和弦齐鸣，把堆积的 Issue 全部炸裂盛开。',
    sub: 'Livehouse Encore Mode',
  },
] as const;
