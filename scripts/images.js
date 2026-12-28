// Converts the pictures of the app for the website. Usage: npm run images [-- <folder of the app>]
// Pictures that exist are kept. Delete one to make it again.
// The app is only read. The results are committed, so a normal build does not need it.
import { existsSync, readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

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

const { places } = JSON.parse(readFileSync(source('scene.json'), 'utf8'));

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
]);
