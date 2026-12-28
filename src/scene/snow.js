const TURN = Math.PI * 2;

// Light snowfall in two depths. The near flakes move a little against the scrolling, which gives the flat scene depth.
export function createSnow({ canvas, rng = Math.random }) {
  const context = canvas.getContext('2d');
  let flakes = [];
  let width = 0;
  let height = 0;

  function flake() {
    const near = rng() < 0.3;
    return { x: rng(), y: rng(), size: near ? 1.8 + rng() * 1.8 : 0.7 + rng() * 0.9, speed: near ? 34 + rng() * 16 : 16 + rng() * 10, sway: rng() * TURN, near };
  }

  return {
    resize() {
      if (canvas.clientWidth === width && canvas.clientHeight === height) return;
      const ratio = Math.min(2, window.devicePixelRatio);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.scale(ratio, ratio);
      const count = Math.round(Math.min(130, 30 + (width * height) / 16000));
      flakes = Array.from({ length: count }, (_, i) => flakes[i] ?? flake());
    },

    // seconds: since the last picture. shift: how far the page is scrolled, in pixels.
    draw(seconds, shift) {
      context.clearRect(0, 0, width, height);
      context.fillStyle = '#f4f8fc';
      for (const f of flakes) {
        f.y += (f.speed * seconds) / height;
        f.sway += seconds * 0.7;
        if (f.y > 1.02) Object.assign(f, { y: -0.02, x: rng() });
        const span = height * 1.04;
        const y = (((f.y * height - shift * (f.near ? 0.35 : 0.12)) % span) + span) % span;
        context.globalAlpha = f.near ? 0.85 : 0.55;
        context.beginPath();
        context.arc(f.x * width + Math.sin(f.sway) * (f.near ? 12 : 6), y, f.size, 0, TURN);
        context.fill();
      }
    },
  };
}
