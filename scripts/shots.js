// Takes pictures of the built site for looking at. Start `npm run preview` first.
// Usage: node scripts/shots.js <folder> [address]
import { chromium } from '@playwright/test';
import { site } from '../site.config.js';
import { GRAPHICS } from './graphics.js';

const [folder, address = `http://localhost:4173${new URL(site.url).pathname}`] = process.argv.slice(2);
const SIZES = [[360, 640], [390, 844], [768, 1024], [1440, 900], [2560, 1080], [2560, 1440]];
const STOPS = [0, 0.5, 1, 1.6]; // in window heights

const browser = await chromium.launch({ args: GRAPHICS });
await Promise.all(SIZES.map(async ([width, height]) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(address);
  await page.waitForSelector('.has-live-dog');
  for (const stop of STOPS) {
    await page.evaluate(y => window.scrollTo(0, y), stop * height);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${folder}/${width}x${height}-${stop}.jpg`, type: 'jpeg', quality: 80 });
  }
}));
await browser.close();
