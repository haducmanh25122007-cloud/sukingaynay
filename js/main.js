// Khởi động trang theo vai trò và trạng thái dữ liệu.
import { setupMotion } from './motion.js';
import { init, simulation, setSimulation, usingFallback, wait, setBase } from './api.js';
import { allowed, role } from './auth.js';
import { $, main, shell, page, href, empty, btn, toast } from './ui.js';

// Hiển thị lỗi kèm cách thử lại hoặc trở về bản dữ liệu cục bộ.
function notice(title, desc, glyph, resetApi = false) {
  main.innerHTML = `
    <div class="wrap within">
      <h1>${title}</h1>
      <div class="block-section">
        ${empty(
          title,
          desc,
          btn('Thử lại', 'id="retry"', 'reset', 'button primary') +
            (resetApi ? btn('Dùng dữ liệu cục bộ', 'id="local"') : ''),
          glyph
        )}
      </div>
    </div>
  `;
  $('#retry').addEventListener('click', () => {
    setSimulation('normal');
    location.reload();
  });
  $('#local')?.addEventListener('click', () => {
    setBase('');
    location.reload();
  });
}

// Nạp dữ liệu trước khi kiểm tra quyền và dựng nội dung.
async function start() {
  const mode = simulation();
  const demo = !['settings', 'admin-config', 'login', '403', '404'].includes(page);
  if (demo && mode === 'loading') await wait(1800);
  try {
    await init();
  } catch (err) {
    notice('Không tải được dữ liệu', err.message, 'alert', true);
    return;
  }
  if (!allowed(page)) {
    location.replace(
      href(role() === 'visitor' ? 'login' : '403') +
        '?next=' +
        encodeURIComponent(page + location.search)
    );
    return;
  }
  shell();
  if (demo && mode === 'error')
    return notice(
      'Tải dữ liệu gặp lỗi',
      'Đây là tình huống mô phỏng. Thử lại để về chế độ bình thường.',
      'alert'
    );
  if (demo && mode === 'empty')
    return notice(
      'Chưa có dữ liệu',
      'Chế độ danh sách rỗng đang bật. Các bản ghi vẫn được giữ nguyên.',
      'archive'
    );
  const mod = await import(`./modules/${document.body.dataset.module}.js`);
  await mod.render();
  setupMotion();
  if (usingFallback()) toast('Không kết nối được API. Đang dùng dữ liệu trên trình duyệt.');
  if (location.hash)
    requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
}
start().catch(err => {
  console.error(err);
  notice('Không mở được trang', err.message, 'alert');
});
window.addEventListener('pageshow', e => {
  if (e.persisted) location.reload();
});
