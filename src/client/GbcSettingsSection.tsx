import { useRef, useState, useSyncExternalStore, type ChangeEvent, type JSX } from 'react';
import { GBC_QUOTES } from '../shared/constants.js';
import { getPresetMeta, PRESET_CATALOG, type GbcIntensity, type GbcPresetId } from '../shared/prefs.js';
import {
  clearCustomMedia,
  getStartupVideoUrl,
  hasCustomMedia,
  resolveThumbnailUrl,
  resolveWallpaperMedia,
  uploadCustomMedia,
} from './assets.js';
import type { GbcPrefsStore } from './store.js';

export interface GbcSettingsSectionProps {
  store: GbcPrefsStore;
  getColorScheme: () => 'light' | 'dark';
  getThemePreference?: () => 'light' | 'dark' | 'system';
  setThemePreference?: (pref: 'light' | 'dark' | 'system') => void;
  subscribeColorScheme: (listener: () => void) => () => void;
  onReplaySplash?: () => boolean;
  owner?: {
    close?: () => void;
  };
}

interface SwitchRowProps {
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}

function SwitchRow({ label, hint, checked, disabled, onChange }: SwitchRowProps): JSX.Element {
  return (
    <div className="dsh-gbc-row" style={disabled ? { opacity: 0.52 } : undefined}>
      <div>
        <div className="dsh-gbc-row-label">{label}</div>
        <div className="dsh-gbc-row-hint">{hint}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        className="dsh-gbc-switch"
        onClick={() => onChange(!checked)}
      >
        <span className="dsh-gbc-switch-thumb" />
      </button>
    </div>
  );
}

export function GbcSettingsSection(props: GbcSettingsSectionProps): JSX.Element {
  const {
    store,
    getColorScheme,
    getThemePreference,
    setThemePreference,
    subscribeColorScheme,
    onReplaySplash,
  } = props;
  const prefs = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  useSyncExternalStore(store.subscribe, store.getCustomRev, store.getCustomRev);
  const colorScheme = useSyncExternalStore(subscribeColorScheme, getColorScheme, getColorScheme);
  const readPref = getThemePreference ?? getColorScheme;
  const themePref = useSyncExternalStore(subscribeColorScheme, readPref, readPref);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeMeta = getPresetMeta(prefs.preset);
  const activeMedia = resolveWallpaperMedia(prefs.preset);
  const hasStartupSplash = getStartupVideoUrl() !== null;
  const isCustom = hasCustomMedia(prefs.preset);
  const quote = GBC_QUOTES[quoteIdx % GBC_QUOTES.length];

  const handleSelectPreset = (id: GbcPresetId): void => {
    setUploadMsg(null);
    store.update('preset', id);
  };

  const handleIntensity = (mode: GbcIntensity): void => {
    store.update('intensity', mode);
  };

  const handleFilePicked = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    setUploadMsg('正在导入动态壁纸…');
    try {
      const result = await uploadCustomMedia(prefs.preset, file);
      setUploadMsg(result.message);
      if (result.ok) store.notifyCustomWallpaperChanged();
    } finally {
      setUploading(false);
    }
  };

  const handleClearCustom = async (): Promise<void> => {
    await clearCustomMedia(prefs.preset);
    setUploadMsg(`已恢复「${activeMeta.shortName}」内置动漫插画背景。`);
    store.notifyCustomWallpaperChanged();
  };

  return (
    <div className="dsh-gbc-page" data-gbc-settings="">
      <section className="dsh-gbc-hero">
        <div className="dsh-gbc-hero-strip" />
        <div className="dsh-gbc-hero-body">
          <div>
            <div className="dsh-gbc-hero-title">
              <span>{activeMeta.title}</span>
              <span className="dsh-gbc-badge">
                {colorScheme === 'dark' ? activeMeta.darkName : activeMeta.lightName}
              </span>
              {prefs.wallpaperEnabled && (
                <span className="dsh-gbc-badge">
                  {prefs.dynamicFx && activeMedia.kind === 'video' ? '动态壁纸 · 1080p60' : '静态壁纸'}
                </span>
              )}
            </div>
            <div className="dsh-gbc-hero-sub">{activeMeta.sceneDesc}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            {prefs.enabled && prefs.wallpaperEnabled && (
              <div className="dsh-gbc-segmented" role="group" aria-label="壁纸动静切换">
                <button
                  type="button"
                  className="dsh-gbc-seg-btn"
                  data-selected={prefs.dynamicFx}
                  onClick={() => store.update('dynamicFx', true)}
                >
                  动态壁纸
                </button>
                <button
                  type="button"
                  className="dsh-gbc-seg-btn"
                  data-selected={!prefs.dynamicFx}
                  onClick={() => store.update('dynamicFx', false)}
                >
                  静态壁纸
                </button>
              </div>
            )}
            <button
              type="button"
              role="switch"
              aria-checked={prefs.enabled}
              aria-label="启用 GBC 主题"
              className="dsh-gbc-switch"
              onClick={() => store.update('enabled', !prefs.enabled)}
            >
              <span className="dsh-gbc-switch-thumb" />
            </button>
          </div>
        </div>
      </section>

      <section className="dsh-gbc-card" style={!prefs.enabled ? { opacity: 0.54 } : undefined}>
        <div className="dsh-gbc-section-title">舞台与角色主题 · Band &amp; Members (合体 + 5 人)</div>
        {setThemePreference && (
          <div className="dsh-gbc-row" style={{ paddingTop: 0 }}>
            <div>
              <div className="dsh-gbc-row-label">深浅色外观（同步 DSH 全局）</div>
              <div className="dsh-gbc-row-hint">
                当前：{colorScheme === 'dark' ? activeMeta.darkName : activeMeta.lightName}；点击直接切换浅色 / 深色 / 跟随系统。
              </div>
            </div>
            <div className="dsh-gbc-segmented" role="group" aria-label="深浅色切换">
              <button
                type="button"
                className="dsh-gbc-seg-btn"
                data-selected={themePref === 'light'}
                onClick={() => setThemePreference('light')}
              >
                浅色
              </button>
              <button
                type="button"
                className="dsh-gbc-seg-btn"
                data-selected={themePref === 'dark'}
                onClick={() => setThemePreference('dark')}
              >
                深色
              </button>
              <button
                type="button"
                className="dsh-gbc-seg-btn"
                data-selected={themePref === 'system'}
                onClick={() => setThemePreference('system')}
              >
                跟随系统
              </button>
            </div>
          </div>
        )}
        <div className="dsh-gbc-preset-grid">
          {PRESET_CATALOG.map((item) => {
            const selected = prefs.preset === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!prefs.enabled}
                className="dsh-gbc-preset-card"
                data-selected={selected}
                onClick={() => handleSelectPreset(item.id)}
              >
                <div className="dsh-gbc-preset-thumb">
                  <img src={resolveThumbnailUrl(item.id)} alt={item.shortName} />
                  <div className="dsh-gbc-preset-label">
                    <div className="dsh-gbc-preset-name">
                      <span className="dsh-gbc-dot" style={{ backgroundColor: item.accent }} />
                      <span>{item.shortName}</span>
                    </div>
                    <div className="dsh-gbc-preset-role">{item.roleBadge}</div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="dsh-gbc-card" style={!prefs.enabled ? { opacity: 0.54 } : undefined}>
        <div className="dsh-gbc-section-title">真·动态壁纸引擎 · WebGL Living + MP4/WebM Video</div>

        <SwitchRow
          label="启用全屏动态动漫背景"
          hint="在 DSH 底层铺设当前角色动态壁纸，侧栏与卡片自动切换为半透明毛玻璃。"
          checked={prefs.wallpaperEnabled}
          disabled={!prefs.enabled}
          onChange={(v) => store.update('wallpaperEnabled', v)}
        />

        <div className="dsh-gbc-row" style={!prefs.enabled || !prefs.wallpaperEnabled ? { opacity: 0.52 } : undefined}>
          <div>
            <div className="dsh-gbc-row-label">壁纸模式（动态视频 / 静态插画）</div>
            <div className="dsh-gbc-row-hint">
              动态模式播 1080p 60fps 演出视频循环；静态模式自动释放视频解码、展示高清静图更省电。
            </div>
          </div>
          <div className="dsh-gbc-segmented" role="group" aria-label="壁纸模式切换">
            <button
              type="button"
              className="dsh-gbc-seg-btn"
              disabled={!prefs.enabled || !prefs.wallpaperEnabled}
              data-selected={prefs.dynamicFx}
              onClick={() => store.update('dynamicFx', true)}
            >
              动态壁纸
            </button>
            <button
              type="button"
              className="dsh-gbc-seg-btn"
              disabled={!prefs.enabled || !prefs.wallpaperEnabled}
              data-selected={!prefs.dynamicFx}
              onClick={() => store.update('dynamicFx', false)}
            >
              静态壁纸
            </button>
          </div>
        </div>

        <div className="dsh-gbc-row" style={!prefs.enabled ? { opacity: 0.52 } : undefined}>
          <div>
            <div className="dsh-gbc-row-label">启动开机动画（DeepSeek Harness × GBC）</div>
            <div className="dsh-gbc-row-hint">
              每次打开 DSH 时播放一次 1080p 60fps 五人开场动画，点击屏幕或按 ESC 可随时跳过。
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            {hasStartupSplash && onReplaySplash && (
              <button
                type="button"
                className="dsh-gbc-btn"
                disabled={!prefs.enabled}
                onClick={() => onReplaySplash()}
              >
                立即重播
              </button>
            )}
            <button
              type="button"
              role="switch"
              aria-checked={prefs.startupSplash}
              aria-label="启动开机动画"
              disabled={!prefs.enabled}
              className="dsh-gbc-switch"
              onClick={() => store.update('startupSplash', !prefs.startupSplash)}
            >
              <span className="dsh-gbc-switch-thumb" />
            </button>
          </div>
        </div>

        <div className="dsh-gbc-row" style={!prefs.enabled || !prefs.wallpaperEnabled ? { opacity: 0.52 } : undefined}>
          <div>
            <div className="dsh-gbc-row-label">壁纸可见度</div>
            <div className="dsh-gbc-row-hint">默认 100% 完整清晰展现背景与人物，不额外压暗；需要更强对比时可适当调低。</div>
          </div>
          <div className="dsh-gbc-slider-wrap">
            <input
              type="range"
              min={40}
              max={100}
              step={5}
              value={prefs.wallpaperOpacity}
              disabled={!prefs.enabled || !prefs.wallpaperEnabled}
              className="dsh-gbc-slider"
              onChange={(e) => store.update('wallpaperOpacity', Number(e.target.value))}
            />
            <span className="dsh-gbc-slider-val">{prefs.wallpaperOpacity}%</span>
          </div>
        </div>

        <div className="dsh-gbc-row" style={!prefs.enabled || !prefs.wallpaperEnabled ? { opacity: 0.52 } : undefined}>
          <div>
            <div className="dsh-gbc-row-label">卡片毛玻璃模糊度</div>
            <div className="dsh-gbc-row-hint">控制侧边栏、消息气泡与输入框的磨砂透光质感。</div>
          </div>
          <div className="dsh-gbc-slider-wrap">
            <input
              type="range"
              min={0}
              max={20}
              step={2}
              value={prefs.glassBlur}
              disabled={!prefs.enabled || !prefs.wallpaperEnabled}
              className="dsh-gbc-slider"
              onChange={(e) => store.update('glassBlur', Number(e.target.value))}
            />
            <span className="dsh-gbc-slider-val">{prefs.glassBlur}px</span>
          </div>
        </div>

        <div className="dsh-gbc-row" style={!prefs.enabled || !prefs.wallpaperEnabled ? { opacity: 0.52 } : undefined}>
          <div>
            <div className="dsh-gbc-row-label">导入真·动态视频 / 本地 GBC 壁纸</div>
            <div className="dsh-gbc-row-hint">
              {uploadMsg ??
                `支持直接导入 MP4 / WebM（如 Wallpaper Engine 导出或 OP/Live 片段，最高 80MB）、动态 WebP、GIF 或官图到「${activeMeta.shortName}」。`}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/mp4,video/webm,image/webp,image/gif,image/jpeg,image/png"
              style={{ display: 'none' }}
              onChange={(e) => void handleFilePicked(e)}
            />
            <button
              type="button"
              className="dsh-gbc-btn"
              disabled={!prefs.enabled || !prefs.wallpaperEnabled || uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? '导入中…' : '导入视频/图片'}
            </button>
            {isCustom && (
              <button type="button" className="dsh-gbc-btn" onClick={() => void handleClearCustom()}>
                恢复内置
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="dsh-gbc-card" style={!prefs.enabled ? { opacity: 0.54 } : undefined}>
        <div className="dsh-gbc-section-title">视觉浓度与细节 · Stage Intensity &amp; Details</div>
        <div className="dsh-gbc-intensity-grid">
          <button
            type="button"
            disabled={!prefs.enabled}
            className="dsh-gbc-choice"
            data-selected={prefs.intensity === 'rehearsal'}
            onClick={() => handleIntensity('rehearsal')}
          >
            <div className="dsh-gbc-choice-head">
              <span>排练室 · Rehearsal</span>
              <span className="dsh-gbc-badge">推荐日用</span>
            </div>
            <div className="dsh-gbc-choice-desc">柔和微动与克制对比，适合长时间写代码。</div>
          </button>

          <button
            type="button"
            disabled={!prefs.enabled}
            className="dsh-gbc-choice"
            data-selected={prefs.intensity === 'livehouse'}
            onClick={() => handleIntensity('livehouse')}
          >
            <div className="dsh-gbc-choice-head">
              <span>Livehouse · Stage</span>
              <span className="dsh-gbc-badge">高燃舞台</span>
            </div>
            <div className="dsh-gbc-choice-desc">更强呼吸动感、高对比高亮与焦点霓虹边光。</div>
          </button>
        </div>

        <SwitchRow
          label="五色和弦代码高亮（Shiki）"
          hint="红(仁菜·关键字) / 蓝(桃香·函数) / 绿(昴·字符串) / 粉(智·常量) / 金(Rupa·参数)。"
          checked={prefs.chordSyntax}
          disabled={!prefs.enabled}
          onChange={(v) => store.update('chordSyntax', v)}
        />
        <SwitchRow
          label="顶部极细五色乐队边带"
          hint="在窗口最顶端保留一条 2~3px 的无刺有刺五色装饰线。"
          checked={prefs.bandStrip}
          disabled={!prefs.enabled}
          onChange={(v) => store.update('bandStrip', v)}
        />
        <SwitchRow
          label="设置页 GBC 暗号彩蛋"
          hint="仅在本设置页底部展示经典暗号，不打扰主聊天区。"
          checked={prefs.easterEggQuotes}
          onChange={(v) => store.update('easterEggQuotes', v)}
        />
      </section>

      {prefs.easterEggQuotes && (
        <section className="dsh-gbc-quote-box">
          <div>
            <span className="dsh-gbc-quote-tag">{quote.tag}</span>
            <div className="dsh-gbc-quote-text">{quote.text}</div>
            <div className="dsh-gbc-quote-sub">{quote.sub}</div>
          </div>
          <button
            type="button"
            className="dsh-gbc-btn"
            onClick={() => setQuoteIdx((i) => (i + 1) % GBC_QUOTES.length)}
          >
            换一句暗号
          </button>
        </section>
      )}

      <div className="dsh-gbc-foot">
        <span>提示：如同时启用 dsh-claude-style，请将其配色设为「跟随宿主」以完整显示动态背景。</span>
        <button type="button" className="dsh-gbc-btn" onClick={() => store.reset()}>
          恢复默认
        </button>
      </div>
    </div>
  );
}
