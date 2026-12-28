# Where this code comes from

`core/`, `renderer/` and `scene.json` are copies from the private repository of the app, commit `c660e95` (version 2.0.0).
`git log -- src/dog` shows the unchanged copy first and the changes for the website after it.

Changes, each marked with "Website" in the code:

- `core/lick.js`, `core/fold.js`, `core/motion.js`: a movement can be started from outside (`start`, `perform`), and
  `isCalm` tells whether the picture may stop. No curve, duration or pause is different.
- `renderer/stage.js`: passes these on, and draws the shadow without `filter: blur` where the browser lacks it.
- `renderer/dog-renderer.js`: loads only the poses it is asked for, as WebP, fails as a whole when one is missing, and
  compiles its programs in the background.

`live-dog.js` is new. It takes the place of the app's main process and sends the stage the same messages.
