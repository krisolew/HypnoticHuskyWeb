import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createLiveDog, DOG_RECT } from '../dog/live-dog.js';
import { DOG_GROUND, dogView, mixViews, PAWS_ABOVE_DOCK } from '../scene/camera.js';
import { SCENE } from '../scene/size.js';
import { createSnow } from '../scene/snow.js';

const DOUBLE_CLICK = { mouse: 230, touch: 300 }; // the first one is the app's
const LARGEST_CANVAS = 1700;

gsap.registerPlugin(ScrollTrigger);

// The yard with the live dog. The camera goes from the whole scene to the dog while the page scrolls.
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
  let progress = 0;
  let current = null;

  function place() {
    current = mixViews(hero, close, progress);
    if (moves) {
      // The snowdrift is up before the camera has arrived. It must not hide the paws on the way.
      const covered = Math.min(dock.offsetHeight, progress * view.clientHeight);
      current.y = Math.min(current.y, view.clientHeight - covered - PAWS_ABOVE_DOCK - DOG_GROUND * current.scale);
    }
    // Relative to the position that the style sheet gives the scene.
    world.style.transform = progress === 0 ? '' : `translate(${current.x - hero.x}px, ${current.y - hero.y}px) scale(${current.scale / hero.scale})`;
    heroText.style.opacity = Math.min(1, Math.max(0, 1.6 - progress * 7)); // gone before it reaches the header
    document.querySelector('.header').classList.toggle('is-below', progress > 0.35);
    sizeDog();
  }

  function sizeDog() {
    if (!dog) return;
    // In few sizes, because a new size makes the canvas start again.
    const wanted = DOG_RECT.width * current.scale * Math.min(2, window.devicePixelRatio);
    const width = Math.round(Math.min(LARGEST_CANVAS, 240 * Math.SQRT2 ** Math.ceil(Math.log(Math.max(1, wanted / 240)) / Math.log(Math.SQRT2))));
    dog.resize(width, Math.round((width * DOG_RECT.height) / DOG_RECT.width));
  }

  function measure() {
    hero = { x: world.offsetLeft, y: world.offsetTop, scale: world.offsetWidth / SCENE.width };
    close = dogView({ width: view.clientWidth, height: view.clientHeight, dock: dock.offsetHeight });
    snow?.resize();
    place();
  }

  if (moves) {
    snow = createSnow({ canvas: yard.querySelector('.snow') });
    ScrollTrigger.create({
      trigger: demo, start: 'top bottom', end: 'top top',
      onUpdate: self => {
        progress = self.progress;
        place();
      },
      onRefresh: self => {
        progress = self.progress;
        measure();
      },
    });
    gsap.ticker.add((_time, delta) => {
      if (lively && inView && !document.hidden) snow.draw(Math.min(delta, 100) / 1000, window.scrollY);
    });
  }
  measure();
  window.addEventListener('resize', measure);

  function updateVisible() {
    dog?.setVisible(inView && !document.hidden);
    view.classList.toggle('is-resting', !lively || !inView);
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updateVisible();
  }).observe(view);
  document.addEventListener('visibilitychange', updateVisible);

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
