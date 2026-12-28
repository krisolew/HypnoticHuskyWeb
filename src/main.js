import { copy } from './copy/en.js';
import { setUpYard } from './sections/yard.js';

const moves = document.documentElement.classList.contains('moves');
const yard = setUpYard({ moves, assets: `${import.meta.env.BASE_URL}assets/` });
window.hypnoticHusky = { ready: yard.ready }; // for the tests

const pause = document.querySelector('.pause');
let playing = moves;

function showPlaying() {
  const text = playing ? copy.header.pause : copy.header.play;
  pause.setAttribute('aria-label', text);
  pause.title = text;
  pause.classList.toggle('is-paused', !playing);
}

pause.hidden = false;
showPlaying();
pause.addEventListener('click', () => {
  playing = !playing;
  showPlaying();
  yard.setLively(playing);
});
