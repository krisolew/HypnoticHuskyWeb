import { createMotion } from '../core/motion.js';
import { builtInDuration, POSES, STAGE, SWAP, WINDOW_HEIGHT } from '../core/poses.js';
import { createClipPlayer } from './clip-player.js';
import { DRAWINGS } from './dog-renderer.js';

const BLEND_MS = 150;
const LANDING_MS = 420;
const TINT_MS = 250;
const DOG_PART = STAGE.height / WINDOW_HEIGHT; // the dog is drawn in the upper part of the window
const NEAR = 0.5; // how far from its window the dog notices the cursor, in windows
const SOLID = 40; // opacity (0..255) from which a pixel counts as the dog

// Website: Safari before version 18 does not know canvas filters. There the soft shadow is the shadow that the canvas
// itself draws for a shape outside of the picture.
const KNOWS_FILTER = 'filter' in CanvasRenderingContext2D.prototype;

const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
const ease = x => x * x * (3 - 2 * x);
const mix = (a, b, u) => a + (b - a) * u;

// Draws the dog as the main process tells it: poses, steps, clips, shadow and the things in front of it.
export function createStage({ canvas, dog, fetchFrame, rng = Math.random, onBrokenClip = () => {}, hasFilter = KNOWS_FILTER }) {
  const context = canvas.getContext('2d');
  const before = document.createElement('canvas'); // the picture from which a crossfade starts
  const motion = createMotion({ rng });
  const player = createClipPlayer({ fetchFrame });

  let pose = 'sit';
  let action = null; // { kind: 'step' | 'loop', to, clip, reversed, start, leadInMs, durationMs, entered }
  let blendStart = null;
  let blendMs = BLEND_MS;
  let landStart = null;
  let tint = { from: [1, 1, 1], to: [1, 1, 1], start: 0 }; // the light on the dog
  let occluders = [];
  let offsets = {};
  let pictures = {}; // by pose: { name, offset, inFrontOf }, used instead of the usual picture

  const offsetOf = name => offsets[name] ?? { x: 0, y: 0 };
  const drawingOf = name => pictures[name]?.name ?? name;

  function blend(now, ms = BLEND_MS) {
    before.width = canvas.width;
    before.height = canvas.height;
    if (canvas.width) before.getContext('2d').drawImage(canvas, 0, 0);
    blendStart = now;
    blendMs = ms;
  }

  const tintAt = now => tint.from.map((value, i) => mix(value, tint.to[i], ease(clamp((now - tint.start) / TINT_MS, 0, 1))));
  const isTintedLike = rgb => rgb.every((value, i) => value === tint.to[i]);

  function finish() {
    if (action?.kind === 'step') pose = action.to;
    if (action?.clip) {
      player.stop();
      motion.release();
    }
    action = null;
  }

  function begin(now, message, kind) {
    finish();
    action = { kind, to: message.to ?? null, clip: message.clip, reversed: message.reversed === true, start: now, leadInMs: message.leadInMs, durationMs: message.durationMs, entered: false };
    if (kind === 'step') pose = message.from;
    if (action.clip) {
      player.start(action.clip, action.reversed);
      motion.settle();
    }
  }

  // The ear on the side of a cursor near the dog moves. x, y: position in the window, 0..1.
  function noticeCursor(now, x, y) {
    const { ax, s, ears } = DRAWINGS[drawingOf(pose)];
    if (!ears || Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5)) > 0.5 + NEAR) return;
    const head = ears.reduce((sum, [, , tipX]) => sum + tipX, 0) / ears.length;
    motion.notice(now, x < (STAGE.originX + (head - ax) * s) / STAGE.width ? -1 : 1);
  }

  function giveUpClip(now) {
    onBrokenClip(action.clip.id);
    player.stop();
    motion.release();
    if (action.kind === 'loop') {
      action = null;
      return;
    }
    const left = action.start + action.leadInMs + action.durationMs - now;
    action = { ...action, clip: null, start: now, leadInMs: 0, durationMs: clamp(left, 1, builtInDuration(pose, action.to)) };
  }

  // Draws the dog into its own canvas and returns the shadow and offset that belong to it.
  function drawDog(now) {
    const next = action?.kind === 'step' && now >= action.start + action.leadInMs ? action.to : null;
    const { ears = [], paws = [], nose } = DRAWINGS[drawingOf(pose)];
    const small = motion.update(now, { pose, next, limbs: { ears: ears.length, paws: paws.length, nose: nose ? 1 : 0 } });
    const elapsed = action ? now - action.start - action.leadInMs : 0;

    if (action?.clip && elapsed >= 0) {
      const picture = player.frame(Math.floor((elapsed / 1000) * action.clip.fps), now);
      if (player.broken) giveUpClip(now);
      else if (picture) {
        if (!action.entered) {
          blend(now);
          action.entered = true;
        }
        dog.drawClip(picture, 1);
        return { from: pose, to: action.to ?? pose, u: clamp(elapsed / action.durationMs, 0, 1), isClip: true };
      }
    }
    if (action?.kind === 'step' && !action.clip && elapsed >= 0) {
      const u = clamp((now - action.start - action.leadInMs) / action.durationMs, 0, 1);
      dog.drawPoses(drawingOf(pose), drawingOf(action.to), u, small);
      return { from: pose, to: action.to, u };
    }
    if (landStart !== null) {
      // The settling part of a pose change, played on the current pose.
      const u = (now - landStart) / LANDING_MS;
      if (u < 1) {
        dog.drawPoses(drawingOf(pose), drawingOf(pose), 0.47 + 0.53 * u, small);
        return { from: pose, to: pose, u: 0 };
      }
      landStart = null;
    }
    dog.drawPoses(drawingOf(pose), null, 0, small);
    return { from: pose, to: pose, u: 0 };
  }

  // Bounds of a pose within the stage, 0..1, and the outline of its shadow if it has one.
  function boundsOf(name) {
    const { ax, gy, s, box, shadow } = POSES[name];
    const x = v => (STAGE.originX + (v - ax) * s) / STAGE.width;
    const y = v => (STAGE.originY + (v - gy) * s) / WINDOW_HEIGHT;
    return {
      left: x(box[0] + 8), right: x(box[2] - 8), bottom: y(box[3]), size: (Math.max(8, (box[3] - box[1]) * 0.07) * s) / WINDOW_HEIGHT,
      outline: shadow?.map(([px, py]) => ({ x: x(px), y: y(py) })),
    };
  }

  // Blurring is slow, so the shadow of a resting pose is painted once and kept.
  const restingShadow = document.createElement('canvas');
  let restingPose = null;

  function drawShadow(state) {
    if (state.from !== state.to) {
      paintShadow(context, state);
      return;
    }
    if (restingPose !== state.from) {
      restingPose = state.from;
      restingShadow.width = canvas.width;
      restingShadow.height = canvas.height;
      paintShadow(restingShadow.getContext('2d'), state);
    }
    context.drawImage(restingShadow, 0, 0);
  }

  function paintShadow(target, { from, to, u }) {
    const offset = currentOffset({ from, to, u });
    const [a, b] = [boundsOf(from), boundsOf(to)];
    target.save();
    target.fillStyle = 'rgb(28 40 66 / 43%)';
    if (!a.outline && !b.outline) {
      fillEllipse(target, a, b, ease(u), offset);
    } else {
      // An outline and an ellipse cannot be mixed, so one fades out while the other fades in.
      for (const [bounds, strength] of from === to ? [[a, 1]] : [[a, 1 - ease(u)], [b, ease(u)]]) {
        target.globalAlpha = strength;
        if (bounds.outline) fillOutline(target, bounds, offset);
        else fillEllipse(target, bounds, bounds, 0, offset);
      }
    }
    target.restore();
  }

  // Website: lets the next fill be soft, by radius in pixels, with or without canvas filters.
  function soften(target, radius) {
    if (hasFilter) {
      target.filter = `blur(${radius}px)`;
      return;
    }
    const away = canvas.width * 2;
    target.setTransform(1, 0, 0, 1, -away, 0);
    target.shadowColor = target.fillStyle;
    target.shadowBlur = radius * 2;
    target.shadowOffsetX = away;
    target.fillStyle = '#000';
  }

  function fillOutline(target, { outline, size }, offset) {
    target.save();
    soften(target, (size * canvas.height) / 3);
    trace(target, outline.map(p => ({ x: p.x + offset.x, y: p.y + offset.y })));
    target.fill();
    target.restore();
  }

  // The ellipse between those of two poses.
  function fillEllipse(target, a, b, share, offset) {
    const part = key => mix(a[key], b[key], share);
    const { width, height } = canvas;
    const size = part('size') * height;
    const top = part('bottom') * height - 1.5 * size;
    target.save();
    soften(target, size * 0.5);
    target.beginPath();
    target.ellipse(((part('left') + part('right')) / 2 + offset.x) * width, top + 1.05 * size + offset.y * height,
      ((part('right') - part('left')) / 2) * width, 1.05 * size, 0, 0, Math.PI * 2);
    target.fill();
    target.restore();
  }

  // The things in front of the dog, with slightly soft edges. Painted again only after a change.
  const front = document.createElement('canvas'); // everything
  const pictureFront = document.createElement('canvas'); // without the things behind the picture shown
  let frontPicture = null; // the picture for which pictureFront was painted

  const occludersOf = picture => (picture ? occluders.filter((_, i) => !picture.inFrontOf.includes(i)) : occluders);

  function paintFront() {
    paintOccluders(front, occluders);
    frontPicture = null;
    restingPose = null;
  }

  function frontOf(picture) {
    if (!picture) return front;
    if (frontPicture !== picture) {
      frontPicture = picture;
      paintOccluders(pictureFront, occludersOf(picture));
    }
    return pictureFront;
  }

  function paintOccluders(layer, polygons) {
    layer.width = canvas.width;
    layer.height = canvas.height;
    const target = layer.getContext('2d');
    target.filter = 'blur(0.7px)';
    for (const polygon of polygons) {
      trace(target, polygon);
      target.fill();
    }
  }

  function trace(target, polygon) {
    target.beginPath();
    for (const p of polygon) target.lineTo(p.x * canvas.width, p.y * canvas.height);
    target.closePath();
  }

  // own: pictures by pose whose offsets replace the usual ones.
  function currentOffset({ from, to, u }, own = {}) {
    const [a, b] = [own[from]?.offset ?? offsetOf(from), own[to]?.offset ?? offsetOf(to)];
    return { x: mix(a.x, b.x, ease(u)), y: mix(a.y, b.y, ease(u)) };
  }

  function eraseWith(mask) {
    if (!occluders.length || !mask.width) return;
    context.globalCompositeOperation = 'destination-out';
    context.drawImage(mask, 0, 0);
    context.globalCompositeOperation = 'source-over';
  }

  let drawnOffset = { x: 0, y: 0 };
  let drawnPicture = null; // the replacing picture that is on the canvas, or null

  return {
    resize(width, height) {
      if (canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
      dog.resize(Math.max(STAGE.width, width));
      paintFront();
    },

    handle(message, now) {
      switch (message.type) {
        case 'layout':
          // A dog that lands in the light it already gets ends the change smoothly.
          if (!isTintedLike(message.tint)) tint = { from: message.tint, to: message.tint, start: now };
          occluders = message.occluders;
          offsets = message.offsets;
          pictures = message.pictures ?? {};
          paintFront();
          break;
        case 'tint':
          if (!isTintedLike(message.tint)) tint = { from: tintAt(now), to: message.tint, start: now };
          break;
        case 'still':
          finish();
          pose = message.pose;
          blendStart = null;
          landStart = null;
          break;
        case 'step':
          begin(now, message, 'step');
          break;
        case 'loop':
          begin(now, message, 'loop');
          break;
        case 'crossfade':
          blend(now, message.durationMs);
          finish();
          pose = message.pose;
          break;
        case 'land':
          landStart = now;
          break;
        case 'cursor':
          noticeCursor(now, message.x, message.y);
          break;
        case 'attention':
          motion.attention(now);
          break;
      }
    },

    draw(now) {
      if (action && now >= action.start + action.leadInMs + action.durationMs) {
        if (action.clip) blend(now);
        finish();
      }
      dog.setTint(tintAt(now));
      const state = drawDog(now);
      drawnOffset = currentOffset(state, state.isClip ? {} : pictures);
      drawnPicture = state.isClip ? null : pictures[state.u < SWAP ? state.from : state.to] ?? null;
      const { width, height } = canvas;
      context.globalCompositeOperation = 'source-over';
      context.clearRect(0, 0, width, height);
      drawShadow(state);
      if (drawnPicture) eraseWith(front); // the shadow stays behind the things that the dog itself is in front of
      context.imageSmoothingQuality = 'high';
      context.drawImage(dog.canvas, drawnOffset.x * width, drawnOffset.y * height, width, height * DOG_PART);

      if (blendStart !== null) {
        const u = (now - blendStart) / blendMs;
        if (u < 1 && before.width) {
          context.globalAlpha = 1 - u;
          context.drawImage(before, 0, 0, width, height);
          context.globalAlpha = 1;
        } else {
          blendStart = null;
        }
      }

      // Things in front of the dog erase it, so the real desktop shows through.
      eraseWith(frontOf(drawnPicture));
    },

    // Website: starts a movement of the sitting dog. False while it is not possible.
    perform: (now, name) => action === null && blendStart === null && motion.perform(now, name),

    // Website: whether the picture may stop here for a while.
    isCalm: now => action === null && blendStart === null && motion.isCalm(now),

    // Whether the dog itself is at a window position given as 0..1.
    isDogAt(u, v) {
      for (const polygon of occludersOf(drawnPicture)) {
        trace(context, polygon);
        if (context.isPointInPath(u * canvas.width, v * canvas.height)) return false;
      }
      const [x, y] = [u - drawnOffset.x, (v - drawnOffset.y) / DOG_PART];
      return x >= 0 && x < 1 && y > 0 && y < 1 && dog.alphaAt(x, y) >= SOLID;
    },
  };
}
