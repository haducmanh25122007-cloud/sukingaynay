// Tương tác có chuyển động, thao tác bằng phím và màn hình làm bài.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { start, base, preparePage } from './harness.mjs';

const path = 'test-results/interaction';
mkdirSync(path, { recursive: true });
const { context, close, browser } = await start();
const report = { chrome: browser.version(), cases: [], errors: [] };
const record = msg => report.errors.push(msg);

async function check(name, width, height, theme, uid, test) {
  const ctx = await context({ reducedMotion: 'no-preference' });
  const page = await preparePage(ctx, { width, height, theme, uid });
  const label = [name, width, theme].join('-');
  page.setDefaultTimeout(18000);
  page.on('console', m => {
    if (m.type() === 'error' || m.type() === 'warning') record(label + ' ' + m.text());
  });
  page.on('response', r => {
    if (r.status() >= 400) record(label + ' ' + r.status() + ' ' + r.url());
  });
  page.on('requestfailed', r => record(label + ' ' + r.url() + ' ' + r.failure()?.errorText));
  page.on('pageerror', e => record(label + ' ' + e.message));
  try {
    await page.goto(base + (name === 'index' ? '' : 'pages/') + name + '.html');
    await page.waitForSelector('main h1');
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.images].map(im => {
          im.loading = 'eager';
          return im.decode();
        })
      );
    });
    const result = await test(page, label);
    await page.waitForLoadState('networkidle');
    report.cases.push({ label, ...result });
    console.log(label, JSON.stringify(result));
  } catch (err) {
    record(label + ' ' + err.message.slice(0, 500));
  } finally {
    await ctx.close();
  }
}

async function cover(page) {
  const cover = page.locator('#hero-image');
  const years = page.locator('.year-scale button');
  assert.deepEqual(await years.allTextContents(), ['1945', '1954', '1973', '1975']);
  // Cố tình trì hoãn phản hồi thứ nhất, chuyển tiếp, rồi mới cho ảnh cũ về.
  let release;
  const gate = new Promise(resolve => {
    release = resolve;
  });
  await page.route('**/exhibit/ba-dinh.webp', async r => {
    await gate;
    await r.fallback();
  });
  const loaded = page.waitForResponse(r => r.url().endsWith('/ba-dinh.webp'));
  try {
    await years.nth(0).press('Enter');
    await page.waitForSelector('#hero-image[aria-busy=true]');
    assert.equal(await cover.getAttribute('data-event'), 'e16');
    assert.ok(await cover.locator('img').evaluate(img => img.complete && img.naturalWidth > 0));
    await years.nth(2).press('Space');
    await page.waitForSelector('#hero-image[data-event=e20]');
  } finally {
    release();
  }
  await (await loaded).finished();
  await page.waitForLoadState('networkidle');
  assert.equal(await cover.getAttribute('data-event'), 'e20');
  assert.equal(await page.locator('.year-scale [aria-pressed=true]').innerText(), '1973');
  assert.ok(await page.locator('.year-scale button:focus-visible').count());
  await page.locator('[data-hero="1"]').click();
  await page.waitForSelector('#hero-image[data-event=e16]');
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter(a => a.effect.getTiming().iterations !== Infinity)
        .map(a => a.finished.catch(() => {}))
    )
  );
  const metrics = await page.evaluate(async () => {
    const frame = () => new Promise(requestAnimationFrame);
    const hero = document.querySelector('.hero-image');
    async function sample(scroll) {
      scrollTo(0, 0);
      const times = [];
      for (let i = 0; i < 128; i++) {
        times.push(await frame());
        if (scroll) scrollTo(0, Math.round((i * innerHeight) / 125));
      }
      await frame();
      const intervals = times
        .slice(8)
        .map((t, i) => t - times[i + 7])
        .sort((a, b) => a - b);
      const fps = Math.round((1000 * (times.length - 8)) / (times.at(-1) - times[7]));
      return {
        fps,
        medianMs: +intervals[60].toFixed(1),
        p95Ms: +intervals[113].toFixed(1),
        maxMs: +intervals.at(-1).toFixed(1)
      };
    }
    const still = await sample(false);
    const scrolling = [await sample(true), await sample(true), await sample(true)];
    return { still, scrolling, parallax: new DOMMatrix(getComputedStyle(hero).transform).m42 };
  });
  assert.equal(metrics.parallax > 0, page.viewportSize().width > 760);
  const card = page.locator('.topic').first();
  await card.hover();
  await page.waitForFunction(
    () => new DOMMatrix(getComputedStyle(document.querySelector('.topic img')).transform).a > 1.01
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(
    () =>
      !document.querySelector('[data-reveal]') &&
      getComputedStyle(document.querySelector('.reading-progress')).display === 'none'
  );
  assert.deepEqual(
    await page.evaluate(() =>
      ['.hero-image', '.topic', '.topic img'].map(
        s => getComputedStyle(document.querySelector(s)).transform
      )
    ),
    ['none', 'none', 'none']
  );
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  return metrics;
}

async function exam(page, label) {
  await page.click('#begin');
  await page.waitForSelector('.timed-exam #timer');
  await page.click('[data-idx="24"]');
  await page.waitForSelector('.reading');
  await page.evaluate(() => scrollTo(0, 350));
  await page.waitForFunction(
    () => Math.abs(document.querySelector('.timed-exam .title-row').getBoundingClientRect().top) < 1
  );
  const check = await page.evaluate(() => {
    const box = s => document.querySelector(s).getBoundingClientRect();
    const title = box('.timed-exam h1'),
      timer = box('#timer'),
      header = box('.timed-exam .title-row');
    const time = document.querySelector('#timer').innerText;
    return {
      time,
      sticky: Math.abs(header.top) < 1,
      overlap: title.right > timer.left,
      fits:
        timer.right < innerWidth &&
        document.documentElement.scrollWidth <= innerWidth &&
        timer.bottom <= header.bottom
    };
  });
  await page.screenshot({ path: path + '/' + label + '.jpg', quality: 90, animations: 'disabled' });
  assert.match(check.time, /^[0-9]{2}:[0-9]{2}$/);
  assert.ok(check.sticky && !check.overlap && check.fits);
  return check;
}

try {
  for (const [width, height, theme] of [
    [1440, 960, 'light'],
    [390, 844, 'dark']
  ])
    await check('index', width, height, theme, '', cover);
  for (const [w, h, t] of [
    [320, 740, 'light'],
    [390, 844, 'dark'],
    [768, 1024, 'light'],
    [1024, 768, 'dark'],
    [1440, 960, 'light']
  ])
    await check('student-quiz', w, h, t, 'u1', exam);
} finally {
  writeFileSync(path + '/report.json', JSON.stringify(report, null, 2));
  await close();
}
if (report.errors.length) {
  console.error(report.errors);
  process.exitCode = 1;
}
