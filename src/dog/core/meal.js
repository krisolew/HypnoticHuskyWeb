// The rhythm of eating, drinking and fishing: how far the mouth is open and how low the head is.
// mouth: 0 closed, 1 open, 2 with the tongue hanging out. nod: 0 as drawn, 1 lowest, below 0 raised.
const REST_S = 0.2; // from any position to rest

const ease = x => x * x * (3 - 2 * x);
const towardsZero = (value, step) => Math.sign(value) * Math.max(0, Math.abs(value) - step);

export function createMeal({ rng }) {
  const between = (low, high) => low + rng() * (high - low);
  const count = (low, high) => Math.floor(between(low, high + 1));
  const repeat = (times, steps) => Array.from({ length: times }, steps).flat();

  // Each step: duration in ms, then mouth and nod at its end.
  const PLANS = {
    // Down with an open mouth, a few calm bites, up again and chew.
    eat: () => [
      [350, 1, 1],
      ...repeat(count(2, 3), () => [[140, 0.25, 0.85], [150, 0.95, 1]]),
      [150, 0.1, 0.9],
      [400, 0.05, -0.4],
      ...repeat(count(3, 6), () => [[165, 0.6, -0.3], [190, 0.05, -0.45]]),
      [between(150, 900), 0, -0.4],
    ],
    // A series of quick laps, then swallow and rest.
    drink: () => [
      [300, 0.5, 1],
      ...repeat(count(6, 14), () => [[80, 1, 1], [90, 2, 1], [90, 1, 0.8], [70, 0.5, 0.7]]),
      [200, 0, 0.4],
      [between(700, 1800), 0, 0.2],
    ],
    // The muzzle searches the water: slowly down and half up again, the mouth stays closed.
    fish: () => repeat(count(2, 4), () => [
      [between(250, 500), 0, between(0.75, 1)],
      [between(250, 500), 0, between(0.2, 0.45)],
    ]),
  };

  let steps = [];
  let meal = null; // the pose for which the steps were planned
  let from = [0, 0];
  let at = [0, 0];
  let elapsed = 0;

  return {
    // seconds: since the last call. pose: null while the dog has to come to rest.
    update(seconds, pose) {
      if (!PLANS[pose]) {
        meal = null;
        at = [towardsZero(at[0], (2 * seconds) / REST_S), towardsZero(at[1], seconds / REST_S)];
        return { mouth: at[0], nod: at[1] };
      }
      if (meal !== pose) {
        meal = pose;
        steps = PLANS[pose]();
        from = at;
        elapsed = 0;
      }
      elapsed += seconds * 1000;
      while (elapsed >= steps[0][0]) {
        const [ms, ...reached] = steps.shift();
        elapsed -= ms;
        from = reached;
        if (!steps.length) steps = PLANS[pose]();
      }
      const [ms, ...to] = steps[0];
      at = from.map((value, i) => value + (to[i] - value) * ease(elapsed / ms));
      return { mouth: at[0], nod: at[1] };
    },

    isResting: () => at.every(value => value === 0),
  };
}
