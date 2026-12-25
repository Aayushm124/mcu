// The "why it connects" notes give away plot, so they stay blurred until the visitor reveals them.
// The choice is shared by the watch path and the details panel, and remembered on this device.

const KEY = 'mcu-reel-spoilers';
let shown = false;
try {
  shown = localStorage.getItem(KEY) === '1';
} catch {}

export const spoilersShown = () => shown;

export function toggleSpoilers() {
  shown = !shown;
  try {
    localStorage.setItem(KEY, shown ? '1' : '0');
  } catch {}
  return shown;
}

export const spoilerLabel = () => (shown ? 'Hide spoilers' : 'Contains spoilers · Reveal');
