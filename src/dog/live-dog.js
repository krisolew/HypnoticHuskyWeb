import { builtInDuration, route } from './core/poses.js';
import { dogRect, parseScene } from './core/scene.js';
import { createDogRenderer } from './renderer/dog-renderer.js';
import { createStage } from './renderer/stage.js';
import sceneJson from './scene.json';

export const DEMO_POSES = ['sit', 'stand', 'lie', 'belly-up'];
export const MOVES = ['lick', 'ears', 'pant', 'paw'];

const PLACEMENT = { place: 'snow', point: { x: 620, y: 900 } }; // open snow left of the blanket
const BETWEEN_STEPS = 180; // as in the app
const FADE_MS = 150;
const FRAME_MS = 1000 / 60;

// The pauses are much shorter than in the app, because a visit is short.
const PAUSE = { sit: [3000, 6500], stand: [3500, 6000], lie: [4500, 8000], 'belly-up': [4000, 7000] };
const AFTER_REQUEST = [7000, 10000]; // the visitor should see what they asked for
const CHANGE_POSE = 0.35; // how often a sitting dog changes its pose instead of making a small movement
const NEXT_POSE = { stand: 4, lie: 4, 'belly-up': 2 };
const CLICK_POSE = { stand: 4, lie: 3, 'belly-up': 1 };

const scene = parseScene(sceneJson);

// The dog's window in units of the 2000x1125 scene.
export const DOG_RECT = dogRect(scene, { scale: 1, toScreen: p => p }, PLACEMENT);

// Takes the place of the app's main process: decides what the dog does and sends the stage its messages.
// gentle: poses change by fading, for visitors who prefer reduced motion.
export async function createLiveDog({ canvas, baseUrl, gentle = false, rng = Math.random, onPose = () => {} }) {
  const dog = await createDogRenderer({ baseUrl, poses: DEMO_POSES });
  const stage = createStage({ canvas, dog, fetchFrame: () => Promise.reject(new Error('The website has no clips')), rng });

  // The dog has its own time, which stands still while nothing is drawn.
  let time = 0;
  let last = null;
  let request = null;
  let visible = false;
  let lively = true; // moves by itself. Otherwise it moves only to answer the visitor.

  let pose = 'sit';
  let next = null;
  let queue = [];
  let move = null; // a small movement that waits until the dog sits
  let nod = false; // the dog has to show that it noticed the click
  let stepEnds = 0;
  let readyAt = 0;
  let idleAt = 0;

  const between = ([low, high]) => low + rng() * (high - low);

  function pick(weights, excluded) {
    const entries = Object.entries(weights).filter(([name]) => name !== excluded);
    let rest = rng() * entries.reduce((sum, [, weight]) => sum + weight, 0);
    return (entries.find(([, weight]) => (rest -= weight) < 0) ?? entries.at(-1))[0];
  }

  const target = () => queue.at(-1) ?? next ?? pose;

  // Replaces what was planned. A step that is going on is finished first.
  function goTo(wanted) {
    const from = next ?? pose;
    queue = gentle && from !== wanted ? [wanted] : route(from, wanted);
    move = null;
    nod = false;
    onPose(wanted);
  }

  function startStep() {
    next = queue.shift();
    const durationMs = gentle ? FADE_MS : builtInDuration(pose, next);
    if (gentle) stage.handle({ type: 'crossfade', pose: next, durationMs }, time);
    else stage.handle({ type: 'step', from: pose, to: next, clip: null, leadInMs: 0, durationMs }, time);
    stepEnds = time + durationMs;
  }

  function actByItself() {
    if (pose !== 'sit') goTo('sit');
    else if (rng() < CHANGE_POSE) goTo(pick(NEXT_POSE));
    else move = MOVES[Math.floor(rng() * MOVES.length)];
    idleAt = Infinity; // until this is done
  }

  function tick() {
    if (next) {
      if (time < stepEnds) return;
      pose = next;
      next = null;
      readyAt = time + (queue.length ? BETWEEN_STEPS : 0);
      if (idleAt === Infinity) idleAt = time + between(PAUSE[pose]);
    }
    if (time < readyAt) return;
    if (queue.length) startStep();
    else if (nod) {
      nod = false;
      stage.handle({ type: 'attention' }, time);
    } else if (move) {
      if (!stage.perform(time, move)) return;
      move = null;
      if (idleAt === Infinity) idleAt = time + between(PAUSE.sit);
    } else if (lively && time >= idleAt) actByItself();
  }

  const isDone = () => !next && !queue.length && !move && !nod && stage.isCalm(time);

  function frame(now) {
    request = requestAnimationFrame(frame);
    last ??= now;
    if (now - last < FRAME_MS - 2) return; // 60 pictures a second are enough on faster displays
    time += Math.min(100, now - last);
    last = now;
    tick();
    stage.draw(time);
    if (!lively && isDone()) stop();
  }

  function stop() {
    cancelAnimationFrame(request);
    request = null;
    last = null;
  }

  function wake() {
    if (visible && request === null) request = requestAnimationFrame(frame);
  }

  function answer() {
    idleAt = time + between(AFTER_REQUEST);
    wake();
  }

  stage.handle({ type: 'layout', tint: scene.places.snow.tint, occluders: [], offsets: {}, pictures: {} }, 0);
  idleAt = between(PAUSE.sit);

  return {
    // Whether the dog can be seen. Nothing is drawn while it cannot.
    setVisible(value) {
      visible = value;
      if (!value && request !== null) stop();
      if (value && (lively || !isDone())) wake();
    },

    setLively(value) {
      lively = value;
      idleAt = time + between(PAUSE.sit);
      wake();
    },

    resize(width, height) {
      if (canvas.width === width && canvas.height === height) return;
      stage.resize(width, height);
      stage.draw(time); // resizing clears the canvas
    },

    setPose(wanted) {
      goTo(wanted);
      answer();
    },

    // One of MOVES. The dog sits down for it.
    perform(name) {
      if (target() !== 'sit') goTo('sit');
      nod = false;
      move = name;
      answer();
    },

    click() {
      const now = target();
      if (now !== 'sit') goTo('sit');
      else if (rng() < 0.5) goTo(pick(CLICK_POSE));
      nod = true;
      answer();
    },

    doubleClick() {
      goTo('belly-up');
      nod = true;
      answer();
    },

    // x, y: position within the canvas, 0..1. It can be outside.
    cursor(x, y) {
      if (request !== null && lively) stage.handle({ type: 'cursor', x, y }, time);
    },

    isDogAt: (x, y) => stage.isDogAt(x, y),

    state: () => ({ pose, next, target: target(), move, running: request !== null, time }),
  };
}
