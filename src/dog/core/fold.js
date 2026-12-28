// Folding the ears back while sitting. Pictures of the ears: 0 upright, 1 halfway, 2 folded.
const DOWN_MS = 300;
const UP_MS = 200;
const LEAN = 2.5; // strength of the turn that closes half of the gap to the next picture

export function createFold({ rng }) {
  const between = (low, high) => low + rng() * (high - low);

  let place = 0; // 0 upright to 2 folded
  let foldAt = 0;
  let foldEnd = 0;

  return {
    // The dog has just sat down, or it is seen again. Its ears are upright.
    sit(now) {
      place = 0;
      foldEnd = 0;
      foldAt = now + between(6000, 20000);
    },

    // Website: fold the ears as soon as the dog may.
    start(now) {
      foldAt = now;
    },

    // may: whether the dog may keep its ears folded. canStart: whether it may begin to fold them.
    // Returns the picture, and how strongly its ears turn towards the next one (above 0) or the previous one.
    update(now, seconds, may, canStart) {
      if (!may) foldEnd = 0;
      else if (canStart && place === 0 && now >= foldAt) {
        foldEnd = now + between(2500, 6000);
        foldAt = foldEnd + between(20000, 45000);
      }
      place = now < foldEnd ? Math.min(2, place + (seconds * 2000) / DOWN_MS) : Math.max(0, place - (seconds * 2000) / UP_MS);
      const picture = Math.round(place);
      return { picture, lean: (place - picture) * LEAN };
    },

    // The ears go up again.
    stop() {
      foldEnd = 0;
    },

    isFolding: () => place > 0,
  };
}
