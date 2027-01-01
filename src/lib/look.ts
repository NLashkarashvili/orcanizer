import { LOOK_KEY } from '../store/keys';
import { NATIVE } from './native';

export type Look = 'dark' | 'light';
/** The page background (bg) in styles.css, for the browser's own bar. */
const BAR: Record<Look, string> = { dark: '#0A1621', light: '#F3F7F8' };

/** The look picked when the device wouldn't save it: it lasts until the app closes. */
let unsaved: Look | null = null;

/** Dark unless the user picked light on this device. */
export function getLook(): Look {
  if (unsaved) return unsaved;
  try { return localStorage.getItem(LOOK_KEY) === 'light' ? 'light' : 'dark'; } catch { return 'dark'; }
}

/** Colour the page, the browser's bar, and the phone's clock and battery icons to match. */
export function showLook(look: Look = getLook()) {
  document.documentElement.dataset.look = look;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[look]);
  if (NATIVE) void import('@capacitor/core').then(({ SystemBars, SystemBarsStyle }) => SystemBars.setStyle({ style: look === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light })).catch(() => { /* the icons keep their colour */ });
}

export function setLook(look: Look) {
  try { localStorage.setItem(LOOK_KEY, look); unsaved = null; } catch { unsaved = look; }
  showLook(look);
}
