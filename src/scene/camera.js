import { SCENE } from './size.js';

export const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
export const mix = (a, b, u) => a + (b - a) * u;
export const ease = x => x * x * (3 - 2 * x);
// How far x is on its way from a to b, 0..1.
export const ramp = (x, a, b) => clamp((x - a) / (b - a), 0, 1);

// The wallpapers have about two pixels for each unit of the scene. More than this looks soft.
const SHARPEST = 2.3;

export const DOG_GROUND = 900; // where the live dog sits, in the scene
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

// Shows a part of the scene. middle: its centre in the scene. size: what has to fit into the share of the window.
// at: where in the window the centre goes, 0..1. The scene always covers the window.
export function viewOf({ width, height, middle, size, share = [1, 1], at = [0.5, 0.5] }) {
  const cover = Math.max(width / SCENE.width, height / SCENE.height);
  const scale = Math.max(cover, Math.min(SHARPEST, (width * share[0]) / size[0], (height * share[1]) / size[1]));
  return {
    x: clamp(width * at[0] - middle[0] * scale, width - SCENE.width * scale, 0),
    y: clamp(height * at[1] - middle[1] * scale, height - SCENE.height * scale, 0),
    scale,
  };
}

export function mixViews(a, b, progress) {
  const u = ease(clamp(progress, 0, 1));
  const scale = a.scale * (b.scale / a.scale) ** u; // so that the zoom feels even
  // The part of the way that the zoom has made, so that the picture moves in a straight line.
  const part = Math.abs(b.scale - a.scale) < 1e-3 ? u : (scale - a.scale) / (b.scale - a.scale);
  return { x: mix(a.x, b.x, part), y: mix(a.y, b.y, part), scale };
}

// From one place to another at a distance: the camera steps back on the way, so that the scene does not rush past.
export function travel(a, b, progress, { width, height }) {
  const u = ease(clamp(progress, 0, 1));
  const cover = Math.max(width / SCENE.width, height / SCENE.height);
  const centre = view => [(width / 2 - view.x) / view.scale, (height / 2 - view.y) / view.scale];
  const [from, to] = [centre(a), centre(b)];
  const middle = from.map((value, i) => mix(value, to[i], u));
  const far = Math.min(1, (Math.hypot(to[0] - from[0], to[1] - from[1]) * a.scale) / width / 1.6);
  const scale = Math.max(cover, mix(a.scale, b.scale, u) * (1 - 0.4 * far * Math.sin(Math.PI * u)));
  return {
    x: clamp(width / 2 - middle[0] * scale, width - SCENE.width * scale, 0),
    y: clamp(height / 2 - middle[1] * scale, height - SCENE.height * scale, 0),
    scale,
  };
}
