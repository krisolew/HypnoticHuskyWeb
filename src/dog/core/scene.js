import { PICTURES, POSES, SIT_HEIGHT, STAGE, WINDOW_HEIGHT } from './poses.js';

// All scene positions are in reference pixels of a 2000x1125 picture.
const SIZE = { width: 2000, height: 1125 };

const point = ([x, y]) => ({ x, y });

function fail(key, reason) {
  throw new Error(`scene.json: ${key} ${reason}`);
}

function readPolygon(value, key) {
  if (!Array.isArray(value) || !value.length || !value.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))) {
    fail(key, 'must be a list of [x, y] points');
  }
  return value.map(point);
}

function readWeights(value, key) {
  const entries = Object.entries(value ?? {});
  if (!entries.length) fail(key, 'must name at least one pose');
  for (const [pose, weight] of entries) {
    if (!POSES[pose]) fail(key, `has the unknown pose "${pose}"`);
    if (!(weight > 0)) fail(key, `needs a weight above 0 for "${pose}"`);
  }
  return value;
}

function readPictures(value, key, occluders) {
  return Object.fromEntries(Object.entries(value ?? {}).map(([pose, { name, offset, inFrontOf = [] }]) => {
    if (!POSES[pose]) fail(key, `has the unknown pose "${pose}"`);
    if (!PICTURES[name]) fail(`${key}.${pose}`, `has the unknown picture "${name}"`);
    if (!inFrontOf.every(i => occluders[i])) fail(`${key}.${pose}.inFrontOf`, 'must list positions in occluders');
    return [pose, { name, offset: point(offset ?? [0, 0]), inFrontOf }];
  }));
}

// offset: from the ground point of the squatting dog to the base of the poop. width: of its picture.
// beside: from the same point to where the dog stands afterwards.
function readPoop(value, key) {
  if (!value) return null;
  const [offset, beside] = ['offset', 'beside'].map(name => readPolygon([value[name]], `${key}.${name}`)[0]);
  if (!(value.width > 0)) fail(`${key}.width`, 'must be above 0');
  return { offset, width: value.width, beside };
}

// offset: from the usual point of the place to the base of the lying fish. width: of its picture.
// shore: from the same point to where the dog puts it down.
function readFish(value, key) {
  if (!value) return null;
  const [offset, shore] = ['offset', 'shore'].map(name => readPolygon([value[name]], `${key}.${name}`)[0]);
  if (!(value.width > 0)) fail(`${key}.width`, 'must be above 0');
  return { offset, width: value.width, shore };
}

export function parseScene(json) {
  if (!json?.places?.snow) fail('places.snow', 'is missing');
  const clickPoses = readWeights(json.clickPoses, 'clickPoses');
  const places = {};
  for (const [id, place] of Object.entries(json.places)) {
    if (id !== 'snow' && !place.area) fail(`${id}.area`, 'is missing');
    if (place.dropPose && !POSES[place.dropPose]) fail(`${id}.dropPose`, `has the unknown pose "${place.dropPose}"`);
    const occluders = (place.occluders ?? []).map((polygon, i) => readPolygon(polygon, `${id}.occluders[${i}]`));
    places[id] = {
      area: place.area ? readPolygon(place.area, `${id}.area`) : null,
      ground: readPolygon(place.ground, `${id}.ground`),
      default: readPolygon([place.default], `${id}.default`)[0],
      sitHeight: place.sitHeight ?? null,
      tint: place.tint ?? [1, 1, 1],
      visitWeight: place.visitWeight ?? 1,
      poses: readWeights(place.poses, `${id}.poses`),
      clickPoses: place.clickPoses ? readWeights(place.clickPoses, `${id}.clickPoses`) : clickPoses,
      dropPose: place.dropPose ?? 'sit',
      onlyOwnPoses: place.onlyOwnPoses === true,
      canTurnOver: place.canTurnOver !== false,
      poseOffsets: Object.fromEntries(Object.entries(place.poseOffsets ?? {}).map(([pose, offset]) => [pose, point(offset)])),
      occluders,
      poop: readPoop(place.poop, `${id}.poop`),
      fish: readFish(place.fish, `${id}.fish`),
      pictures: readPictures(place.pictures, `${id}.pictures`, occluders),
    };
  }
  return { places };
}

// Used while another wallpaper is set: the whole screen is open snow.
export function plainScene() {
  return parseScene({
    places: { snow: { ground: [[190, 300], [1820, 300], [1820, 1080], [190, 1080]], default: [350, 960], poses: { sit: 5, stand: 3, lie: 3, sleep: 1, sniff: 3 } } },
    clickPoses: { stand: 35, 'play-bow': 30, sniff: 20, 'belly-up': 15 },
  });
}

// The Windows "Fill" wallpaper mode: cover the screen and crop evenly.
export function createMapping({ width, height }) {
  const scale = Math.max(width / SIZE.width, height / SIZE.height);
  const offsetX = (width - SIZE.width * scale) / 2;
  const offsetY = (height - SIZE.height * scale) / 2;
  return {
    scale,
    toScreen: p => ({ x: p.x * scale + offsetX, y: p.y * scale + offsetY }),
    toRef: p => ({ x: (p.x - offsetX) / scale, y: (p.y - offsetY) / scale }),
  };
}

export function sittingHeight(y) {
  return Math.max(140, 200 + 0.3 * (y - 705));
}

function contains(polygon, p) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

// The point itself when it is inside, otherwise the closest point of the outline.
function nearestIn(polygon, p) {
  if (contains(polygon, p)) return { point: { x: p.x, y: p.y }, distance: 0 };
  let best = null;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = dx * dx + dy * dy;
    const t = length ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length)) : 0;
    const candidate = { x: a.x + t * dx, y: a.y + t * dy };
    const distance = Math.hypot(p.x - candidate.x, p.y - candidate.y);
    if (!best || distance < best.distance) best = { point: candidate, distance };
  });
  return best;
}

function placeOf(scene, p) {
  return Object.keys(scene.places).find(id => scene.places[id].area && contains(scene.places[id].area, p)) ?? null;
}

export function resolveDrop(scene, p) {
  const land = (place, from) => ({ place, point: nearestIn(scene.places[place].ground, from).point });
  const target = placeOf(scene, p);
  if (target) return land(target, p);
  let best = null;
  for (const [place, { ground }] of Object.entries(scene.places)) {
    if (place === 'bed' || place === 'porch' || place === 'tree') continue; // only for a dog that is dropped right on them
    const found = nearestIn(ground, p);
    if (!best || found.distance < best.distance) best = { place, ...found };
  }
  const owner = placeOf(scene, best.point);
  return owner && owner !== best.place ? land(owner, best.point) : { place: best.place, point: best.point };
}

export function randomPlacement(scene, place, rng) {
  const { ground, default: fallback } = scene.places[place];
  if (place === 'snow') {
    const xs = ground.map(p => p.x);
    const ys = ground.map(p => p.y);
    for (let i = 0; i < 100; i++) {
      const p = {
        x: Math.min(...xs) + rng() * (Math.max(...xs) - Math.min(...xs)),
        y: Math.min(...ys) + rng() * (Math.max(...ys) - Math.min(...ys)),
      };
      if (contains(ground, p) && !placeOf(scene, p)) return { place, point: p };
    }
  }
  return { place, point: { ...fallback } };
}

// The part of a polygon in which inside(p) is not negative.
function clip(polygon, inside) {
  return polygon.flatMap((b, i) => {
    const a = polygon.at(i - 1);
    const [from, to] = [inside(a), inside(b)];
    const u = from / (from - to);
    const crossing = from < 0 !== to < 0 ? [{ x: a.x + u * (b.x - a.x), y: a.y + u * (b.y - a.y) }] : [];
    return to < 0 ? crossing : [...crossing, b];
  });
}

const OVERHANG = 0.05 * STAGE.width; // the empty edge of the dog's window may leave the screen

// The scene as far as a screen shows it. The wallpaper is cropped on screens that do not have its format, so the
// ground ends where the dog would leave the screen. Places without any ground left are not in the result.
export function cropScene(scene, { width, height }) {
  const { x: left, y: top } = createMapping({ width, height }).toRef({ x: 0, y: 0 });
  const [right, bottom] = [SIZE.width - left, SIZE.height - top];
  const places = {};
  for (const [id, place] of Object.entries(scene.places)) {
    const unit = y => (place.sitHeight ?? sittingHeight(y)) / SIT_HEIGHT;
    const limits = [
      ...(left >= 1 ? [p => p.x - (STAGE.originX - OVERHANG) * unit(p.y) - left, p => right - p.x - (STAGE.width - STAGE.originX - OVERHANG) * unit(p.y)] : []),
      ...(top >= 1 ? [p => p.y - STAGE.originY * unit(p.y) - top, p => bottom - p.y - (WINDOW_HEIGHT - STAGE.originY) * unit(p.y)] : []),
    ];
    let ground = limits.reduce(clip, place.ground);
    if (!ground.length && id !== 'snow') continue;
    if (!ground.length) ground = [{ x: SIZE.width / 2, y: bottom - 45 }]; // it has to stand somewhere, so low in the middle
    places[id] = { ...place, ground, default: limits.length ? nearestIn(ground, place.default).point : place.default };
  }
  return { ...scene, places };
}

// Where the dog's window goes. k is the number of screen pixels per dog unit.
export function dogRect(scene, mapping, { place, point: ground }) {
  const height = scene.places[place].sitHeight ?? sittingHeight(ground.y);
  const k = (height * mapping.scale) / SIT_HEIGHT;
  const { x, y } = mapping.toScreen(ground);
  return { x: x - STAGE.originX * k, y: y - STAGE.originY * k, width: STAGE.width * k, height: WINDOW_HEIGHT * k, k };
}

// The things that can lie there: the place, the size of the picture, and the middle of the object's base in it.
const OBJECTS = {
  poop: { place: 'tree', width: 256, height: 288, x: 128, y: 276 },
  fish: { place: 'pond', width: 320, height: 153, x: 160, y: 137 },
};

// Where the window of an object goes, or null in a scene without a place for it.
export function objectRect(scene, mapping, name) {
  const picture = OBJECTS[name];
  const place = scene.places[picture.place];
  if (!place?.[name]) return null;
  const { offset, width } = place[name];
  const k = (width * mapping.scale) / picture.width;
  const { x, y } = mapping.toScreen({ x: place.default.x + offset.x, y: place.default.y + offset.y });
  return { x: x - picture.x * k, y: y - picture.y * k, width: picture.width * k, height: picture.height * k };
}

export function poseOffset(scene, place, pose) {
  return scene.places[place].poseOffsets[pose] ?? { x: 0, y: 0 };
}

// The pictures used in a place instead of the usual ones, with offsets as parts of the window size.
export function picturesInStage(scene, mapping, placement) {
  const { width, height } = dogRect(scene, mapping, placement);
  return Object.fromEntries(Object.entries(scene.places[placement.place].pictures).map(([pose, { offset, ...picture }]) =>
    [pose, { ...picture, offset: { x: (offset.x * mapping.scale) / width, y: (offset.y * mapping.scale) / height } }]));
}

// The parts of the picture in front of the dog, as positions 0..1 within its window.
export function occludersInStage(scene, mapping, placement) {
  const rect = dogRect(scene, mapping, placement);
  return scene.places[placement.place].occluders.map(polygon => polygon.map(p => {
    const { x, y } = mapping.toScreen(p);
    return { x: (x - rect.x) / rect.width, y: (y - rect.y) / rect.height };
  }));
}
