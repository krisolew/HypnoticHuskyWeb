import { setUpDownload } from './sections/download.js';
import { setUpYard } from './sections/yard.js';
import { setUpYear } from './sections/year.js';

const root = document.documentElement;
const moves = root.classList.contains('moves');
const yard = setUpYard({ moves, assets: `${import.meta.env.BASE_URL}assets/` });
const year = moves ? setUpYear() : null;
setUpDownload();
window.hypnoticHusky = { ready: yard.ready }; // for the tests

const pause = document.querySelector('.pause');
let playing = moves;

function showPlaying() {
  const text = playing ? pause.dataset.pause : pause.dataset.play;
  pause.setAttribute('aria-label', text);
  pause.title = text;
  pause.classList.toggle('is-paused', !playing);
  root.classList.toggle('is-paused', !playing);
}

// Over plain text the header needs a ground of its own.
const header = document.querySelector('.header');
const firstText = document.querySelector(moves ? '.download' : '.demo');
const showGround = () => header.classList.toggle('is-solid', firstText.getBoundingClientRect().top < header.offsetHeight);
window.addEventListener('scroll', showGround, { passive: true });
showGround();

pause.hidden = false;
showPlaying();
pause.addEventListener('click', () => {
  playing = !playing;
  showPlaying();
  yard.setLively(playing);
  year?.setLively(playing);
});
