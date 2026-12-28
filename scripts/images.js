// Converts the pictures of the app for the website. Usage: npm run images [-- <folder of the app>]
// The app is only read. The results are committed, so a normal build does not need it.
import { existsSync } from 'node:fs';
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
  await fs.mkdir(path.dirname(file), { recursive: true });
  const format = path.extname(name).slice(1);
  const { size } = await picture.toFormat(format, options).toFile(file);
  console.log(`${name.padEnd(36)} ${(size / 1024).toFixed(0).padStart(6)} KB`);
}

async function scene(season, widths) {
  const file = source(`wallpapers/${season}.jpg`);
  const jobs = [];
  for (const width of widths) {
    jobs.push(save(sharp(file).resize({ width }), `scenes/${season}-${width}.avif`, { quality: 52, effort: 4 }));
    jobs.push(save(sharp(file).resize({ width }), `scenes/${season}-${width}.webp`, { quality: 76 }));
  }
  const area = { left: Math.round(PORTRAIT.x * PIXELS), top: 0, width: Math.round(PORTRAIT.width * PIXELS), height: 2268 };
  for (const width of [960, 1440]) {
    jobs.push(save(sharp(file).extract(area).resize({ width }), `scenes/${season}-portrait-${width}.avif`, { quality: 50, effort: 4 }));
    jobs.push(save(sharp(file).extract(area).resize({ width }), `scenes/${season}-portrait-${width}.webp`, { quality: 74 }));
  }
  await Promise.all(jobs);
}

// The geometry of the dog depends on the size of these pictures, so they are never resized.
const dog = name => save(sharp(source(`${name}.png`)), `${name}.webp`, { quality: 88, alphaQuality: 100, smartSubsample: true, effort: 6 });

await Promise.all([
  scene('winter', [1280, 2000, 2880, 4032]),
  ...['poses/sit', 'poses/stand', 'poses/lie', 'poses/belly-up', 'heads/mouth-open-to-closed', 'heads/ears-folded'].map(dog),
]);
