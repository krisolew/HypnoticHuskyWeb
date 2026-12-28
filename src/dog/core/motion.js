// Small movements within a pose: blinking, panting, tail, head, ears, paws, nose, eating, drinking, fishing, licking and folding the ears.
// Ported from the approved prototype. The constants are deliberate, do not retune them.
import { createFold } from './fold.js';
import { createLick } from './lick.js';
import { createMeal } from './meal.js';

const BLINK_MS = 230;

// Movements of an ear, a paw or the nose. curve: strength at progress u (0..1) of one repetition.
const FLICK = { ms: 560, curve: u => 1.35 * Math.sin(3 * Math.PI * u) * (1 - u) ** 2 };
const LIFT = { ms: 700, curve: u => Math.sin(Math.PI * u) ** 2 };
const TWITCH = { ms: 260, curve: u => 0.5 * Math.sin(Math.PI * u) ** 2 };
const SNIFF = { ms: 320, curve: u => -0.7 * Math.sin(Math.PI * u) ** 2 };
const FADE_S = 0.2;
// Speed and size of the wagging. The sitting, lying and standing dog wags now and then.
const WAG = { 'play-bow': [13, 1], 'belly-up': [5, 0.6], sniff: [2.5, 0.5], eat: [4, 0.6], drink: [2.5, 0.4], 'paws-up': [4, 0.6], squat: [2, 0.4], fish: [4, 0.6], catch: [4, 0.6], carry: [9, 1] };
const EAR_REST = 2500; // from one flick to the next, unless the owner clicks
const UNSEEN = 1000; // without a picture for so long, the dog was covered
const CLICK_REST = 1000; // shorter than any change of pose, so that each new pose is answered

const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
const ease = x => x * x * (3 - 2 * x);

export function createMotion({ rng }) {
  const between = (low, high) => low + rng() * (high - low);

  const meal = createMeal({ rng });
  const lick = createLick({ rng });
  const fold = createFold({ rng });
  let last = null;
  let lastPose = null;
  let lastNext = null;
  let played = false;
  let fed = false; // the dog stands after a meal or a catch
  let settledPose = null;

  let open = 0; // mouth, 0 closed to 1 open
  let pantAt = 0;
  let pantEnd = 0;

  let blinkAt = 0;
  let wagPhase = 0;
  let wagSize = 0.3;

  const moving = { ears: [null, null], paws: [null, null], nose: [null] }; // { start, ms, curve, times } or null
  let limbs = { ears: 0, paws: 0, nose: 0 }; // how many the drawing has
  let free = false; // no change of pose is going on
  let fade = 1; // below 1 while movements are being ended early
  let earAt = 0;
  let pawAt = 0;
  let noseAt = 0;
  let noticeAt = 0;
  let attendedAt = -Infinity;

  const isResting = () => Object.values(moving).flat().every(movement => !movement);
  const canMove = () => free && settledPose === null && fade === 1;

  function move(now, kind, i, movement, times = 1) {
    const part = Math.min(i, limbs[kind] - 1);
    if (part >= 0 && !moving[kind][part]) moving[kind][part] = { ...movement, start: now, times };
  }

  // side: -1 left, 1 right, 0 both
  function flick(now, side) {
    if (side <= 0) move(now, 'ears', 0, FLICK);
    if (side >= 0) move(now, 'ears', 1, FLICK);
    earAt = Math.max(earAt, now + EAR_REST);
    noticeAt = Math.max(noticeAt, now + EAR_REST);
  }

  function planEars(now, pose) {
    earAt = now + between(4000, 12000) * (pose === 'sleep' ? 3 : 1);
  }

  function planPaws(now, pose) {
    pawAt = now + between(12000, 35000) * (pose === 'sleep' ? 3 : 1);
  }

  function updateLimbs(now, seconds, pose) {
    const mayMove = free && settledPose === null;
    if (!mayMove || fade < 1) fade = Math.max(0, fade - seconds / FADE_S);
    if (fade === 0) {
      for (const parts of Object.values(moving)) parts.fill(null);
      if (mayMove) fade = 1;
    }
    if (canMove() && !fold.isFolding() && now > earAt) {
      planEars(now, pose);
      const both = rng() < 0.25;
      const side = rng() < 0.5 ? -1 : 1;
      flick(now, both ? 0 : side);
    }
    if (canMove() && now > pawAt) {
      planPaws(now, pose);
      const paw = Math.floor(rng() * limbs.paws);
      if (pose === 'sleep') move(now, 'paws', paw, TWITCH, 2 + Math.floor(rng() * 3));
      else move(now, 'paws', paw, LIFT);
    }
    if (limbs.nose && canMove() && now > noseAt) {
      const times = 2 + Math.floor(rng() * 4);
      move(now, 'nose', 0, SNIFF, times);
      noseAt = now + times * SNIFF.ms + between(1000, 3000);
    }
  }

  function strengths(now, kind) {
    return moving[kind].map((movement, i) => {
      if (!movement) return 0;
      const progress = Math.max(0, now - movement.start) / movement.ms; // a frame can be a little older than a message
      if (progress < movement.times) return movement.curve(progress % 1) * fade;
      moving[kind][i] = null;
      return 0;
    });
  }

  function enterSit(now, afterMeal) {
    lick.sit(now, afterMeal);
    fold.sit(now);
    if (played && !afterMeal) {
      pantEnd = now + between(4000, 7000);
      pantAt = pantEnd + between(5000, 11000);
    } else {
      pantAt = now + between(4000, 9000);
      pantEnd = 0;
    }
    played = false;
  }

  function updateMouth(now, seconds, calm) {
    if (calm && now > pantAt && now > pantEnd) {
      pantEnd = now + between(2500, 5000);
      pantAt = pantEnd + between(5000, 11000);
    }
    const openTo = calm && now < pantEnd ? 1 : 0;
    open += clamp(openTo - open, -seconds / 0.17, seconds / 0.24);
    if (open < 1e-3) open = 0;
  }

  return {
    // limbs: how many ears and paws can move in the drawing that is shown, and whether the nose can (0 or 1).
    update(now, { pose, next, limbs: shownLimbs = { ears: 0, paws: 0, nose: 0 } }) {
      if (last === null) {
        last = now;
        blinkAt = now + 1500;
        planEars(now, pose);
        planPaws(now, pose);
      }
      if (now - last > UNSEEN) {
        lastNext = null;
        fed = false;
        lick.stop(now);
        if (pose === 'sit') {
          lick.sit(now, false);
          fold.sit(now);
        }
      }
      const seconds = Math.min(50, now - last) / 1000;
      last = now;

      if (pose !== lastPose) {
        const byItself = lastNext === pose; // and not in the hand
        if (pose === 'sit') enterSit(now, fed && byItself);
        else if (pose === 'play-bow' || pose === 'belly-up') played = true;
        if (lastPose === 'sleep') {
          planEars(now, pose);
          planPaws(now, pose);
        }
        fed = byItself && pose === 'stand' && ['eat', 'drink', 'catch'].includes(lastPose);
        lastPose = pose;
      }
      lastNext = next;
      if (settledPose !== pose) settledPose = null;

      if (now > blinkAt + BLINK_MS) blinkAt = now + (rng() < 0.18 ? 120 : between(2000, 6000));
      limbs = shownLimbs;
      free = !next;
      updateLimbs(now, seconds, pose);
      const calm = pose === 'sit' && !next && !settledPose;
      const tongue = lick.update(now, calm && open === 0 && now > pantEnd);
      updateMouth(now, seconds, calm && !lick.isLicking());
      const ears = strengths(now, 'ears');
      const folded = fold.update(now, seconds, calm, ears.every(strength => strength === 0));

      const shown = next || pose;
      const [wagSpeed, wagGoal] = WAG[shown] ?? [7, 0.25 + (Math.sin(now / 2300) > 0.2 ? 0.6 : 0)];
      wagPhase += seconds * wagSpeed;
      wagSize += (wagGoal - wagSize) * Math.min(1, seconds * 3);

      const blink = (now - blinkAt) / BLINK_MS;
      return {
        ...meal.update(seconds, next || settledPose ? null : pose),
        t: now / 1000,
        wag: Math.sin(wagPhase) * wagSize * 0.17,
        jaw: 1 - ease(open) + ease(open) * 0.3 * (0.5 - 0.5 * Math.cos((now / 1000) * Math.PI * 2 * 2.7)),
        lick: tongue,
        lickRight: lick.isRight(),
        head: 0.045 * Math.sin(now / 1900) * Math.sin(now / 3100 + 1),
        ears: ears.map(strength => strength + folded.lean),
        earFold: folded.picture,
        paws: strengths(now, 'paws'),
        nose: strengths(now, 'nose')[0],
        blink: blink < 0 || blink > 1 ? 0 : Math.min(1, Math.sin(Math.PI * blink) * 1.35),
      };
    },

    // The cursor moved near the dog. side: -1 left, 1 right.
    notice(now, side) {
      if (now < noticeAt || !canMove() || fold.isFolding()) return;
      noticeAt = now + between(2500, 5000);
      flick(now, side);
    },

    // The owner clicked or came back.
    attention(now) {
      if (!canMove()) return;
      if (fold.isFolding()) fold.stop(); // pricking up the ears is the answer
      else if (now >= attendedAt + CLICK_REST) flick(now, 0);
      attendedAt = now;
      if (lastPose === 'sit') {
        lick.stop(now);
        pantEnd = now + between(2500, 5000);
        pantAt = pantEnd + between(5000, 11000);
      }
    },

    // Website: starts a movement of the sitting dog at once. Returns whether that was possible.
    perform(now, name) {
      if (lastPose !== 'sit' || !canMove() || lick.isLicking() || fold.isFolding()) return false;
      if (name === 'paw') {
        if (moving.paws[0]) return false;
        move(now, 'paws', 0, LIFT, 2);
      } else if (name === 'ears') {
        fold.start(now);
      } else if (name === 'pant') {
        pantEnd = now + between(2500, 5000);
        pantAt = pantEnd + between(5000, 11000);
      } else if (name === 'lick') {
        pantEnd = now; // the mouth has to be closed first
        pantAt = now + between(5000, 11000);
        lick.start(now);
      }
      return true;
    },

    // Website: whether nothing but breathing, the tail and the head moves, so that the picture may stop here.
    isCalm(now) {
      return open === 0 && now > pantEnd && !lick.isLicking() && !fold.isFolding() && isResting() && (now < blinkAt || now > blinkAt + BLINK_MS);
    },

    // Close the mouth and rest ears and paws, so that a clip can start exactly from the still pose.
    // Lasts until release() or until the pose changes.
    settle() {
      settledPose = lastPose;
    },

    // Move freely again after the clip.
    release() {
      settledPose = null;
    },

    isSettled() {
      return settledPose !== null && open === 0 && !lick.isLicking() && !fold.isFolding() && isResting() && meal.isResting();
    },
  };
}
