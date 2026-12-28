// Licking the muzzle while sitting. Pictures of the tongue: 0 none, 1 its tip, 2 halfway up, 3 over the nose.
const LICK = [[90, 1], [80, 2], [210, 3], [90, 2], [90, 1], [240, 0]]; // duration in ms and picture
const BACK_MS = 50; // for each picture on the way back when a lick is interrupted

export function createLick({ rng }) {
  const between = (low, high) => low + rng() * (high - low);

  let picture = 0;
  let steps = []; // the rest of the licks that are going on
  let stepAt = 0; // the next step starts at this time
  let lickAt = 0;
  let right = false; // the side of the lick that is going on

  function stop(now) {
    if (!steps.length) return;
    steps = [];
    stepAt = now;
  }

  return {
    // The dog has just sat down. fed: it comes from a meal and licks at once.
    sit(now, fed) {
      lickAt = fed ? now : now + between(10000, 30000);
    },

    // Website: lick as soon as the dog may.
    start(now) {
      lickAt = now;
    },

    // may: whether the dog may start to lick or go on with it. Returns the picture.
    update(now, may) {
      if (!may) stop(now);
      else if (!steps.length && picture === 0 && now >= lickAt) {
        const times = 1 + Math.floor(rng() * 3);
        const first = rng() < 0.5;
        // From side to side: every other lick is on the other side than the first one.
        steps = Array.from({ length: times }, (_, i) => LICK.map(([ms, shown]) => [ms, shown, first !== (i % 2 === 1)])).flat();
        stepAt = now;
        lickAt = now + between(20000, 45000);
      }
      if (now < stepAt) return picture;
      if (steps.length) {
        const [ms, shown, side] = steps.shift();
        picture = shown;
        right = side;
        stepAt = now + ms;
      } else if (picture) {
        picture--;
        stepAt = now + BACK_MS;
      }
      return picture;
    },

    stop,

    isLicking: () => steps.length > 0 || picture > 0,
    isRight: () => right,
  };
}
