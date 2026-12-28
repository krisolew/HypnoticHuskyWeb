import { gsap } from 'gsap';
import { clamp } from './camera.js';

// A mouse wheel moves the page in jumps, which a camera tied to the page would show as jerks. So the pinned scenes follow
// the page softly, while the page itself scrolls as usual.
const SOFTNESS = 110; // ms in which about two thirds of the way are made
const ARRIVED = 0.3; // pixels

let position = window.scrollY;
const followers = [];

// Where the scenes are, in pixels of the page. Never more than one window height away from the real position: the style
// sheet keeps the sections pinned for that long before and after they move.
export const softScroll = () => position;

function follow(_time, delta) {
  const target = window.scrollY;
  if (position === target) return;
  const left = clamp(target - position, -window.innerHeight, window.innerHeight) * Math.exp(-delta / SOFTNESS);
  position = Math.abs(left) < ARRIVED ? target : target - left;
  for (const show of followers) show();
}

export function onSoftScroll(show) {
  if (!followers.length) gsap.ticker.add(follow);
  followers.push(show);
}
