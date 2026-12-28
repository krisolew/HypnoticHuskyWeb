const TURN = Math.PI * 2;
const STEP = TURN / 40;

// Winds a spiral over the canvas, from its middle outwards. progress: 0 nothing to 1 everything is covered.
// fill: a colour, or a function that paints the picture that the spiral uncovers.
export function drawSpiral({ canvas, progress, middle, fill, edge = '#9dd2aa', turns = 4 }) {
  const context = canvas.getContext('2d');
  const { width, height } = canvas;
  context.globalCompositeOperation = 'source-over';
  context.clearRect(0, 0, width, height);
  if (progress <= 0) return;
  if (progress < 1) {
    const reach = Math.hypot(Math.max(middle.x, width - middle.x), Math.max(middle.y, height - middle.y));
    const pitch = reach / turns;
    // First a thin arm winds outwards, then it grows until its turns touch.
    const end = TURN * (turns + 1) * Math.min(1, progress / 0.65);
    const thickness = pitch * (0.22 + 0.82 * progress ** 1.6);
    context.beginPath();
    context.moveTo(middle.x, middle.y);
    for (let angle = STEP; angle < end + STEP; angle += STEP) {
      const at = Math.min(angle, end);
      const radius = (pitch * at) / TURN;
      context.lineTo(middle.x + Math.cos(at) * radius, middle.y + Math.sin(at) * radius);
    }
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = thickness;
    context.strokeStyle = typeof fill === 'string' ? fill : '#000';
    context.stroke();
    if (typeof fill !== 'string') {
      context.globalCompositeOperation = 'source-in';
      fill(context);
    }
    // A thin line behind everything, so that the edge looks drawn.
    context.globalCompositeOperation = 'destination-over';
    context.lineWidth = thickness + 2.5 * (width / canvas.clientWidth);
    context.strokeStyle = edge;
    context.stroke();
    context.globalCompositeOperation = 'source-over';
  } else if (typeof fill === 'string') {
    context.fillStyle = fill;
    context.fillRect(0, 0, width, height);
  } else fill(context);
}
