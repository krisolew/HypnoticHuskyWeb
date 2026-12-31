// Converts the pictures of the app for the website. Usage: npm run images [-- <folder of the app>]
// Pictures that exist are kept. Delete one to make it again.
// The app is only read. The results are committed, so a normal build does not need it.
import { Buffer } from 'node:buffer';
import { existsSync, readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { SCENE } from '../src/scene/size.js';
import { TUG } from '../src/scene/stills.js';

const APP = process.argv[2] ?? ['C:/dev/HypnoticHusky', 'C:/dev/HuskyDesktopPet'].find(dir => existsSync(path.join(dir, 'assets/scene.json')));
const OUT = path.resolve('public/assets');


const source = name => path.join(APP, 'assets', name);
const PIXELS = 4032 / 2000; // of a wallpaper, for each unit of the scene
// The part of the scene that portrait screens get: x and width in scene units, always the full height.
const PORTRAIT = { x: 150, width: 1000 };

async function save(picture, name, options) {
  const file = path.join(OUT, name);
  if (existsSync(file)) return;
  await fs.mkdir(path.dirname(file), { recursive: true });
  const format = path.extname(name).slice(1);
  const { size } = await picture.toFormat(format, options).toFile(file);
  console.log(`${name.padEnd(36)} ${(size / 1024).toFixed(0).padStart(6)} KB`);
}

async function scene(season, widths) {
  const file = source(`wallpapers/${season}.jpg`);
  await Promise.all(widths.flatMap(width => [
    save(sharp(file).resize({ width }), `scenes/${season}-${width}.avif`, { quality: 52, effort: 4 }),
    save(sharp(file).resize({ width }), `scenes/${season}-${width}.webp`, { quality: 76 }),
  ]));
}

async function portrait(season, widths) {
  const file = source(`wallpapers/${season}.jpg`);
  const area = { left: Math.round(PORTRAIT.x * PIXELS), top: 0, width: Math.round(PORTRAIT.width * PIXELS), height: 2268 };
  await Promise.all(widths.flatMap(width => [
    save(sharp(file).extract(area).resize({ width }), `scenes/${season}-portrait-${width}.avif`, { quality: 50, effort: 4 }),
    save(sharp(file).extract(area).resize({ width }), `scenes/${season}-portrait-${width}.webp`, { quality: 74 }),
  ]));
}

// The geometry of the live dog depends on the size of these pictures, so they are never resized.
const dog = name => save(sharp(source(`${name}.png`)), `${name}.webp`, { quality: 88, alphaQuality: 100, smartSubsample: true, effort: 6 });

// Dogs that do not move. They already have the light of their place, as "tint" in scene.json says.
const still = (name, pose, [r, g, b]) => save(sharp(source(`poses/${pose}.png`)).resize({ width: 864 }).linear([r, g, b, 1], [0, 0, 0, 0]),
  `stills/${name}.webp`, { quality: 82, alphaQuality: 90, smartSubsample: true, effort: 6 });

const sceneJson = JSON.parse(readFileSync(source('scene.json'), 'utf8'));
const { places } = sceneJson;

// Both dogs with the rope between them, as one picture. The app itself says where they stand and how it hangs.
async function tug() {
  if (existsSync(path.join(OUT, 'stills/friend.webp'))) return;
  const core = name => import(pathToFileURL(path.join(APP, 'src/core', name)));
  const { createMapping, dogRect, FRIEND_SIZE, parseScene, tugSpots, visitSpots } = await core('scene.js');
  const { TUG_POSES } = await core('tug.js');
  const spots = visitSpots(SCENE);
  const held = tugSpots(spots);
  const unit = dogRect(parseScene(sceneJson), createMapping(SCENE), spots.husky).k;
  const picture = name => `href="data:image/png;base64,${readFileSync(source(name)).toString('base64')}"`;

  const dog = (name, file, side, size) => { // side: -1 looks to the left, 1 is mirrored
    const { ax, gy, s } = TUG_POSES[name];
    const k = s * unit * size;
    const { x, y } = spots[name].point;
    return `<g transform="translate(${x + side * held[name].closer} ${y}) scale(${-side * k} ${k})"><image ${picture(file)} x="${-ax}" y="${-gy}" width="1152" height="864"/></g>`;
  };

  // The ends of the rope lie behind the muzzles. Its picture is repeated.
  const [a, b] = [held.friend.mouth, held.husky.mouth];
  const hidden = 2;
  const length = Math.hypot(b.x - a.x, b.y - a.y) + 2 * hidden;
  const size = await sharp(source('objects/rope.png')).metadata();
  const [width, height] = [size.width * held.ropeScale, size.height * held.ropeScale];
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const pieces = Array.from({ length: Math.ceil(length / width) }, (_, i) => `<image ${picture('objects/rope.png')} x="${i * width - hidden}" y="${-height / 2}" width="${width + 0.2}" height="${height}"/>`);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TUG.width * 2.2}" height="${TUG.height * 2.2}" viewBox="${TUG.x} ${TUG.y} ${TUG.width} ${TUG.height}">
    <clipPath id="rope"><rect x="${-hidden}" y="${-height}" width="${length}" height="${2 * height}"/></clipPath>
    <g transform="translate(${a.x} ${a.y}) rotate(${angle})" clip-path="url(#rope)">${pieces.join('')}</g>
    ${dog('husky', 'poses/tug.png', -1, 1)}${dog('friend', 'friend/tug.png', 1, FRIEND_SIZE)}</svg>`;
  const [r, g, blue] = places.snow.tint;
  await save(sharp(Buffer.from(svg), { unlimited: true }).linear([r, g, blue, 1], [0, 0, 0, 0]), 'stills/friend.webp', { quality: 82, alphaQuality: 90, smartSubsample: true, effort: 6 });
}

await Promise.all([
  scene('winter', [1280, 2000, 2880, 4032]),
  portrait('winter', [960, 1440]),
  ...['spring', 'summer', 'autumn'].map(season => scene(season, [1280, 2000, 2880])),
  ...['poses/sit', 'poses/stand', 'poses/lie', 'poses/belly-up', 'heads/mouth-open-to-closed', 'heads/ears-folded'].map(dog),
  still('bed', 'sleep-in-bed', places.bed.tint),
  still('bowl', 'eat', places.bowl.tint),
  still('pond', 'catch', places.pond.tint),
  still('hill', 'howl', places.hill.tint),
  still('asleep', 'sleep', places.snow.tint),
  tug(),
  save(sharp(source('no-rope/winter.png')), 'stills/no-rope.webp', { quality: 88, alphaQuality: 100, effort: 6 }),
]);
