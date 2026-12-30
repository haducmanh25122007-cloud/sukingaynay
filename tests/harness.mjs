import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const root = process.cwd();
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.md': 'text/plain'
};
// Dùng máy chủ Python đang chạy khi kiểm thử bản ghép từ ba gói.
const port = process.env.BTL09_PORT;
if (port && !/^\d{1,5}$/.test(port)) throw Error('Cổng kiểm thử không hợp lệ.');
export const base = 'http://127.0.0.1:' + (port || '8080') + '/';
// Tạo trang theo đúng kích thước ngay từ đầu, không điều hướng qua một tệp ảnh
// để thiết lập vai trò. Mỗi lượt kiểm tra nhận một phiên riêng.
export async function preparePage(context, { width, height, theme, uid }) {
  const page = await context.newPage();
  await page.setViewportSize({ width, height });
  await page.addInitScript(
    ({ uid, theme }) => {
      if (window !== window.top) return;
      localStorage.setItem('skn.theme', theme);
      if (uid) sessionStorage.setItem('skn.session', uid);
      else sessionStorage.removeItem('skn.session');
    },
    { uid, theme }
  );
  return page;
}
export async function start() {
  const server = createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, base).pathname.slice(1)) || 'index.html';
      const file = path.resolve(root, rel);
      if (!file.startsWith(root + path.sep) || !mime[path.extname(file)]) throw Error();
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)], 'Content-Length': body.length });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  const listen = port =>
    new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, '127.0.0.1', () => {
        server.off('error', reject);
        resolve();
      });
    });
  let target = base;
  if (!port) {
    try {
      await listen(8080);
    } catch (error) {
      if (error.code !== 'EADDRINUSE') throw error;
      await listen(0);
    }
    target = 'http://127.0.0.1:' + server.address().port + '/';
  }
  console.log('Chrome', base, '→', target);
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch {
    try {
      browser = await chromium.launch({ headless: true });
    } catch (e) {
      server.close();
      throw e;
    }
  }
  async function context(opts = {}) {
    const ctx = await browser.newContext({
      locale: 'vi-VN',
      reducedMotion: 'reduce',
      viewport: { width: 1440, height: 960 },
      ...opts
    });
    // Chỉ chuyển yêu cầu của phiên QA khi cổng 8080 đã được ứng dụng khác sử dụng.
    if (target !== base)
      await ctx.route(base + '**', r => r.continue({ url: r.request().url().replace(base, target) }));
    return ctx;
  }
  async function close() {
    await browser.close();
    if (server.listening) {
      server.closeAllConnections();
      server.close();
    }
  }
  return { browser, context, close, target };
}
