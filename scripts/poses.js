// Takes a picture of every pose and movement of the live dog. Start `npm run preview` first.
// Usage: node scripts/poses.js <folder> [address]
import { chromium } from '@playwright/test';
import { site } from '../site.config.js';
import { GRAPHICS } from './graphics.js';

const [folder, address = `http://localhost:4173${new URL(site.url).pathname}`] = process.argv.slice(2);
const SHOTS = [['Sit', 900], ['Stand', 1500], ['Lie down', 1500], ['Belly up', 2600], ['Lick', 390], ['Fold ears', 900], ['Pant', 700], ['Give a paw', 350]];

const browser = await chromium.launch({ args: GRAPHICS });
await Promise.all(SHOTS.map(async ([label, wait]) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(address);
  await page.waitForSelector('.has-live-dog');
  await page.evaluate(() => window.scrollTo(0, window.innerHeight * 1.2));
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: label, exact: true }).click();
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${folder}/pose-${label.replaceAll(' ', '-').toLowerCase()}.png`, clip: { x: 420, y: 180, width: 640, height: 510 } });
}));
await browser.close();
