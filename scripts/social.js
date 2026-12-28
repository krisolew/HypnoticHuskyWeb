// Makes public/social.jpg, the picture for links in social networks, from the built page. Start `npm run preview` first.
// Usage: node scripts/social.js [address]
import { chromium } from '@playwright/test';
import { site } from '../site.config.js';
import { GRAPHICS } from './graphics.js';

const address = process.argv[2] ?? `http://localhost:4173${new URL(site.url).pathname}`;
const browser = await chromium.launch({ args: GRAPHICS });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await page.goto(address);
await page.waitForSelector('.has-live-dog');
await page.addStyleTag({ content: `
  .header, .demo, .hero .for-windows, .hero .for-others, .hero__hint { display: none !important; }
  .world { --w: 1420px !important; left: -40px !important; top: -170px !important; }
  .hero__text { padding: 56px 0 0 60px !important; max-width: none !important; }
  .hero h1 { font-size: 76px !important; }
  .hero__promise { font-size: 32px !important; max-width: 16em !important; }
` });
await page.waitForTimeout(500);
await page.screenshot({ path: 'public/social.jpg', type: 'jpeg', quality: 86 });
await browser.close();
