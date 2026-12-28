import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createLiveDog, DOG_RECT } from '../dog/live-dog.js';
import { clamp, DOG_GROUND, dogView, ease, mixViews, PAWS_ABOVE_DOCK, ramp } from '../scene/camera.js';
import { onSoftScroll, softScroll } from '../scene/follow.js';
import { SCENE } from '../scene/size.js';
import { createSnow } from '../scene/snow.js';
import { drawSpiral } from '../scene/spiral.js';

const DOUBLE_CLICK = { mouse: 230, touch: 300 }; // the first one is the app's
const LARGEST_CANVAS = 1700;

gsap.registerPlugin(ScrollTrigger);

const NIGHT = '#14233a';
const DOCK_SINKS = 1.25; // of its height, because its edge lies above it

// The windows of the desktop: they come, two are moved aside, and "Show desktop" sends the last one away.
function deskTimeline(desk) {
  const [player, budget, notes] = ['player', 'budget', 'notes'].map(name => desk.querySelector(`.window--${name}`));
  const keys = desk.querySelectorAll('kbd');
  const come = { autoAlpha: 0, scale: 0.86, y: 40 };
  const there = { autoAlpha: 1, scale: 1, y: 0, duration: 0.07, ease: 'power2.out' };
  return gsap.timeline({ paused: true, defaults: { ease: 'power1.inOut' } })
    .fromTo(desk.querySelector('.desk__shade'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 0.02)
    .fromTo(desk.querySelector('.desk__words'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.08 }, 0.04)
    .fromTo(desk.querySelector('.taskbar'), { autoAlpha: 0, yPercent: 110 }, { autoAlpha: 1, yPercent: 0, duration: 0.09 }, 0.04)
    .fromTo(player, come, there, 0.1)
    .fromTo(budget, come, there, 0.16)
    .fromTo(notes, come, there, 0.22)
    .to(player, { x: '-95vw', rotation: -3, duration: 0.2 }, 0.36)
    .to(budget, { x: '95vw', rotation: 3, duration: 0.2 }, 0.48)
    .to(keys, { y: 5, duration: 0.03, stagger: 0.012 }, 0.7)
    .to(notes, { y: '60vh', scale: 0.1, autoAlpha: 0, duration: 0.09, ease: 'power2.in' }, 0.74)
    .to(keys, { y: 0, duration: 0.03 }, 0.8)
    .to({}, { duration: 0.01 }, 0.99);
}

// The yard with the live dog. The page scrolls the camera from the whole scene to the dog and back again, where the
// scene turns out to be the wallpaper of a desktop.
export function setUpYard({ moves, assets }) {
  const yard = document.querySelector('.yard');
  const view = yard.querySelector('.yard__view');
  const world = yard.querySelector('.world');
  const button = yard.querySelector('.dog');
  const canvas = button.querySelector('canvas');
  const heroText = yard.querySelector('.hero__text');
  const demo = document.querySelector('.demo');
  const dock = demo.querySelector('.dock');
  const poseButtons = [...demo.querySelectorAll('[data-pose]')];
  const moveButtons = [...demo.querySelectorAll('[data-move]')];

  let dog = null;
  let lively = moves;
  let inView = true;
  let snow = null;
  let hero = null; // the views between which the camera moves
  let close = null;
  let current = null;
  let at = {}; // scroll positions, in pixels
  let isCovered = false; // by the spiral at the end
  let placedAt = null;

  const desk = document.querySelector('.desk');
  const wipe = desk.querySelector('.wipe');
  const deskMoves = moves ? deskTimeline(desk) : null;

  function place() {
    if (!moves) {
      current = hero;
      return;
    }
    const y = clamp(softScroll(), 0, at.end);
    if (y === placedAt) return;
    placedAt = y;
    const { height } = at;
    const near = ramp(y, 0, height);
    const back = ramp(y, at.desk - 0.35 * height, at.desk + 0.5 * height);
    current = back > 0 ? mixViews(close, hero, back) : mixViews(hero, close, near);

    // The snowdrift with the buttons comes with the page and sinks again before the desktop appears.
    const sunk = ease(ramp(y, at.desk - 0.35 * height, at.desk - 0.02 * height));
    dock.style.transform = sunk ? `translateY(${sunk * DOCK_SINKS * 100}%)` : '';
    dock.style.opacity = sunk === 1 ? 0 : '';
    // It is up before the camera has arrived. It must not hide the paws on the way.
    const covered = Math.min(at.dock, near * height) * (1 - sunk);
    if (covered > 0) current.y = Math.min(current.y, height - covered - PAWS_ABOVE_DOCK - DOG_GROUND * current.scale);

    // Nothing shows below the scene, which ends behind what is still to be seen of the snowdrift.
    const hidden = Math.min(covered, at.dock * Math.max(0, 1 - sunk * DOCK_SINKS));
    current.y = Math.max(current.y, height - hidden - SCENE.height * current.scale);

    // Relative to the position that the style sheet gives the scene.
    world.style.transform = `translate(${current.x - hero.x}px, ${current.y - hero.y}px) scale(${current.scale / hero.scale})`;
    heroText.style.opacity = Math.min(1, Math.max(0, 1.6 - near * 7)); // gone before it reaches the header
    heroText.style.visibility = near > 0.3 ? 'hidden' : '';
    document.querySelector('.header').classList.toggle('is-below', near > 0.35);
    sizeDog();

    const desktop = ramp(y, at.desk + 0.1 * height, at.end);
    deskMoves.progress(desktop);
    const wound = ramp(desktop, 0.9, 1);
    drawSpiral({ canvas: wipe, progress: wound, fill: NIGHT, middle: {
      x: ((640 * hero.scale + hero.x) / view.clientWidth) * wipe.width, y: ((800 * hero.scale + hero.y) / height) * wipe.height } });
    if (isCovered !== (wound === 1)) {
      isCovered = wound === 1;
      updateVisible();
    }
  }

  function sizeDog() {
    if (!dog) return;
    // In few sizes, because a new size makes the canvas start again.
    const wanted = DOG_RECT.width * current.scale * Math.min(2, window.devicePixelRatio);
    const width = Math.round(Math.min(LARGEST_CANVAS, 240 * Math.SQRT2 ** Math.ceil(Math.log(Math.max(1, wanted / 240)) / Math.log(Math.SQRT2))));
    dog.resize(width, Math.round((width * DOG_RECT.height) / DOG_RECT.width));
  }

  function measure() {
    const { clientWidth: width, clientHeight: height } = view;
    hero = { x: world.offsetLeft, y: world.offsetTop, scale: world.offsetWidth / SCENE.width };
    if (moves) {
      at = { height, dock: dock.offsetHeight, desk: desk.offsetTop + height, end: desk.offsetTop + desk.offsetHeight - 2 * height };
      close = dogView({ width, height, dock: at.dock });
      // The windows of the desktop are placed around the dog.
      desk.style.setProperty('--dog-x', `${640 * hero.scale + hero.x}px`);
      desk.style.setProperty('--words', `${desk.querySelector('.desk__words').offsetHeight + 8}px`);
      desk.style.setProperty('--dog-y', `${790 * hero.scale + hero.y}px`);
      if (wipe.width !== width || wipe.height !== height) Object.assign(wipe, { width, height });
      snow.resize();
    }
    placedAt = null;
    place();
  }

  if (moves) {
    snow = createSnow({ canvas: yard.querySelector('.snow') });
    ScrollTrigger.create({ trigger: yard, start: 'top top', end: 'bottom top', onRefresh: measure });
    onSoftScroll(place);
    gsap.ticker.add((_time, delta) => {
      if (lively && inView && !isCovered && !document.hidden) snow.draw(Math.min(delta, 100) / 1000, softScroll());
    });
  }

  function updateVisible() {
    dog?.setVisible(inView && !isCovered && !document.hidden);
    view.classList.toggle('is-resting', !lively || !inView);
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updateVisible();
  }).observe(view);
  document.addEventListener('visibilitychange', updateVisible);
  measure();
  window.addEventListener('resize', measure);

  // ---- clicking the dog

  const positionOf = event => {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    return [(event.clientX - left) / width, (event.clientY - top) / height];
  };

  let waiting = null; // a click that waits for a possible second one
  let isSecond = false;
  button.addEventListener('pointerdown', () => {
    isSecond = waiting !== null;
    clearTimeout(waiting);
    waiting = null;
  });
  button.addEventListener('click', event => {
    if (!dog) return;
    const byKeyboard = event.detail === 0;
    if (!byKeyboard && !dog.isDogAt(...positionOf(event))) return;
    if (byKeyboard) isSecond = waiting !== null;
    clearTimeout(waiting);
    waiting = null;
    if (isSecond) {
      isSecond = false;
      dog.doubleClick();
      return;
    }
    waiting = setTimeout(() => {
      waiting = null;
      dog.click();
    }, event.pointerType === 'touch' ? DOUBLE_CLICK.touch : DOUBLE_CLICK.mouse);
  });

  let lookedAt = 0;
  window.addEventListener('pointermove', event => {
    if (!dog || event.pointerType === 'touch' || event.timeStamp - lookedAt < 80) return;
    lookedAt = event.timeStamp;
    const position = positionOf(event);
    dog.cursor(...position);
    button.classList.toggle('is-hit', event.target === button && dog.isDogAt(...position));
  }, { passive: true });

  // ---- the buttons

  const showPose = pose => {
    for (const element of poseButtons) element.setAttribute('aria-pressed', String(element.dataset.pose === pose));
  };
  for (const element of poseButtons) element.addEventListener('click', () => dog?.setPose(element.dataset.pose));
  for (const element of moveButtons) element.addEventListener('click', () => dog?.perform(element.dataset.move));

  const ready = createLiveDog({ canvas, baseUrl: assets, gentle: !moves, onPose: showPose }).then(created => {
    dog = created;
    sizeDog();
    dog.setLively(lively);
    updateVisible();
    showPose('sit');
    yard.classList.add('has-live-dog');
    for (const element of [...poseButtons, ...moveButtons]) element.disabled = false;
    return dog;
  }).catch(error => {
    // The static picture stays.
    console.warn(`The live dog is not available: ${error.message}`);
    demo.classList.add('is-broken');
    return null;
  });

  return {
    ready,
    setLively(value) {
      lively = value;
      dog?.setLively(value);
      updateVisible();
    },
  };
}
