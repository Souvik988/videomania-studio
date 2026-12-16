/**
 * The classic look (the design system's own dark/light) is the default since 2026-11-21 (the user asked for the clean
 * editor, not the pixel-art UI); the pixel skin is one switch away (localStorage `opsgen.skin.v2` = 'pixel'). It sets <html data-skin>, and forces the dark theme while it is on, since the skin is dark.
 */
const KEY = 'opsgen.skin.v2';

export type Skin = 'pixel' | 'classic';

export function currentSkin(): Skin {
  try { return localStorage.getItem(KEY) === 'pixel' ? 'pixel' : 'classic'; } catch { return 'classic'; }
}

let guard: MutationObserver | null = null;

export function applySkin(skin: Skin = currentSkin()): void {
  const root = document.documentElement;
  guard?.disconnect();
  guard = null;
  if (skin === 'pixel') {
    root.dataset.skin = 'pixel';
    if (root.dataset.theme !== 'dark') root.dataset.theme = 'dark';
    /* Studio sets the theme from its own saved choice after startup: the skin keeps it dark */
    guard = new MutationObserver(() => { if (root.dataset.skin === 'pixel' && root.dataset.theme !== 'dark') root.dataset.theme = 'dark'; });
    guard.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  } else {
    delete root.dataset.skin;
  }
}

export function setSkin(skin: Skin): void {
  try { localStorage.setItem(KEY, skin); } catch { /* the skin still applies for this run */ }
  applySkin(skin);
}
