import { SCENE } from './size.js';

const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
const mix = (a, b, u) => a + (b - a) * u;
const ease = x => x * x * (3 - 2 * x);

// The wallpapers have about two pixels for each unit of the scene. More than this looks soft.
const SHARPEST = 2.3;

export const DOG_GROUND = 900; // where the dog sits, in the scene
export const PAWS_ABOVE_DOCK = 26; // pixels

// A view is the position of the scene in the window: its left upper corner in pixels, and pixels for each unit.

// Close to the dog. dock: height of the snowdrift with the buttons, which hides the lower end of the window.
export function dogView({ width, height, dock }) {
  const free = height - dock;
  const scale = Math.max(width / SCENE.width, Math.min(SHARPEST, width / 310, (free * 0.62) / 258));
  const x = clamp(width / 2 - 640 * scale, width - SCENE.width * scale, 0);
  const y = Math.min(0, free - PAWS_ABOVE_DOCK - DOG_GROUND * scale);
  return { x, y, scale };
}

export function mixViews(a, b, progress) {
  const u = ease(clamp(progress, 0, 1));
  const scale = a.scale * (b.scale / a.scale) ** u; // so that the zoom feels even
  // The part of the way that the zoom has made, so that the picture moves in a straight line.
  const part = Math.abs(b.scale - a.scale) < 1e-6 ? u : (scale - a.scale) / (b.scale - a.scale);
  return { x: mix(a.x, b.x, part), y: mix(a.y, b.y, part), scale };
}
