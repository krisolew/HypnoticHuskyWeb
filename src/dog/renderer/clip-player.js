const AHEAD = 8;
const PATIENCE_MS = 200;

// Decodes the frames of one clip shortly before they are needed and releases them afterwards.
export function createClipPlayer({ fetchFrame }) {
  let urls = [];
  let run = 0; // changes with every clip, so that late answers of an old clip are dropped
  let ready = new Map(); // index -> bitmap
  let requested = new Set();
  let shown = null;
  let shownIndex = -1;
  let lateSince = null;
  let broken = false;

  function request(from) {
    const mine = run;
    for (let i = from; i < Math.min(urls.length, from + AHEAD); i++) {
      if (requested.has(i)) continue;
      requested.add(i);
      fetchFrame(urls[i]).then(
        bitmap => {
          if (mine === run && i > shownIndex) ready.set(i, bitmap);
          else bitmap.close();
        },
        () => {
          if (mine === run) broken = true;
        },
      );
    }
  }

  function release() {
    for (const bitmap of ready.values()) bitmap.close();
    shown?.close();
    ready = new Map();
    requested = new Set();
    shown = null;
    shownIndex = -1;
    lateSince = null;
  }

  return {
    // True when the clip cannot go on and something else should be shown.
    get broken() {
      return broken;
    },

    start(clip, reversed) {
      run++;
      release();
      broken = false;
      urls = reversed ? clip.frames.toReversed() : clip.frames;
      request(0);
    },

    // The picture for a frame, or the latest one while it is still loading. Null before the first.
    frame(index, now) {
      const wanted = Math.min(index, urls.length - 1);
      if (wanted > shownIndex) {
        if (ready.has(wanted)) {
          shown?.close();
          shown = ready.get(wanted);
          shownIndex = wanted;
          lateSince = null;
          for (const [i, bitmap] of ready) {
            if (i > wanted) continue;
            if (i < wanted) bitmap.close();
            ready.delete(i);
          }
        } else {
          lateSince ??= now;
          if (now - lateSince > PATIENCE_MS) broken = true;
        }
        request(wanted);
      }
      return shown;
    },

    stop() {
      run++;
      release();
      urls = [];
    },
  };
}
