import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { clamp, ease, ramp, travel, viewOf } from '../scene/camera.js';
import { onSoftScroll, softScroll } from '../scene/follow.js';
import { SCENE } from '../scene/size.js';
import { drawSpiral } from '../scene/spiral.js';
import { createTug } from '../scene/tug.js';

const NIGHT = '#14233a';

// The stops of the day. middle and size: the part of the scene to show, in its units.
const STOPS = [
  { name: 'bed', middle: [1262, 625], size: [470, 330] },
  { name: 'bowl', middle: [1325, 765], size: [500, 370] },
  { name: 'pond', middle: [490, 735], size: [500, 370] },
  { name: 'hill', middle: [1840, 490], size: [400, 300] },
  { name: 'friend', middle: [860, 910], size: [720, 400], tall: [690, 400] }, // two dogs need the width
];
const SEASONS = ['winter', 'spring', 'summer', 'autumn'];

// Parts of the way through this section, 0..1.
const UNWIND = [0, 0.044];
const STOP = 0.115; // for each stop
const TRAVEL = 0.049; // the part of it that the camera takes to the next one
const LAST = STOPS.length - 1;
const BACK = [STOPS.length * STOP, STOPS.length * STOP + 0.07]; // to the whole scene
const WIPES = [[0.69, 0.76], [0.795, 0.865], [0.895, 0.965]];

// The pinned scene in which the camera visits the places of a day, and which then goes through the seasons.
export function setUpYear() {
  const year = document.querySelector('.year');
  const view = year.querySelector('.year__view');
  const layers = [...year.querySelectorAll('.year__world')]; // behind and in front of the spiral
  const [world] = layers;
  const wipe = year.querySelector('.wipe');
  const dayCard = year.querySelector('.day');
  const seasonCard = year.querySelector('.seasons');
  const stops = [...dayCard.querySelectorAll('.stop')];
  const names = [...seasonCard.querySelectorAll('.season')];
  const dogs = Object.fromEntries([...year.querySelectorAll('.still')].map(dog => [dog.dataset.still, dog]));
  const pictures = SEASONS.map(season => world.querySelector(`[data-season="${season}"]`));
  const tug = createTug(dogs.friend.querySelector('.tug'));
  const winding = dayCard.querySelector('.winding path');

  let size = null;
  let views = [];
  let whole = null;
  let cardRise = 0; // pixels that the card goes up for the last stop
  let start = 0; // scroll positions, in pixels
  let end = 0;
  let placedAt = null;
  const decoded = []; // the pictures of the seasons, ready to be drawn

  const show = (element, opacity) => {
    element.style.opacity = opacity;
    element.style.visibility = opacity > 0 ? 'visible' : 'hidden';
  };

  function measure() {
    size = { width: view.clientWidth, height: view.clientHeight };
    const isTall = size.width < size.height * 0.8;
    // Beside the card with the words on wide windows, above it on tall ones.
    const part = isTall ? 0.72 : 1;
    const free = isTall ? { share: [1, 0.5], at: [0.5, 0.36] } : { share: [0.6, 0.85], at: [0.66, 0.5] };
    views = STOPS.map(stop => viewOf({ ...size, middle: stop.middle, size: (isTall && stop.tall) || stop.size.map(length => length * part), ...free }));
    whole = viewOf({ ...size, middle: [isTall ? 985 : 940, 620], size: [SCENE.width, SCENE.height] });
    // The two dogs are at the lower end of the scene, which cannot go up any further, so on tall windows the card does.
    cardRise = isTall ? dayCard.offsetTop - seasonCard.offsetTop : 0;
    start = year.offsetTop + size.height;
    end = year.offsetTop + year.offsetHeight - size.height;
    placedAt = null;
    if (wipe.width !== size.width || wipe.height !== size.height) Object.assign(wipe, size);
  }

  function cameraAt(t) {
    for (let i = 0; i < LAST; i++) {
      const border = (i + 1) * STOP;
      if (t < border + TRAVEL / 2) return t < border - TRAVEL / 2 ? views[i] : travel(views[i], views[i + 1], ramp(t, border - TRAVEL / 2, border + TRAVEL / 2), size);
    }
    return travel(views[LAST], whole, ramp(t, ...BACK), size);
  }

  function place() {
    const y = clamp(softScroll(), start - 1, end);
    if (y === placedAt) return;
    placedAt = y;
    const t = ramp(y, start, end);
    // It lies over the yard as soon as the spiral there has covered everything.
    view.style.opacity = y >= start ? 1 : 0;
    view.style.pointerEvents = y >= start ? 'auto' : 'none'; // the dog below can be clicked until then

    const camera = cameraAt(t);
    for (const layer of layers) layer.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.scale})`;

    // Only one dog at a time. They change while the camera is on its way.
    const stopAt = Math.min(LAST, Math.floor(t / STOP));
    const inDay = t < BACK[0];
    STOPS.forEach(({ name }, i) => {
      const [from, to] = [i * STOP, (i + 1) * STOP];
      const opacity = Math.min(i === 0 ? 1 : ramp(t, from, from + 0.012), 1 - ramp(t, to - 0.012, to));
      show(dogs[name], opacity);
      if (name === 'friend') tug.setVisible(opacity > 0);
      show(stops[i], Math.min(i === 0 ? 1 : ramp(t, from, from + 0.015), i === LAST ? 1 : 1 - ramp(t, to - 0.015, to)));
    });
    show(dogs.blanket, ramp(t, BACK[0] + 0.01, BACK[0] + 0.03));
    stops.forEach((stop, i) => stop.toggleAttribute('data-now', inDay && i === stopAt));
    dayCard.style.transform = cardRise ? `translateY(${-cardRise * ease(ramp(t, LAST * STOP - TRAVEL / 2, LAST * STOP + TRAVEL / 2))}px)` : '';
    winding.style.strokeDashoffset = 1 - ramp(t, 0, BACK[0]);
    show(dayCard, Math.min(ramp(t, 0.03, 0.05), 1 - ramp(t, BACK[0], BACK[0] + 0.03)));
    show(seasonCard, ramp(t, BACK[0] + 0.05, BACK[1]));

    // The seasons: each one comes out of a spiral over the one before.
    const progress = WIPES.map(([from, to]) => ramp(t, from, to));
    const season = progress.filter(p => p === 1).length;
    // The next one already lies behind it, so that it is painted when the spiral has finished.
    const isWiping = progress.some(p => p > 0 && p < 1);
    pictures.forEach((picture, i) => {
      const isNext = isWiping && i === season + 1;
      picture.style.visibility = i === season || isNext ? 'visible' : 'hidden';
      picture.style.zIndex = isNext ? -1 : '';
    });
    const shown = progress.filter(p => p > 0.4).length;
    names.forEach((name, i) => name.classList.toggle('is-now', i === shown));

    if (t < UNWIND[1]) {
      drawSpiral({ canvas: wipe, progress: 1 - ramp(t, ...UNWIND), middle: { x: camera.x + 1262 * camera.scale, y: camera.y + 640 * camera.scale }, fill: NIGHT });
    } else {
      const current = progress.findIndex(p => p > 0 && p < 1);
      drawSpiral({
        canvas: wipe, progress: current >= 0 && decoded[current + 1] ? ease(progress[current]) : 0,
        middle: { x: camera.x + 985 * camera.scale, y: camera.y + 900 * camera.scale },
        fill: context => context.drawImage(decoded[current + 1], camera.x, camera.y, SCENE.width * camera.scale, SCENE.height * camera.scale),
      });
    }
  }

  // Drawing a picture for the first time decodes it and stops the page for a moment, so that is done before, elsewhere.
  async function decode(picture, i) {
    const img = picture.querySelector('img');
    if (!img.complete || !img.naturalWidth) await new Promise(done => img.addEventListener('load', done, { once: true }));
    try {
      decoded[i] = await createImageBitmap(await (await fetch(img.currentSrc)).blob());
    } catch {
      decoded[i] = img;
    }
    placedAt = null;
    place();
  }

  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    year.classList.add('is-near');
    near.disconnect();
    pictures.forEach((picture, i) => { if (i > 0) decode(picture, i); });
  }, { rootMargin: '50% 0px' });
  near.observe(year);

  measure();
  ScrollTrigger.create({
    trigger: year, start: 'top bottom', end: 'bottom top',
    onRefresh: () => {
      measure();
      place();
    },
  });
  place();
  onSoftScroll(place);
  window.addEventListener('resize', () => {
    measure();
    place();
  });
  return { setLively: tug.setLively };
}
