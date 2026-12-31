// Takes pictures of the built site at many scroll positions and puts them on one sheet for each window size.
// Start `npm run preview` first. Usage: node scripts/shots.js <folder> [address] [width,width,...]
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { site } from '../site.config.js';
import { GRAPHICS } from './graphics.js';

const [folder, address = `http://localhost:4173${new URL(site.url).pathname}`, only] = process.argv.slice(2);
const SIZES = [[360, 640], [390, 844], [768, 1024], [1440, 900], [2560, 1080], [2560, 1440]].filter(([width]) => !only || only.split(',').includes(String(width)));
// Parts of the way through a section, for each of them.
const STOPS = {
  '.yard': [0, 0.065, 0.16, 0.26],
  '.desk': [0.227, 0.281, 0.347, 0.401, 0.475, 0.544, 0.652, 0.718, 0.753],
  '.year': [0.156, 0.194, 0.24, 0.293, 0.339, 0.392, 0.437, 0.49, 0.595, 0.657, 0.711, 0.764, 0.81, 0.856, 0.901, 0.94, 1],
  '.download': [0, 0.5, 1],
  '.footer': [1],
};
const COLUMNS = 6;

const browser = await chromium.launch({ args: GRAPHICS });
await Promise.all(SIZES.map(async ([width, height]) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(address);
  await page.waitForSelector('.has-live-dog');
  const pictures = [];
  const w = width > height ? 640 : 300;
  const h = Math.round((w * height) / width);
  for (const [section, parts] of Object.entries(STOPS)) {
    for (const part of parts) {
      await page.evaluate(([name, u]) => {
        const element = document.querySelector(name);
        const top = element.getBoundingClientRect().top + window.scrollY;
        window.scrollTo(0, top + Math.max(0, element.offsetHeight - window.innerHeight) * u);
      }, [section, part]);
      await page.waitForTimeout(1000);
      const picture = await page.screenshot({ type: 'jpeg', quality: 85 });
      await sharp(picture).toFile(`${folder}/${width}x${height}${section}-${part}.jpg`);
      pictures.push(await sharp(picture).resize(w, h).toBuffer());
    }
  }
  const rows = Math.ceil(pictures.length / COLUMNS);
  await sharp({ create: { width: COLUMNS * (w + 8), height: rows * (h + 8), channels: 3, background: '#f0f' } })
    .composite(pictures.map((input, i) => ({ input, left: (i % COLUMNS) * (w + 8), top: Math.floor(i / COLUMNS) * (h + 8) })))
    .jpeg({ quality: 82 }).toFile(`${folder}/sheet-${width}x${height}.jpg`);
}));

const still = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
await still.goto(address);
await still.waitForSelector('.has-live-dog');
for (let y = 0; y < 9000; y += 700) await still.mouse.wheel(0, 700).then(() => still.waitForTimeout(60));
await still.screenshot({ path: `${folder}/still.jpg`, type: 'jpeg', quality: 80, fullPage: true });
await browser.close();
