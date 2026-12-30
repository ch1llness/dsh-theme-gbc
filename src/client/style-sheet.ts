import { BACKDROP_ELEMENT_ID, SPLASH_ELEMENT_ID, STYLE_ELEMENT_ID } from '../shared/constants.js';
import type { GbcThemePrefs } from '../shared/prefs.js';
import { resolveThemeBundle } from './tokens.js';

export function buildStylesheet(prefs: GbcThemePrefs): string {
  const bundle = resolveThemeBundle(prefs.preset, prefs.intensity, prefs.wallpaperEnabled);
  const { light, dark } = bundle.shiki;
  const isLive = prefs.intensity === 'livehouse';

  const parts: string[] = [];

  if (prefs.enabled && prefs.wallpaperEnabled) {
    const blurPx = prefs.glassBlur;
    parts.push(`
/* dsh-theme-gbc: Animated anime wallpaper backdrop + frosted glass integration */
@keyframes dsh-gbc-kenburns {
  0% {
    transform: scale(1.03) translate3d(0%, 0%, 0);
  }
  50% {
    transform: scale(1.08) translate3d(-1.2%, -0.8%, 0);
  }
  100% {
    transform: scale(1.03) translate3d(0%, 0%, 0);
  }
}

#${BACKDROP_ELEMENT_ID} {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  background: #0D0F15;
}

body:not([data-ds-dark-theme]) #${BACKDROP_ELEMENT_ID} {
  background: #F4F7FC;
}

#${BACKDROP_ELEMENT_ID} .dsh-gbc-bg-img,
#${BACKDROP_ELEMENT_ID} .dsh-gbc-bg-video,
#${BACKDROP_ELEMENT_ID} .dsh-gbc-bg-gl {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  will-change: transform, opacity;
  transition: opacity 280ms ease;
}

#${BACKDROP_ELEMENT_ID} .dsh-gbc-bg-breathe {
  animation: dsh-gbc-kenburns 26s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  #${BACKDROP_ELEMENT_ID} .dsh-gbc-bg-breathe {
    animation: none;
  }
}

#${BACKDROP_ELEMENT_ID} .dsh-gbc-bg-scrim,
#${BACKDROP_ELEMENT_ID} .dsh-gbc-bg-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

body[data-dsh-gbc-wallpaper="on"],
body[data-dsh-gbc-wallpaper="on"][data-dsh-claude-style] {
  background: transparent !important;
  background-color: transparent !important;
  --dsh-claude-canvas: transparent !important;
}

body[data-dsh-gbc-wallpaper="on"] #root,
body[data-dsh-gbc-wallpaper="on"][data-dsh-claude-style] #root {
  position: relative;
  z-index: 1;
  background: transparent !important;
  background-color: transparent !important;
}

body[data-dsh-gbc-wallpaper="on"][data-dsh-claude-style]::after {
  background: transparent !important;
}

body[data-dsh-gbc-wallpaper="on"] [data-slot="sidebar"] {
  backdrop-filter: blur(${blurPx}px);
  -webkit-backdrop-filter: blur(${blurPx}px);
}

body[data-dsh-gbc-wallpaper="on"] [data-composer-card],
body[data-dsh-gbc-wallpaper="on"] [data-message-bubble],
body[data-dsh-gbc-wallpaper="on"] [data-session-panel] {
  backdrop-filter: blur(${Math.max(4, blurPx)}px);
  -webkit-backdrop-filter: blur(${Math.max(4, blurPx)}px);
}
`);
  }

  if (prefs.enabled && prefs.chordSyntax) {
    parts.push(`
/* dsh-theme-gbc: Five-Member Chord Shiki syntax highlighting */
:root {
  --shiki-token-keyword: ${light.keyword};
  --shiki-token-function: ${light.function};
  --shiki-token-string: ${light.string};
  --shiki-token-string-expression: ${light.stringExpression};
  --shiki-token-constant: ${light.constant};
  --shiki-token-parameter: ${light.parameter};
  --shiki-token-comment: ${light.comment};
  --shiki-token-punctuation: ${light.punctuation};
  --shiki-token-link: ${light.link};
}

body[data-ds-dark-theme] {
  --shiki-token-keyword: ${dark.keyword};
  --shiki-token-function: ${dark.function};
  --shiki-token-string: ${dark.string};
  --shiki-token-string-expression: ${dark.stringExpression};
  --shiki-token-constant: ${dark.constant};
  --shiki-token-parameter: ${dark.parameter};
  --shiki-token-comment: ${dark.comment};
  --shiki-token-punctuation: ${dark.punctuation};
  --shiki-token-link: ${dark.link};
}
`);
  }

  if (prefs.enabled && prefs.bandStrip) {
    const height = isLive ? '3px' : '2px';
    const opacity = isLive ? '0.96' : '0.84';
    const glow = isLive
      ? `box-shadow: 0 1px 12px rgba(${bundle.accentRgb.dark}, 0.38);`
      : 'box-shadow: none;';
    parts.push(`
/* dsh-theme-gbc: Five-member band top accent strip */
body[data-dsh-gbc-strip="on"]::before {
  content: "";
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: ${height};
  background: linear-gradient(90deg, #E5394A 0% 20%, #3B82F6 20% 40%, #22C57E 40% 60%, #EC4899 60% 80%, #EAB308 80% 100%);
  opacity: ${opacity};
  ${glow}
  pointer-events: none;
  z-index: 2147483640;
}
`);
  }

  if (prefs.enabled && isLive) {
    parts.push(`
/* dsh-theme-gbc: Livehouse focus rim glow */
body[data-ds-dark-theme][data-dsh-gbc-intensity="livehouse"] [data-composer-card]:focus-within {
  box-shadow: 0 0 0 1px rgba(${bundle.accentRgb.dark}, 0.45), 0 8px 28px rgba(0, 0, 0, 0.40);
}
`);
  }

  // Startup splash overlay styles (plays once on launch, click or ESC skips immediately)
  parts.push(`
/* dsh-theme-gbc: Startup splash overlay */
#${SPLASH_ELEMENT_ID} {
  position: fixed;
  inset: 0;
  z-index: 2147483645;
  background: #06070B;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 1;
  transition: opacity 320ms ease;
}

#${SPLASH_ELEMENT_ID}[data-closing="true"] {
  opacity: 0;
  pointer-events: none;
}

#${SPLASH_ELEMENT_ID} .dsh-gbc-splash-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
}

@media (max-aspect-ratio: 4/3) {
  #${SPLASH_ELEMENT_ID} .dsh-gbc-splash-video {
    object-fit: contain;
  }
}

#${SPLASH_ELEMENT_ID} .dsh-gbc-splash-skip {
  position: fixed;
  right: 22px;
  bottom: 22px;
  z-index: 1;
  padding: 7px 14px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: rgba(10, 12, 18, 0.62);
  color: rgba(255, 255, 255, 0.92);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.02em;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  cursor: pointer;
  transition: background-color 140ms ease, transform 140ms ease;
}

#${SPLASH_ELEMENT_ID} .dsh-gbc-splash-skip:hover {
  background: rgba(229, 57, 74, 0.82);
  transform: translateY(-1px);
}
`);

  // Dedicated Settings page styles
  parts.push(`
/* dsh-theme-gbc: Settings page */
.dsh-gbc-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 4px 2px 28px;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 1.5;
}

.dsh-gbc-hero {
  position: relative;
  overflow: hidden;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
}

.dsh-gbc-hero-strip {
  height: 3px;
  width: 100%;
  background: linear-gradient(90deg, #E5394A 0% 20%, #3B82F6 20% 40%, #22C57E 40% 60%, #EC4899 60% 80%, #EAB308 80% 100%);
}

.dsh-gbc-hero-body {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 15px 18px;
}

.dsh-gbc-hero-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 15.5px;
  font-weight: 600;
}

.dsh-gbc-hero-sub {
  margin-top: 3px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}

.dsh-gbc-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  background: var(--dsw-alias-state-business-tertiary, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-link));
  border: 1px solid var(--dsw-alias-border-l1);
}

.dsh-gbc-card {
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dsh-gbc-section-title {
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--dsw-alias-label-secondary);
}

.dsh-gbc-preset-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

@media (max-width: 640px) {
  .dsh-gbc-preset-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.dsh-gbc-preset-card {
  position: relative;
  overflow: hidden;
  border-radius: 10px;
  border: 1.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: #FFFFFF;
  padding: 0;
  text-align: left;
  cursor: pointer;
  transition: transform 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
}

.dsh-gbc-preset-card:hover {
  transform: translateY(-1px);
}

.dsh-gbc-preset-card[data-selected="true"] {
  border-color: var(--dsw-alias-brand-primary);
  box-shadow: 0 0 0 1px var(--dsw-alias-brand-primary);
}

.dsh-gbc-preset-thumb {
  position: relative;
  height: 82px;
  overflow: hidden;
  background: #101218;
}

.dsh-gbc-preset-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.dsh-gbc-preset-thumb::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(8,10,16,0.08) 0%, rgba(8,10,16,0.82) 100%);
}

.dsh-gbc-preset-label {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 7px;
  z-index: 1;
}

.dsh-gbc-preset-name {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12.5px;
  font-weight: 600;
  color: #FFFFFF;
  text-shadow: 0 1px 4px rgba(0,0,0,0.65);
}

.dsh-gbc-preset-role {
  font-size: 10px;
  letter-spacing: 0.04em;
  color: rgba(255,255,255,0.82);
}

.dsh-gbc-intensity-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

@media (max-width: 520px) {
  .dsh-gbc-intensity-grid {
    grid-template-columns: 1fr;
  }
}

.dsh-gbc-choice {
  text-align: left;
  padding: 11px 13px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
}

.dsh-gbc-choice[data-selected="true"] {
  border-color: var(--dsw-alias-appearance-selected-border, var(--dsw-alias-brand-primary));
  background: var(--dsw-alias-appearance-selected-fill, var(--dsw-alias-bg-layer-2));
}

.dsh-gbc-choice-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-weight: 600;
  font-size: 13px;
}

.dsh-gbc-choice-desc {
  margin-top: 3px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}

.dsh-gbc-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 5px 0;
}

.dsh-gbc-row + .dsh-gbc-row {
  border-top: 1px solid var(--dsw-alias-border-l1);
  padding-top: 11px;
}

.dsh-gbc-row-label {
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}

.dsh-gbc-row-hint {
  margin-top: 2px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}

.dsh-gbc-slider-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 170px;
}

.dsh-gbc-slider {
  flex: 1;
  accent-color: var(--dsw-alias-brand-primary);
  cursor: pointer;
}

.dsh-gbc-slider-val {
  min-width: 38px;
  text-align: right;
  font-family: var(--ds-font-family-code, ui-monospace, monospace);
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}

.dsh-gbc-switch {
  position: relative;
  width: 38px;
  height: 22px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-border-l2));
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
  transition: background-color 140ms ease, border-color 140ms ease;
}

.dsh-gbc-switch[aria-checked="true"] {
  background: var(--dsw-alias-brand-primary);
  border-color: var(--dsw-alias-brand-primary);
}

.dsh-gbc-switch-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #FFFFFF;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.22);
  transition: transform 140ms ease;
}

.dsh-gbc-switch[aria-checked="true"] .dsh-gbc-switch-thumb {
  transform: translateX(16px);
}

.dsh-gbc-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.dsh-gbc-quote-box {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px dashed var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
}

.dsh-gbc-quote-tag {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  color: var(--dsw-alias-brand-primary);
  margin-bottom: 2px;
}

.dsh-gbc-quote-text {
  font-size: 12.5px;
  color: var(--dsw-alias-label-primary);
}

.dsh-gbc-quote-sub {
  margin-top: 2px;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}

.dsh-gbc-btn {
  padding: 5px 11px;
  border-radius: 7px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-button-elevated-fill, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  flex-shrink: 0;
}

.dsh-gbc-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover-solid, var(--dsw-alias-bg-layer-2));
}

.dsh-gbc-segmented {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  flex-shrink: 0;
}

.dsh-gbc-seg-btn {
  padding: 4px 11px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}

.dsh-gbc-seg-btn[data-selected="true"] {
  background: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-label-primary-foreground, #FFFFFF);
}

.dsh-gbc-seg-btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.dsh-gbc-foot {
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
`);

  return parts.join('\n');
}

export function applyManagedStyle(prefs: GbcThemePrefs): void {
  if (typeof document === 'undefined') return;
  let el = document.getElementById(STYLE_ELEMENT_ID) as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement('style');
    el.id = STYLE_ELEMENT_ID;
    el.setAttribute('data-plugin', 'dsh-theme-gbc');
    document.head.appendChild(el);
  }
  el.textContent = buildStylesheet(prefs);

  const body = document.body;
  if (body) {
    if (prefs.enabled) {
      body.setAttribute('data-dsh-gbc-theme', prefs.preset);
      body.setAttribute('data-dsh-gbc-intensity', prefs.intensity);
      body.setAttribute('data-dsh-gbc-strip', prefs.bandStrip ? 'on' : 'off');
      body.setAttribute('data-dsh-gbc-wallpaper', prefs.wallpaperEnabled ? 'on' : 'off');
    } else {
      body.removeAttribute('data-dsh-gbc-theme');
      body.removeAttribute('data-dsh-gbc-intensity');
      body.removeAttribute('data-dsh-gbc-strip');
      body.removeAttribute('data-dsh-gbc-wallpaper');
    }
  }
}

export function removeManagedStyle(): void {
  if (typeof document === 'undefined') return;
  const el = document.getElementById(STYLE_ELEMENT_ID);
  if (el) el.remove();
  const body = document.body;
  if (body) {
    body.removeAttribute('data-dsh-gbc-theme');
    body.removeAttribute('data-dsh-gbc-intensity');
    body.removeAttribute('data-dsh-gbc-strip');
    body.removeAttribute('data-dsh-gbc-wallpaper');
  }
}
