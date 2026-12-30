// Quản lý chủ đề, bộ sách và nguồn dữ liệu.
import {
  $,
  main,
  params,
  href,
  esc,
  heading,
  btn,
  field,
  tag,
  table,
  toast,
  formAction,
  submit,
  bookNames
} from '../ui.js';
import {
  active,
  save,
  getBase,
  setBase,
  isRemote,
  usingFallback,
  simulation,
  setSimulation,
  collections
} from '../api.js';
import { periodTable, tabs } from './manage.js';
import { resetDialog } from './common-pages.js';
import { connection } from './admin.js';

// Mỗi chủ đề cần duy trì ít nhất một bộ sách.
function configureBooks(root) {
  root.innerHTML = `
    <form class="panel stack" id="book-setup">
      <h2>Bộ sách theo chủ đề</h2>
      <p class="sub">Chọn bộ sách được sử dụng cho từng chủ đề. Thay đổi áp dụng cho bộ lọc học tập và luyện đề. Mỗi chủ đề cần ít nhất một bộ sách.</p>
      ${table(
        ['Chủ đề', 'Kết nối tri thức', 'Chân trời sáng tạo', 'Cánh diều'],
        active('periods').map(p => [
          esc(p.short),
          ...Object.entries(bookNames).map(
            ([code, title]) =>
              `
                <label class="cluster" for="${p.id}-${code}"><input type="checkbox" name="${p.id}" id="${p.id}-${code}" value="${code}" aria-label="${esc(title + ' · ' + p.short)}" ${p.books.includes(code) ? 'checked' : ''}><span class="small">${code === 'CD' ? 'Cánh diều' : code}</span>
                </label>
              `
          )
        ])
      )}
      <div>
        ${submit('Lưu cấu hình sách')}
      </div>
    </form>
  `;
  formAction($('#book-setup'), async (_, form) => {
    const values = new FormData(form);
    const rows = active('periods').map(p => ({ p, books: values.getAll(p.id) }));
    if (rows.some(r => !r.books.length)) throw Error('Có chủ đề chưa chọn bộ sách.');
    for (const { p, books } of rows)
      if (p.books.join() !== books.join()) await save('periods', { books }, p.id);
    toast('Đã lưu bộ sách cho từng chủ đề.');
  });
}

// Chọn nguồn API và thử các trạng thái giao diện.
function apiPanel(root) {
  root.innerHTML = `
    <div class="grid2 align-items-start">
      <form class="panel stack" id="api-form">
        <div class="rowline">
          <h2>Nguồn dữ liệu</h2>
          ${tag(connection(), isRemote() ? 'good' : usingFallback() ? 'warn' : 'info')}
        </div>
        ${field('endpoint', 'URL gốc JSON Server hoặc MockAPI', getBase(), 'url', 'placeholder="http://127.0.0.1:3001"')}
        <p class="small sub">Để trống để dùng bản cục bộ. API cần hỗ trợ GET, POST và PUT cho cả 9 danh mục. Nếu không đọc được, hệ thống tự chuyển về dữ liệu trên thiết bị.</p>
        <details>
          <summary>Danh mục cần có</summary>
          <p class="small sub breakable">${collections.join(' · ')}</p>
        </details>
        <div class="actions">
          ${submit('Lưu kết nối')}
          ${btn('Dùng máy cục bộ', 'id="local-api"', 'plus', 'button mini')}
        </div>
      </form>
      <section class="panel stack">
        <h2>Kiểm thử giao diện</h2>
        <form id="simulation-form" class="stack">
          ${field('scenario', 'Tình huống', simulation(), [
            ['normal', 'Bình thường'],
            ['loading', 'Đang tải'],
            ['empty', 'Dữ liệu rỗng'],
            ['error', 'Lỗi có thể thử lại']
          ])}
          <div>
            ${submit('Bật mô phỏng')}
          </div>
        </form>
        <div class="stack-sm divider">
          <p class="small sub">Khôi phục sẽ đăng xuất và thay dữ liệu trình duyệt bằng bản mẫu đóng gói. Không thay đổi dữ liệu ở máy chủ API.</p>
          <div>
            ${btn('Khôi phục dữ liệu mẫu', 'id="restore"', 'reset')}
          </div>
        </div>
      </section>
    </div>
  `;
  $('#local-api').addEventListener('click', () => {
    $('#endpoint').value = 'http://127.0.0.1:3001';
  });
  formAction($('#api-form'), v => {
    setBase(v.endpoint);
    location.reload();
  });
  formAction($('#simulation-form'), v => {
    setSimulation(v.scenario);
    location.assign(href('admin-dashboard'));
  });
  $('#restore').addEventListener('click', resetDialog);
}

export function render() {
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Quản trị hệ thống', 'Cấu hình hệ thống', 'Quản lý học liệu, bộ sách và chế độ dữ liệu dùng trong bài thực hành.')}
      <div class="stack-lg">
        <nav class="cluster" id="tabs" aria-label="Nhóm cấu hình"></nav>
        <section id="tool"></section>
      </div>
    </div>
  `;
  const panels = { periods: periodTable, books: configureBooks, api: apiPanel };
  const tab = params.get('tab');
  tabs(
    $('#tabs'),
    [
      ['periods', 'Chủ đề và giai đoạn'],
      ['books', 'Bộ sách giáo khoa'],
      ['api', 'API và dữ liệu']
    ],
    Object.hasOwn(panels, tab) ? tab : 'periods',
    (id, root) => {
      history.replaceState({}, '', '?tab=' + id);
      panels[id](root);
    }
  );
}
