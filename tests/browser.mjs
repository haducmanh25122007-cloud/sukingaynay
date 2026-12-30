import { readdirSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { start, base, preparePage } from './harness.mjs';
import { photos } from '../js/photos.js';

const pages = [
  'index',
  ...readdirSync('pages')
    .filter(f => f.endsWith('.html'))
    .map(f => f.slice(0, -5))
];
const shots = new Set([
  'index',
  'visitor-preview',
  'login',
  'student-dashboard',
  'student-timeline',
  'student-causality',
  'student-quiz',
  'student-submission',
  'teacher-dashboard',
  'teacher-assignment',
  'teacher-causality-build',
  'admin-dashboard',
  'admin-config'
]);
const results = [],
  problems = [],
  report = 'test-results',
  images = report + '/screens';
const tasks = pages.flatMap(name =>
  [1440, 768, 390].flatMap(width => ['light', 'dark'].map(theme => ({ name, width, theme })))
);
const src = name => (name === 'index' ? 'index.html' : 'pages/' + name + '.html');
const idFor = name =>
  name.startsWith('teacher-')
    ? 'u2'
    : name.startsWith('admin-')
      ? 'u3'
      : name.startsWith('student-') || ['profile', 'notifications'].includes(name)
        ? 'u1'
        : '';
mkdirSync(images, { recursive: true });
mkdirSync('design/mockups', { recursive: true });
const { context, close, browser, target } = await start();
const version = browser.version();
let index = 0,
  completed = 0;
async function worker() {
  const ctx = await context();
  while (index < tasks.length) {
    const tc = tasks[index++];
    const { name, width, theme } = tc;
    const p = await preparePage(ctx, {
      width,
      height: width === 1440 ? 960 : width === 768 ? 1024 : 844,
      theme,
      uid: idFor(name)
    });
    p.setDefaultTimeout(15000);
    const issue = message => problems.push({ ...tc, message });
    p.on('pageerror', e => issue(e.message));
    p.on('console', m => {
      if (m.type() === 'error') issue(m.text().slice(0, 280));
    });
    p.on('requestfailed', r => issue(r.resourceType() + ' ' + r.url() + ' ' + r.failure()?.errorText));
    p.on('response', r => {
      if (r.status() >= 400) issue(r.url() + ' ' + r.status());
    });
    try {
      const filename = src(name);
      await p.goto(base + filename, { waitUntil: 'load', timeout: 35000 });
      await p.waitForSelector('main h1');
      const inspection = await p.evaluate(async ({ name, width, theme }) => {
        const q = selector => [...document.querySelectorAll(selector)];
        const problems = [];
        const need = (condition, description) => {
          if (!condition) problems.push(description);
        };
        const imgs = q('img');
        await Promise.all(
          imgs.map(img => {
            img.loading = 'eager';
            return img.decode().catch(() => {});
          })
        );
        await document.fonts.ready;
        need(
          [...document.fonts].every(f => f.status !== 'error'),
          'font load'
        );
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (name === 'student-timeline') {
          const rail = document.querySelector('#rail');
          const selected = rail.querySelector('[aria-pressed=true]');
          const offset =
            selected.offsetLeft - rail.scrollLeft + (selected.offsetWidth - rail.clientWidth) / 2;
          need(Math.abs(offset) <= 2, 'timeline center ' + offset);
        }
        need(
          q('h1').length === 1 && !document.querySelector('h1').innerText.includes('Không mở được'),
          'h1'
        );
        need(
          document.body.dataset.page === name && location.pathname.endsWith('/' + name + '.html'),
          'route ' + location.pathname
        );
        need(document.documentElement.dataset.theme === theme, 'theme');
        need(
          getComputedStyle(document.body).backgroundColor ===
            (theme === 'dark' ? 'rgb(8, 28, 28)' : 'rgb(245, 247, 243)'),
          'background'
        );
        need(
          window.innerWidth === width &&
            document.documentElement.scrollWidth <= width &&
            document.body.scrollWidth <= width,
          'page overflow'
        );
        const offscreen = q('main *,header.mast *,footer *').filter(el => {
          if (
            el.closest(
              'svg,.diagram,.rail,.preview-list,.table-wrap,.halo,.hero-image,.preview-route,.auth-picture,.lesson-banner,.frame,dialog,[hidden]'
            )
          )
            return false;
          const b = el.getBoundingClientRect();
          return b.width > 1 && (b.left < -1 || b.right > width + 1);
        });
        if (offscreen.length)
          problems.push(
            'outside: ' +
              offscreen
                .slice(0, 4)
                .map(el => el.tagName + '.' + el.className)
                .join(', ')
          );
        need(
          document.querySelector('footer')?.offsetHeight > 10 &&
            document.querySelector('nav') &&
            document.querySelector('main'),
          'landmarks'
        );
        need(
          imgs.every(
            img =>
              img.naturalWidth > 0 &&
              img.naturalHeight > 0 &&
              ['alt', 'width', 'height'].every(attr => img.hasAttribute(attr))
          ),
          'image'
        );
        need(q('[id]').length === new Set(q('[id]').map(el => el.id)).size, 'duplicate id');
        need(
          q('button').every(b => b.textContent.trim() || b.getAttribute('aria-label')),
          'button label'
        );
        need(
          q('input,select,textarea').every(el => el.labels?.length || el.getAttribute('aria-label')),
          'field label'
        );
        need(
          q('label').every(label => label.htmlFor && label.control),
          'label for'
        );
        need(
          q('[onclick],[oninput],[onchange],[onsubmit],[onload],[onerror]').length === 0,
          'inline handlers'
        );
        need(
          document.fonts.check('700 24px "Playfair Display"', 'Lịch sử') &&
            getComputedStyle(document.querySelector('h1')).fontFamily.includes('Playfair Display') &&
            document.fonts.check('400 14px "Be Vietnam Pro"', 'Học sinh'),
          'font'
        );
        need(
          q('a[href], img[src]').every(el => !/\s/.test(el.getAttribute('href') ?? el.getAttribute('src'))),
          'whitespace in URL'
        );
        const links = q('a[href]').map(a => a.href);
        const ids = q('[id]').map(el => el.id);
        return {
          problems,
          links,
          ids,
          imgs: imgs.length,
          title: document.querySelector('h1').textContent,
          scrollWidth: document.documentElement.scrollWidth
        };
      }, tc);
      for (const msg of inspection.problems) issue(msg);
      results.push({ ...tc, ...inspection });
      await p.screenshot({
        path: `${images}/${name}-${width}-${theme}.jpg`,
        quality: 83,
        animations: 'disabled',
        type: 'jpeg',
        fullPage: true
      });
      if (
        process.env.MOCKUPS === '1' &&
        shots.has(name) &&
        width !== 768 &&
        (theme === 'light' ||
          ['index', 'student-timeline', 'student-quiz', 'admin-dashboard'].includes(name))
      ) {
        await p.screenshot({
          path: `design/mockups/${name}-${width}-${theme}.jpg`,
          quality: 91,
          type: 'jpeg',
          animations: 'disabled'
        });
      }
      if (++completed % 12 === 0)
        console.log('QA', completed, '/', tasks.length, '·', problems.length, 'lỗi');
    } catch (err) {
      issue(err.message.slice(0, 350));
    } finally {
      await p.close();
    }
  }
  await ctx.close();
}
try {
  await Promise.all(Array.from({ length: Number(process.env.QA_WORKERS || 3) }, worker));
  const seen = new Set();
  const files = new Set();
  for (const r of results)
    for (const link of r.links) {
      if (!link.startsWith(base) || seen.has(link)) continue;
      seen.add(link);
      const u = new URL(link),
        local = decodeURIComponent(u.pathname.slice(1));
      files.add(local);
      if (!existsSync(local)) problems.push({ name: r.name, message: 'Broken ' + link });
      if (u.hash && !results.some(s => src(s.name) === local && s.ids.includes(u.hash.slice(1))))
        problems.push({ name: r.name, message: 'Missing anchor ' + link });
    }
  // Xác nhận các tệp đích thực sự được máy chủ phục vụ, kể cả liên kết ở chân trang.
  for (const file of files) {
    const response = await fetch(new URL(file, target));
    if (!response.ok) problems.push({ name: file, message: 'HTTP ' + response.status });
    await response.arrayBuffer();
  }
  const c = await context();
  const p = await c.newPage();
  await p.goto(base + 'assets/icons/seal.svg');
  const media = await p.evaluate(
    async list =>
      Promise.all(
        list.map(async ([name, info]) => {
          const img = new Image();
          img.src = new URL('../images/' + name + '.jpg', location.href);
          await img.decode();
          return {
            name,
            width: img.naturalWidth,
            height: img.naturalHeight,
            ok: img.naturalWidth === info.width && img.naturalHeight === info.height
          };
        })
      ),
    Object.entries(photos)
  );
  for (const entry of media) if (!entry.ok) problems.push(entry);
  // Gồm cả ảnh CSS, vân giấy, họa tiết và bốn ảnh bìa theo năm.
  const exhibit = await p.evaluate(
    async names =>
      Promise.all(
        names.map(async name => {
          const img = new Image();
          img.src = new URL('../exhibit/' + name, location.href);
          try {
            await img.decode();
          } catch {
            return { name, ok: false };
          }
          return {
            name,
            width: img.naturalWidth,
            height: img.naturalHeight,
            ok: img.naturalWidth > 0 && img.naturalHeight > 0
          };
        })
      ),
    readdirSync('assets/exhibit')
  );
  for (const entry of exhibit) if (!entry.ok) problems.push(entry);
  await c.close();
  const data = {
    version,
    target,
    checkedAt: new Date().toISOString(),
    pages: pages.length,
    cases: results.length,
    links: seen.size,
    documents: files.size,
    images: media,
    exhibit,
    problems,
    results
  };
  writeFileSync(report + '/qa.json', JSON.stringify(data, null, 2));
  console.log(
    version,
    results.length + ' cases',
    seen.size + ' links',
    media.length + ' photos',
    exhibit.length + ' exhibit assets',
    problems.length + ' errors'
  );
  if (problems.length || results.length !== 138) {
    console.log(problems.slice(0, 16));
    process.exitCode = 1;
  }
} finally {
  await close();
}
