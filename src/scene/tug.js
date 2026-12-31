import { gsap } from 'gsap';
import { clamp, ease } from './camera.js';
import { TUG } from './stills.js';

// The husky and its friend pull on the rope as in the app: only their legs bend. The paws stay on the ground, and the bodies,
// the heads and the rope move sideways as a whole. The numbers are those of the app, in units of the scene.
const PULL = 8; // how far they move to each side
const GROUND = 1065 - TUG.y;
const MIDDLE = 885 - TUG.x; // between the two dogs, where only the rope is
const LEGS = { friend: 118.9, husky: 106.1 }; // how high the bending part reaches
const RAMP_MS = 700;
const ROW = 2; // pixels of the picture that move together

// Who is pulling at this moment, from -1 (the friend on the left) to 1 (the husky on the right). The same as in the app.
function pullAt(ms) {
  const t = ms / 1000;
  return clamp(ms / RAMP_MS, 0, 1) * (0.55 * Math.sin(1.7 * t) + 0.3 * Math.sin(3.1 * t + 1) + 0.15 * Math.sin(8.3 * t));
}

// Puts a canvas with the moving dogs in the place of their picture. Without it the picture stays, and does not move.
export function createTug(img) {
  let picture = null;
  let context = null;
  let visible = false;
  let lively = true;
  let running = false;
  let ms = 0; // for how long they have been pulling

  function draw() {
    const { width, height } = context.canvas;
    const unit = width / TUG.width; // pixels for each unit of the scene
    const pull = pullAt(ms) * PULL * unit;
    const ground = GROUND * unit;
    const middle = Math.round(MIDDLE * unit);
    const bend = Math.floor(ground - Math.max(...Object.values(LEGS)) * unit);
    context.clearRect(0, 0, width, height);
    context.drawImage(picture, 0, 0, width, bend, pull, 0, width, bend);
    for (let y = bend; y < height; y += ROW) {
      const rows = Math.min(ROW, height - y);
      for (const [left, right, legs] of [[0, middle, LEGS.friend], [middle, width, LEGS.husky]]) {
        const x = left + pull * ease(clamp((ground - y) / (legs * unit), 0, 1));
        context.drawImage(picture, left, y, right - left, rows, x, y, right - left, rows);
      }
    }
  }

  function step(_time, delta) {
    ms += delta;
    draw();
  }

  function update() {
    const runs = Boolean(picture) && visible && lively;
    if (runs === running) return;
    running = runs;
    if (runs) gsap.ticker.add(step);
    else gsap.ticker.remove(step);
  }

  async function start() {
    const bitmap = await createImageBitmap(img); // decoded here, so that the first drawing does not stop the page
    const canvas = document.createElement('canvas');
    Object.assign(canvas, { className: 'tug', width: bitmap.width, height: bitmap.height });
    canvas.style.cssText = img.style.cssText;
    context = canvas.getContext('2d');
    if (!context) return;
    picture = bitmap;
    draw();
    img.replaceWith(canvas);
    update();
  }

  const tryStart = () => start().catch(error => console.warn('The dogs with the rope do not move:', error));
  if (img.complete && img.naturalWidth) tryStart();
  else img.addEventListener('load', tryStart, { once: true });

  return {
    setVisible(value) {
      visible = value;
      update();
    },
    setLively(value) {
      lively = value;
      update();
    },
  };
}
