import { expect, test } from '@playwright/test';

const state = page => page.evaluate(async () => (await window.hypnoticHusky.ready).state());

async function open(page) {
  const problems = [];
  page.on('console', message => message.type() === 'error' && problems.push(message.text()));
  page.on('pageerror', error => problems.push(error.message));
  await page.goto('./');
  await expect(page.locator('.has-live-dog')).toBeVisible();
  return problems;
}

// The dog has to rest in the pose within 5 seconds of its own time. That runs slower than the clock where few pictures are
// drawn, as in WebKit on Windows, so the clock only ends the waiting for a dog that never arrives.
async function rests(page, pose) {
  const { time: start } = await state(page);
  let needed;
  await expect.poll(async () => {
    const { next, pose: now, time } = await state(page);
    needed = time - start;
    return next ? null : now;
  }, { intervals: [100], timeout: 20000 }).toBe(pose);
  expect(needed).toBeLessThan(5000);
}

// The chest of the sitting dog, in the window.
async function chest(page) {
  const box = await page.locator('.dog').boundingBox();
  return [box.x + box.width * 0.47, box.y + box.height * 0.6];
}

for (const [label, pose] of [['Stand', 'stand'], ['Lie down', 'lie'], ['Belly up', 'belly-up'], ['Sit', 'sit']]) {
  test(`the button "${label}" leads to the pose`, async ({ page }) => {
    const problems = await open(page);
    if (pose === 'sit') {
      await page.getByRole('button', { name: 'Stand' }).click();
      await rests(page, 'stand');
    }
    const button = page.getByRole('button', { name: label, exact: true });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await rests(page, pose);
    expect(problems).toEqual([]);
  });
}

for (const label of ['Lick', 'Fold ears', 'Pant', 'Give a paw']) {
  test(`the button "${label}" works, also for a lying dog`, async ({ page }) => {
    const problems = await open(page);
    await page.getByRole('button', { name: 'Lie down' }).click();
    await rests(page, 'lie');
    await page.getByRole('button', { name: label, exact: true }).click();
    expect((await state(page)).move).not.toBeNull();
    await expect.poll(() => state(page).then(s => `${s.pose} ${s.move}`), { intervals: [100] }).toBe('sit null');
    expect(problems).toEqual([]);
  });
}

test('a double-click turns the dog over and is not a click as well', async ({ page }) => {
  await open(page);
  await page.evaluate(async () => {
    const dog = await window.hypnoticHusky.ready;
    window.calls = [];
    for (const name of ['click', 'doubleClick']) {
      const usual = dog[name];
      dog[name] = () => { window.calls.push(name); usual(); };
    }
  });
  await page.mouse.dblclick(...await chest(page));
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.calls)).toEqual(['doubleClick']);
  await rests(page, 'belly-up');
});

test('one click is only a click, and the snow beside the dog does nothing', async ({ page }) => {
  await open(page);
  await page.evaluate(async () => {
    const dog = await window.hypnoticHusky.ready;
    window.calls = [];
    for (const name of ['click', 'doubleClick']) dog[name] = () => window.calls.push(name);
  });
  const box = await page.locator('.dog').boundingBox();
  await page.mouse.click(box.x + box.width * 0.1, box.y + box.height * 0.5);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.calls)).toEqual([]);
  await page.mouse.click(...await chest(page));
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.calls)).toEqual(['click']);
});

test('fast clicking never breaks the dog', async ({ page }) => {
  const problems = await open(page);
  await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('.group button')];
    for (let i = 0; i < 60; i++) setTimeout(() => buttons[(i * 5) % buttons.length].click(), i * 25);
  });
  await page.waitForTimeout(1600);
  await page.getByRole('button', { name: 'Belly up' }).click();
  await rests(page, 'belly-up');
  expect(problems).toEqual([]);
});

test('the dog does something by itself, and nothing after "Pause motion"', async ({ page }) => {
  await open(page);
  await expect.poll(() => state(page).then(s => s.pose !== 'sit' || s.move !== null || s.time > 7000), { timeout: 15000 }).toBe(true);
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await expect.poll(() => state(page).then(s => s.running), { timeout: 12000 }).toBe(false);
  await page.getByRole('button', { name: 'Lie down' }).click();
  await rests(page, 'lie');
  await expect.poll(() => state(page).then(s => s.running)).toBe(false);
});

test('with reduced motion the dog rests, and the buttons work', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await open(page);
  await expect.poll(() => state(page).then(s => s.running)).toBe(false);
  const { time } = await state(page);
  await page.waitForTimeout(1500);
  expect((await state(page)).time).toBe(time);
  await page.getByRole('button', { name: 'Belly up' }).click();
  await rests(page, 'belly-up');
  await expect.poll(() => state(page).then(s => s.running)).toBe(false);
  await context.close();
});

test('without WebGL a picture of the dog stays', async ({ page }) => {
  await page.addInitScript(() => {
    const usual = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return type === 'webgl' ? null : usual.call(this, type, ...rest); };
  });
  await page.goto('./');
  await expect(page.locator('.dock__broken')).toBeVisible();
  await expect(page.locator('.dog__still')).toBeVisible();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the scene, the dog and the words are there', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('.dog__still')).toBeVisible();
  });
});
