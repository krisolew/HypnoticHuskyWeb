import { expect, test } from '@playwright/test';
import { copy as en } from '../src/copy/en.js';
import { copy as pl } from '../src/copy/pl.js';

const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

const texts = (part, path = '') => Object.entries(part).flatMap(([key, value]) => (typeof value === 'string' ? [[`${path}${key}`, value]] : texts(value, `${path}${key}.`)));

test('the translation has the same texts and placeholders as the original', () => {
  const placeholders = copy => texts(copy).map(([key, text]) => [key, (text.match(/\{\w+\}/g) ?? []).sort()]);
  expect(placeholders(pl)).toEqual(placeholders(en));
  expect(texts(pl).filter(([, text]) => !text.trim())).toEqual([]);
});

for (const page of ['', 'licence.html']) {
  test(`the switch leads to the other language and back on ${page || 'the front page'}`, async ({ page: tab, baseURL }) => {
    const [english, polish] = [baseURL + page, `${baseURL}pl/${page}`];
    await tab.goto(english);
    const chosen = tab.locator('.languages [aria-current="true"]');
    await expect(tab.locator('html')).toHaveAttribute('lang', 'en');
    await expect(chosen).toHaveText('EN');
    await tab.getByRole('link', { name: 'Polski' }).click();
    await expect(tab).toHaveURL(polish);
    await expect(tab.locator('html')).toHaveAttribute('lang', 'pl');
    await expect(tab).toHaveTitle(page ? pl.licence.metaTitle : pl.meta.title);
    await expect(chosen).toHaveText('PL');
    await tab.getByRole('link', { name: 'English' }).click();
    await expect(tab).toHaveURL(english);
  });

  test(`search engines find both languages of ${page || 'the front page'}`, async ({ page: tab }) => {
    for (const folder of ['', 'pl/']) {
      await tab.goto(`./${folder}${page}`);
      const canonical = await tab.locator('link[rel="canonical"]').getAttribute('href');
      expect(canonical.endsWith(`/HypnoticHuskyWeb/${folder}${page}`)).toBe(true);
      const root = canonical.slice(0, canonical.length - folder.length - page.length);
      const others = await tab.locator('link[rel="alternate"]').evaluateAll(links => links.map(link => [link.hreflang, link.getAttribute('href')]));
      expect(others).toEqual([['en', root + page], ['pl', `${root}pl/${page}`], ['x-default', root + page]]);
    }
  });
}

test('the Polish page stays Polish: labels, date, licence and the way back', async ({ page }) => {
  await page.goto('./pl/');
  await expect(page.getByRole('button', { name: pl.header.pause })).toBeVisible();
  await page.getByRole('button', { name: pl.header.pause }).click();
  await expect(page.getByRole('button', { name: pl.header.play })).toBeVisible();
  await expect(page.locator('.facts time')).toHaveText(/^\d{1,2} (stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia) \d{4}$/);
  await page.locator('.footer').getByRole('link', { name: pl.footer.licence, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: pl.licence.title })).toBeVisible();
  await page.getByRole('link', { name: pl.licence.back }).click();
  await expect(page).toHaveURL(/\/pl\/$/);
});

test('copying the link on the Polish page answers in Polish with the Polish address', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, userAgent: PHONE });
  const page = await context.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgentData', { value: undefined });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copied = text; } } });
  });
  await page.goto('./pl/');
  await page.locator('.download .copy-link').click();
  await expect(page.locator('.other__answer')).toHaveText(pl.download.copied);
  expect(await page.evaluate(() => window.copied)).toMatch(/\/pl\/$/);
  await context.close();
});

for (const folder of ['', 'pl/']) {
  test(`the header fits on a small phone on ./${folder}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`./${folder}`);
    await expect(page.locator('.pause')).toBeVisible();
    const boxes = await page.locator('.header :is(a, button)').evaluateAll(all => all.map(e => e.getBoundingClientRect()).map(({ left, right, height }) => ({ left, right, height })));
    expect(boxes).toHaveLength(5);
    boxes.forEach((box, i) => {
      expect(box.left).toBeGreaterThanOrEqual(i ? boxes[i - 1].right : 0);
      expect(box.right).toBeLessThanOrEqual(320);
      expect(box.height).toBeGreaterThanOrEqual(44);
    });
  });
}
