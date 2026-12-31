import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { copy as en } from '../src/copy/en.js';
import { copy as pl } from '../src/copy/pl.js';

const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

function watch(page) {
  const problems = [];
  page.on('console', message => message.type() === 'error' && problems.push(message.text()));
  page.on('pageerror', error => problems.push(error.message));
  page.on('requestfailed', request => problems.push(`failed: ${request.url()}`));
  page.on('response', response => response.status() >= 400 && problems.push(`${response.status()}: ${response.url()}`));
  return problems;
}

async function scrollThrough(page) {
  await page.evaluate(async () => {
    for (let y = 0; y <= document.documentElement.scrollHeight; y += window.innerHeight / 3) {
      window.scrollTo(0, y);
      await new Promise(done => setTimeout(done, 40));
    }
  });
}

for (const [folder, asleep] of [['', en.download.asleep], ['pl/', pl.download.asleep]]) {
  test(`scrolling through ./${folder} causes no errors, no outside requests and no sideways scrolling`, async ({ page, baseURL }) => {
    const problems = watch(page);
    const outside = [];
    page.on('request', request => {
      const { origin, protocol } = new URL(request.url());
      if (protocol.startsWith('http') && origin !== new URL(baseURL).origin) outside.push(request.url());
    });
    await page.goto(`./${folder}`);
    await expect(page.locator('.has-live-dog')).toBeVisible();
    await scrollThrough(page);
    await expect(page.getByAltText(asleep)).toBeInViewport();
    expect(problems).toEqual([]);
    expect(outside).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('the camera follows a jump of the page softly and arrives', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.has-live-dog')).toBeVisible();
  const zooms = await page.evaluate(async () => {
    const world = document.querySelector('.yard .world');
    const start = world.getBoundingClientRect().width;
    const zoom = () => world.getBoundingClientRect().width / start;
    const seen = [zoom()];
    window.scrollTo(0, window.innerHeight / 2);
    for (const began = performance.now(); performance.now() - began < 2000;) {
      await new Promise(requestAnimationFrame);
      seen.push(zoom());
    }
    return seen;
  });
  const steps = zooms.slice(1).map((zoom, i) => zoom - zooms[i]);
  const way = zooms.at(-1) - zooms[0];
  expect(way).toBeGreaterThan(0.1);
  expect(steps.filter(step => step > 0).length).toBeGreaterThan(2); // a jump is one step. Slow machines show few pictures
  expect(Math.min(...steps)).toBeGreaterThanOrEqual(0);
  expect(steps.at(-1)).toBe(0);
});

for (const [name, viewport] of [['a desktop', { width: 1280, height: 720 }], ['a phone', { width: 390, height: 844 }]]) {
  test(`a pinned scene always fills the window of ${name}, also while it follows the page`, async ({ page }) => {
    test.setTimeout(60000); // it looks at every quarter of a window in both directions, which takes WebKit half a minute
    await page.setViewportSize(viewport);
    await page.goto('./');
    await expect(page.locator('.has-live-dog')).toBeVisible();
    const gaps = await page.evaluate(async () => {
      const [yard, year] = ['.yard__view', '.year__view'].map(name => document.querySelector(name));
      const fills = view => Math.abs(view.getBoundingClientRect().top) < 1.5;
      const section = document.querySelector('.year');
      const end = section.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
      const found = [];
      const step = window.innerHeight / 4;
      const check = async y => {
        window.scrollTo(0, y);
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        if (!fills(year.style.opacity === '1' ? year : yard)) found.push(Math.round(y));
      };
      for (let y = 0; y < end; y += step) await check(y);
      for (let y = end - 1; y > 0; y -= step) await check(y);
      return found;
    });
    expect(gaps).toEqual([]);
  });
}

test('nothing shows below the scene of a phone while the buttons sink', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await expect(page.locator('.has-live-dog')).toBeVisible();
  const { sunk, strip } = await page.evaluate(async () => {
    const [demo, dock, world] = ['.demo', '.dock', '.yard .world'].map(name => document.querySelector(name).getBoundingClientRect.bind(document.querySelector(name)));
    const end = demo().bottom + window.scrollY - window.innerHeight; // where the desktop starts
    window.scrollTo(0, end - window.innerHeight / 2);
    await new Promise(done => setTimeout(done, 1200));
    window.scrollTo(0, end);
    let strip = 0;
    for (const began = performance.now(); performance.now() - began < 1500;) {
      await new Promise(requestAnimationFrame);
      strip = Math.max(strip, Math.min(window.innerHeight, dock().top) - world().bottom);
    }
    return { sunk: dock().top >= window.innerHeight, strip };
  });
  expect(sunk).toBe(true);
  expect(strip).toBeLessThan(1);
});

test('the live dog stops while it cannot be seen', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.has-live-dog')).toBeVisible();
  const runs = () => page.evaluate(async () => (await window.hypnoticHusky.ready).state().running);
  expect(await runs()).toBe(true);
  await page.evaluate(() => document.querySelector('.download').scrollIntoView());
  await expect.poll(runs).toBe(false);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(runs).toBe(true);
});

test('only the legs of the pulling dogs bend, and the pause button stops them', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.has-live-dog')).toBeVisible();
  await page.evaluate(() => {
    const year = document.querySelector('.year');
    window.scrollTo(0, year.offsetTop + window.innerHeight + 0.52 * (year.offsetHeight - 2 * window.innerHeight));
  });
  const canvas = page.locator('canvas.tug');
  await expect(canvas).toBeVisible();
  // How far the left outline of the friend moves in some rows: at the tail, the back and the paws.
  const moved = await canvas.evaluate(async element => {
    const context = element.getContext('2d');
    const edge = y => {
      const { data } = context.getImageData(0, y, element.width, 1);
      let x = 0;
      while (data[x * 4 + 3] < 128) x++;
      return x;
    };
    const seen = [100, 300, 460, 680].map(y => ({ y, low: Infinity, high: -Infinity }));
    for (const began = performance.now(); performance.now() - began < 4000;) {
      await new Promise(done => setTimeout(done, 50));
      for (const row of seen) {
        const x = edge(row.y);
        row.low = Math.min(row.low, x);
        row.high = Math.max(row.high, x);
      }
    }
    return seen.map(({ low, high }) => high - low);
  });
  const [tail, back, thigh, paws] = moved;
  expect(tail).toBeGreaterThan(8);
  expect(Math.abs(back - tail)).toBeLessThanOrEqual(2);
  expect(Math.abs(thigh - tail)).toBeLessThanOrEqual(2);
  expect(paws).toBeLessThan(tail / 3);

  await page.getByRole('button', { name: 'Pause motion' }).click();
  const drawn = () => canvas.evaluate(element => element.toDataURL());
  const before = await drawn();
  await page.waitForTimeout(300);
  expect(await drawn()).toBe(before);
});

test('with reduced motion nothing is pinned and every word can be seen', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const problems = watch(page);
  await page.goto('./');
  expect(await page.locator('.moves').count()).toBe(0);
  for (const name of ['It lives under your windows', 'A day of a husky', 'At the bowl', 'Howling on the hill', 'A friend to play with', 'Four seasons, one yard', 'Take it home']) {
    const heading = page.getByRole('heading', { name });
    await heading.scrollIntoViewIfNeeded();
    await expect(heading).toBeInViewport();
  }
  expect(await page.evaluate(() => [...document.querySelectorAll('*')].filter(e => getComputedStyle(e).position === 'sticky').length)).toBe(0);
  expect(problems).toEqual([]);
  await context.close();
});

test('every control can be reached with the keyboard and shows it', async ({ page, browserName }) => {
  await page.goto('./');
  await expect(page.locator('.has-live-dog')).toBeVisible();
  const seen = [];
  for (let i = 0; i < 26; i++) {
    await page.keyboard.press('Tab');
    const found = await page.evaluate(() => {
      const { activeElement: e } = document;
      return { name: (e.getAttribute('aria-label') ?? e.textContent).trim(), outline: getComputedStyle(e).outlineStyle, top: e.getBoundingClientRect().top };
    });
    if (found.name.length > 200) continue;
    expect(found.outline, found.name).toBe('solid');
    seen.push(found.name);
  }
  const names = ['Pause motion', 'Belly up', 'Give a paw', 'How do I remove it?'];
  // Safari leaves out links until the visitor changes a setting.
  if (browserName !== 'webkit') names.push('Skip to the content', 'Download', 'Licence');
  for (const name of names) expect(seen).toContain(name);
});

test('the licence page and the notices are there', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Licence' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Licence' })).toBeVisible();
  const notices = await page.request.get(await page.getByRole('link', { name: 'Third-party notices' }).evaluate(link => link.href));
  expect(await notices.text()).toContain('SIL OPEN FONT LICENSE');
});

test.describe('the download', () => {
  test('is coming soon before the release, without a broken link', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, userAgent: WINDOWS });
    const page = await context.newPage();
    await page.addInitScript(() => Object.defineProperty(navigator, 'userAgentData', { value: undefined }));
    await page.goto('./');
    test.skip(await page.locator('a[href$=".exe"]').count() > 0, 'The release is published');
    await expect(page.locator('.soon')).toContainText('Coming soon');
    await expect(page.getByRole('button', { name: 'Copy link' })).toHaveCount(0);
    await context.close();
  });

  test('is a link to copy on other systems', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, userAgent: PHONE });
    const page = await context.newPage();
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'userAgentData', { value: undefined });
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copied = text; } } });
    });
    await page.goto('./');
    await expect(page.locator('.soon')).toBeHidden();
    await page.locator('.download .copy-link').click();
    await expect(page.locator('.other__answer')).toHaveText('The link is copied.');
    expect(await page.evaluate(() => window.copied)).toBe(await page.locator('link[rel="canonical"]').getAttribute('href'));
    await context.close();
  });
});

test.describe('the build', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Needs no browser');

  // The builds run at the same time, but each into its own folder, so they do not need Vite's lock.
  const build = (env, folder) => {
    execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--logLevel', 'error', '--outDir', folder, '--emptyOutDir', '--bypass-lock'], { env: { ...process.env, ...env }, stdio: 'pipe' });
    return readFileSync(`${folder}/index.html`, 'utf8');
  };

  test('of a published release has the link, the date and the checksum', () => {
    const sha256 = 'ab'.repeat(32);
    const html = build({ SITE_RELEASE: JSON.stringify({ published: true, version: '2.1.0', date: '2027-01-31', bytes: 151200000, sha256 }) }, 'test-results/published');
    expect(html).toContain('/releases/download/v2.1.0/HypnoticHusky-Setup-2.1.0.exe"');
    expect(html).toContain('31 January 2027');
    expect(html).toContain('151 MB');
    expect(html).toContain(sha256);
    expect(html).not.toContain('Coming soon');
  });

  test('stops when a published release is incomplete', () => {
    expect(() => build({ SITE_RELEASE: '{"published":true,"date":null}' }, 'test-results/broken')).toThrow(/needs a date/);
  });

  test('for the root of a domain has no trace of the old path', () => {
    const html = build({ SITE_URL: 'https://example.org/' }, 'test-results/root');
    expect(html).toContain('<link rel="canonical" href="https://example.org/">');
    expect(html).not.toContain('HypnoticHuskyWeb/assets');
    expect(html).toMatch(/src="\/assets\/main-/);
  });
});
