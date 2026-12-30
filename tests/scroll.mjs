// Cuộn thật qua từng khung nhìn, tách khỏi kiểm tra bố cục cố định ở chế độ giảm chuyển động.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { start, base, preparePage } from './harness.mjs';
const pages = [
  'index',
  ...readdirSync('pages')
    .filter(s => s.endsWith('.html'))
    .map(n => n.slice(0, -5))
];
const uid = n =>
  n.startsWith('admin-')
    ? 'u3'
    : n.startsWith('teacher-')
      ? 'u2'
      : n.startsWith('student-') || ['profile', 'notifications'].includes(n)
        ? 'u1'
        : '';
const variants = [
  [1440, 960, 'light'],
  [390, 844, 'dark'],
  [768, 1024, 'light'],
  [320, 740, 'light'],
  [1024, 768, 'dark'],
  [691, 917, 'dark']
];
const cases = variants.flatMap(([width, height, theme]) =>
  pages.map(name => ({ name, width, height, theme }))
);
const report = { cases: [], errors: [], warnings: [], slides: [], started: new Date().toISOString() };
const path = 'test-results/scroll';
mkdirSync(path, { recursive: true });
let pos = 0;
const { context, close, browser } = await start();
report.chrome = browser.version();
async function worker() {
  const c = await context({ reducedMotion: 'no-preference' });
  while (pos < cases.length) {
    const tc = cases[pos++];
    const { width, height, theme, name } = tc;
    const p = await preparePage(c, { width, height, theme, uid: uid(name) });
    p.setDefaultTimeout(18000);
    const issue = msg => report.errors.push({ ...tc, msg });
    p.on('pageerror', err => issue(err.message));
    p.on('console', msg => {
      if (msg.type() === 'error') issue(msg.text());
      if (msg.type() === 'warning') report.warnings.push({ ...tc, msg: msg.text() });
    });
    p.on('requestfailed', r => issue(r.resourceType() + ' ' + r.url() + ' ' + r.failure()?.errorText));
    p.on('response', r => {
      if (r.status() >= 400) issue(r.status() + ' ' + r.url());
    });
    try {
      await p.goto(base + (name === 'index' ? '' : 'pages/') + name + '.html', {
        waitUntil: 'load',
        timeout: 35000
      });
      await p.waitForSelector('main h1');
      const info = await p.evaluate(async () => {
        await document.fonts.ready;
        const frames = () =>
          new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        await frames();
        const started = document.querySelectorAll('[data-reveal]').length;
        const seen = new Set();
        let steps = 0;
        do {
          await frames();
          for (const node of document.querySelectorAll('section, h1, h2, figure, .topic, .panel')) {
            const r = node.getBoundingClientRect();
            if (r.top < innerHeight && r.bottom > 0) seen.add(node);
          }
          if (scrollY + innerHeight >= document.documentElement.scrollHeight - 1) break;
          window.scrollBy(0, Math.floor(innerHeight * 0.73));
        } while (++steps < 120);
        await frames();
        const end = Math.abs(scrollY + innerHeight - document.documentElement.scrollHeight) <= 2;
        const footer = document.querySelector('footer').getBoundingClientRect();
        const list = [...document.images];
        const failed = [];
        await Promise.all(
          list.map(async im => {
            if (!im.complete) im.loading = 'eager';
            try {
              await im.decode();
            } catch {
              failed.push(im.src);
            }
            if (!im.naturalWidth) failed.push(im.currentSrc);
          })
        );
        const crop = [...document.querySelectorAll('main *, .mast *, footer *')]
          .filter(el => {
            if (
              el.closest(
                'svg,dialog,.rail,.diagram,.table-wrap,.preview-list,.hero-image,.halo,.auth-picture,.lesson-banner,.frame,.preview-route,[hidden]'
              )
            )
              return false;
            const b = el.getBoundingClientRect();
            return b.width > 2 && (b.left < -1 || b.right > innerWidth + 1);
          })
          .map(el => el.tagName + '.' + el.className)
          .slice(0, 8);
        const hiddenText = [
          ...document.querySelectorAll(
            'h1,h2,h3,.button,.pill,.site-nav a,.tag,.year-scale button,.kpi strong'
          )
        ]
          .filter(
            el => el.offsetWidth && el.scrollWidth > el.clientWidth + 2 && !el.matches('.primary')
          )
          .map(el => el.className + ' ' + el.innerText)
          .slice(0, 8);
        const reached = document.querySelectorAll('[data-reveal=in], [data-reveal=done]').length;
        const bar = document.querySelector('.reading-progress');
        return {
          end,
          steps,
          footerVisible: footer.top < innerHeight + 1,
          images: list.length,
          failed,
          seen: seen.size,
          started,
          reached,
          crop,
          hiddenText,
          page: document.body.dataset.page,
          progress: bar && getComputedStyle(bar).transform,
          overflow:
            document.documentElement.scrollWidth > innerWidth || document.body.scrollWidth > innerWidth
        };
      });
      if (
        !info.end ||
        !info.footerVisible ||
        info.reached !== info.started ||
        info.page !== name ||
        info.failed.length ||
        info.overflow ||
        info.crop.length ||
        info.hiddenText.length
      )
        issue(JSON.stringify(info));
      if (info.steps && info.progress !== 'matrix(1, 0, 0, 1, 0, 0)')
        issue('Thanh đọc chưa đến cuối trang: ' + info.progress);
      report.cases.push({ ...tc, ...info });
      if (report.cases.length % 23 === 0)
        console.log(report.cases.length + '/' + cases.length, report.errors.length + ' lỗi');
      if (name === 'index') {
        // Chờ thanh năm ổn định để trình điều khiển không tự cuộn lại khi thử bấm.
        await p.evaluate(() =>
          Promise.all(
            document
              .querySelector('.hero-foot')
              .getAnimations()
              .map(a => a.finished)
          )
        );
        // Thao tác căn giữa có thể cuộn vùng trang trí nếu ảnh bìa tự tạo vùng cuộn.
        const displacement = await p.evaluate(() => {
          const hero = document.querySelector('.hero');
          hero.querySelector('[data-year]').scrollIntoView({ block: 'center', behavior: 'instant' });
          return hero.scrollTop;
        });
        if (displacement !== 0) issue('Ảnh bìa cuộn riêng ' + displacement + ' px');
        await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await p.waitForFunction(
          () => scrollY === 0 && document.querySelector('.hero').getBoundingClientRect().top === 0
        );
        for (const year of ['1945', '1973', '1975', '1954']) {
          const button = p.getByRole('button', { name: new RegExp('^' + year) });
          await button.click();
          await p.waitForSelector('#hero-image:not([aria-busy]) img');
          await p.evaluate(() =>
            Promise.all(
              document
                .querySelector('#hero-image')
                .getAnimations({ subtree: true })
                .map(a => a.finished)
            )
          );
          const check = await p.evaluate(async year => {
            const img = document.querySelector('#hero-image img');
            await img.decode();
            const active = document.querySelector('.year-scale button[aria-pressed=true]');
            const label = document.querySelector('.hero-label');
            const header = document.querySelector('.hero-copy');
            const b = label.getBoundingClientRect();
            const overlap = [...header.querySelectorAll('p, .button')].some(el => {
              const r = el.getBoundingClientRect();
              return r.right > b.left && r.bottom > b.top + 1 && b.bottom > r.top + 1;
            });
            return {
              year,
              selected: active?.innerText.trim(),
              title: label.innerText,
              loaded: img.naturalWidth > 0,
              src: img.currentSrc.split('/').at(-1),
              top: scrollY,
              overlap,
              target: new URL(label.querySelector('a').href).searchParams.get('event')
            };
          }, year);
          const files = {
            1945: 'ba-dinh.webp',
            1954: 'dien-bien.webp',
            1973: 'paris.webp',
            1975: 'dinh-doc-lap.webp'
          };
          const eventIds = { 1945: 'e12', 1954: 'e16', 1973: 'e20', 1975: 'e21' };
          if (
            check.selected !== year ||
            check.target !== eventIds[year] ||
            check.src !== files[year] ||
            check.top !== 0 ||
            !check.title.includes(year) ||
            !check.loaded ||
            check.overlap
          )
            issue(JSON.stringify(check));
          report.slides.push({ ...tc, ...check });
          await p.screenshot({
            path: `${path}/hero-${year}-${width}.jpg`,
            type: 'jpeg',
            quality: 87,
            animations: 'disabled'
          });
        }
      }
      await p.waitForLoadState('networkidle');
    } catch (e) {
      issue(e.message.slice(0, 400));
    } finally {
      await p.close();
    }
  }
  await c.close();
}
try {
  await Promise.all(Array.from({ length: Number(process.env.QA_WORKERS || 2) }, worker));
  report.finished = new Date().toISOString();
  writeFileSync(path + '/report.json', JSON.stringify(report, null, 2));
  console.log(
    report.cases.length +
      ' lần cuộn, ' +
      report.slides.length +
      ' lần chọn năm, ' +
      report.errors.length +
      ' lỗi, ' +
      report.warnings.length +
      ' cảnh báo'
  );
  if (
    report.errors.length ||
    report.cases.length !== cases.length ||
    report.slides.length !== 4 * variants.length
  ) {
    console.log(report.errors.slice(0, 8));
    process.exitCode = 1;
  }
} finally {
  await close();
}
