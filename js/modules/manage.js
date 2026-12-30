// Biểu mẫu chỉnh sửa và danh sách quản lý dùng chung.
import {
  $,
  esc,
  field,
  formAction,
  btn,
  submit,
  modal,
  toast,
  bookNames,
  tag,
  empty,
  table,
  on,
  fold
} from '../ui.js';
import { active, byId, db, save, archive } from '../api.js';
import { photos } from '../photos.js';
export const photoList = () => Object.entries(photos).map(([id, p]) => [id, p.caption]);
export const editButton = (id, name = 'Sửa') =>
  btn(name, `data-edit="${esc(id)}"`, 'edit', 'button mini');
export const status = row => (row.status === 'active' ? tag('Hoạt động', 'good') : tag('Đã lưu trữ'));

export function archiveButton(row, collection, disabled = false) {
  return btn(
    row.status === 'active' ? 'Lưu trữ' : 'Khôi phục',
    `data-archive="${esc(row.id)}" data-kind="${collection}" ${disabled ? 'disabled' : ''}`,
    row.status === 'active' ? 'archive' : 'reset',
    'button mini'
  );
}

// Tái sử dụng hộp thoại cho thao tác thêm và sửa.
export function editor(title, content, handler, options = {}) {
  const d = modal(
    title,
    `
      <form class="stack record-form">
        ${content}
        <div class="actions">
          ${submit(options.label || 'Lưu thay đổi')}
          ${btn('Hủy', 'data-close')}
        </div>
      </form>
    `,
    options.large
  );
  formAction($('form', d), async (v, form) => {
    for (const control of form.querySelectorAll('[required]')) {
      if (!control.value.trim()) throw Error('Vui lòng nhập đầy đủ các trường bắt buộc.');
    }
    await handler(v, form);
    d.close();
    options.after?.();
    toast(options.message || 'Đã lưu thay đổi.');
  });
  return d;
}

// Xác nhận trước khi lưu trữ hoặc khôi phục.
export function connectArchive(root, refresh) {
  on(root, 'click', '[data-archive]', button => {
    const name = button.dataset.kind,
      id = button.dataset.archive,
      row = byId(name, id);
    if (!row) return;
    const restoring = row.status !== 'active';
    const title = restoring ? 'Khôi phục' : 'Lưu trữ';
    editor(
      title + ' bản ghi',
      `
        <p>${title} “${esc(row.title || row.name || row.label || row.question)}”?</p>
        <p class="sub small">Thông tin và liên kết cũ vẫn được giữ để có thể khôi phục.</p>
      `,
      async () => {
        if (!restoring && name === 'periods' && active(name).length === 1)
          throw Error('Cần giữ lại ít nhất một chủ đề.');
        if (restoring && name === 'causalityLinks') {
          const { cycle } = await import('./graph.js');
          if (cycle(row.fromEventId, row.toEventId, active(name)))
            throw Error('Khôi phục quan hệ này sẽ tạo vòng lặp.');
        }
        await archive(name, id);
      },
      { after: refresh, label: title }
    );
  });
}

// Kiểm tra khoảng năm và các bộ sách được chọn.
export function periodEditor(row, after) {
  const p = row || {};
  const form = editor(
    p.id ? 'Sửa chủ đề' : 'Thêm chủ đề',
    `
      <div class="grid2">
        ${field('title', 'Tên đầy đủ', p.title, 'text', 'required maxlength="175"', 'full')}
        ${field('short', 'Tên hiển thị', p.short, 'text', 'required maxlength="32"')}
        ${field('image', 'Ảnh minh họa', p.image, photoList())}
        ${field('start', 'Từ năm', p.start, 'number', 'required min="1" max="2100"')}
        ${field('end', 'Đến năm', p.end, 'number', 'required min="1" max="2100"')}
        ${field('description', 'Giới thiệu', p.description, 'textarea', 'required maxlength="350"', 'full')}
        <fieldset class="stack-sm full">
          <legend>Bộ sách sử dụng</legend>
          ${Object.entries(bookNames)
          .map(
            ([code, label]) =>
              `
                <label class="flex" for="p-${code}"><input id="p-${code}" name="books" type="checkbox" value="${code}" ${!p.books || p.books.includes(code) ? 'checked' : ''}>${label}</label>
              `
          )
          .join('')}
        </fieldset>
      </div>
    `,
    async (v, form) => {
      const books = new FormData(form).getAll('books');
      if (!books.length) throw Error('Hãy chọn ít nhất một bộ sách.');
      if (+v.start > +v.end) throw Error('Năm kết thúc phải từ năm bắt đầu trở đi.');
      if (db.periods.some(x => x.id !== p.id && fold(x.short) === fold(v.short)))
        throw Error('Tên hiển thị đã tồn tại.');
      await save('periods', { ...v, books, start: +v.start, end: +v.end }, p.id);
    },
    { after, large: true }
  );
  return form;
}

export function periodTable(root) {
  root.innerHTML = `
    <div class="stack">
      <div class="rowline">
        <h2>Chủ đề và giai đoạn</h2>
        ${btn('Thêm chủ đề', 'data-period-add', 'plus', 'button primary')}
      </div>
      <div id="period-table"></div>
    </div>
  `;
  function draw() {
    $('#period-table', root).innerHTML = table(
      ['Chủ đề', 'Giai đoạn', 'Sách đã bật', 'Trạng thái', 'Thao tác'],
      db.periods.map(p => [
        `<strong>${esc(p.short)}</strong>
          <div class="small sub">${active('events').filter(e => e.periodId === p.id).length} mốc</div>
        `,
        p.start + ' – ' + p.end,
        p.books.map(k => (k === 'CD' ? 'Cánh diều' : k)).join(' · '),
        status(p),
        `
          <div class="actions">
            ${btn('Sửa', `data-period-edit="${p.id}"`, 'edit', 'button mini')}
            ${archiveButton(p, 'periods')}
          </div>
        `
      ])
    );
  }
  on(root, 'click', '[data-period-add]', () => periodEditor(null, draw));
  on(root, 'click', '[data-period-edit]', el =>
    periodEditor(byId('periods', el.dataset.periodEdit), draw)
  );
  connectArchive(root, draw);
  draw();
}

export function tabs(root, items, selected, show) {
  function select(id) {
    root.innerHTML = items
      .map(([k, t]) => btn(t, `data-panel="${k}" aria-pressed="${k === id}"`, '', 'pill'))
      .join('');
    const fresh = document.createElement('section');
    fresh.className = 'stack';
    fresh.id = 'tool';
    $('#tool').replaceWith(fresh);
    show(id, fresh);
  }
  on(root, 'click', '[data-panel]', el => select(el.dataset.panel));
  select(selected);
}

// Lọc danh sách theo từ khóa và trạng thái.
export function manageList(root, config) {
  root.innerHTML = `
    <div class="filters">
      ${field('search', 'Tìm kiếm', '', 'search', 'placeholder="Nhập từ khóa…"', 'search')}
      ${field(
        'status',
        'Hiển thị',
        'active',
        [
          ['active', 'Đang hoạt động'],
          ['archived', 'Đã lưu trữ'],
          ['', 'Tất cả']
        ],
        ''
      )}
      ${config.extra || ''}
      ${btn(config.add, 'data-create', 'plus', 'button primary')}
    </div>
    <div id="list"></div>
  `;
  function draw() {
    const q = fold($('#search', root).value.trim()),
      status = $('#status', root).value;
    const list = config
      .get()
      .filter(r => (!status || r.status === status) && fold(config.search(r)).includes(q));
    $('#list', root).innerHTML = list.length
      ? config.render(list)
      : empty('Không có kết quả', 'Thay đổi bộ lọc hoặc thêm bản ghi mới.');
  }
  on(root, 'input', '.filters input,.filters select', draw);
  on(root, 'click', '[data-edit]', el =>
    config.edit(
      config.get().find(row => row.id === el.dataset.edit),
      draw
    )
  );
  on(root, 'click', '[data-create]', () => config.edit(null, draw));
  connectArchive(root, draw);
  draw();
  return draw;
}
