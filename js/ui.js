// Tiện ích DOM và đường dẫn dùng chung cho các trang.
import { photos } from './photos.js';
import { icon } from './icons.js';
import { active, byId } from './api.js';
import { role, current, roles, dashboard, logout } from './auth.js';
export { icon };
export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const page = document.body.dataset.page;
export const root = page === 'index' ? '' : '../';
export const main = $('main');
export const params = new URLSearchParams(location.search);
export const bookNames = {
  KNTT: 'Kết nối tri thức với cuộc sống',
  CTST: 'Chân trời sáng tạo',
  CD: 'Cánh diều'
};
export const books = () =>
  Object.entries(bookNames).filter(([key]) => active('periods').some(p => p.books.includes(key)));
export const events = () =>
  active('events').filter(e => byId('periods', e.periodId)?.status === 'active');
export const esc = value =>
  String(value ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
export const fold = s =>
  String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replaceAll('đ', 'd');
export const href = name => root + (name === 'index' ? 'index.html' : 'pages/' + name + '.html');
export const go = (name, query = '') => location.assign(href(name) + query);
// Giữ nguyên năm và tháng khi tư liệu không có ngày cụ thể.
export function date(value) {
  if (!value) return 'Chưa có';
  if (value.length < 10) return value.split('-').reverse().join('/');
  const parsed = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(
    parsed
  );
}

export const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const pad = n => String(n).padStart(2, '0');
export const val = form => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
export const link = (url, title, glyph = '', cls = 'button') =>
  `<a class="${cls}" href="${esc(url)}">${esc(title)}${icon(glyph)}</a>`;
export const btn = (title, attr, glyph = '', cls = 'button') =>
  `<button class="${cls}" type="button" ${attr}>${icon(glyph)}${esc(title)}</button>`;
export const circular = (label, glyph, attr) =>
  btn('', `aria-label="${esc(label)}" title="${esc(label)}" ${attr}`, glyph, 'icon-btn');
export const submit = (text = 'Lưu thay đổi', glyph = 'check') =>
  `<button class="button primary" type="submit">${icon(glyph)}${esc(text)}</button>`;
export const heading = (kicker, title, desc = '', actions = '') =>
  `
    <header class="title-row">
      <div class="title-text">
        <div class="eyebrow">
          ${esc(kicker)}
        </div>
        <h1>${esc(title)}</h1>
        ${desc ? `<p>${esc(desc)}</p>` : ''}
      </div>
      ${actions}
    </header>
  `;
export const empty = (
  title = 'Chưa có dữ liệu',
  info = 'Nội dung sẽ xuất hiện tại đây khi có dữ liệu.',
  actions = '',
  glyph = 'archive'
) =>
  `<section class="empty full">${icon(glyph)}<h3>${esc(title)}</h3><p>${esc(info)}</p>${actions}</section>`;
export const tag = (title, type = '') => `<span class="tag ${type}">${esc(title)}</span>`;
export const photo = (key, eager = false) => {
  const item = photos[key] || photos['hoang-thanh'];
  return `<img src="${root}assets/images/${photos[key] ? esc(key) : 'hoang-thanh'}.jpg" width="${item.width}" height="${item.height}" alt="${esc(item.caption)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
};
export const credit = key => {
  const p = photos[key];
  return p
    ? `
      <div class="caption">
        ${esc(p.caption)} · ${esc(p.author)} · <a href="${esc(p.source)}" target="_blank" rel="noopener">Wikimedia Commons</a> · <a href="${esc(p.licenseUrl)}" target="_blank" rel="noopener">${esc(p.license)}</a>
      </div>
    `
    : '';
};
export const opts = (list, value = '') =>
  list
    .map(item => {
      const [id, label] = Array.isArray(item) ? item : [item.id, item.title ?? item.name];
      return `<option value="${esc(id)}" ${String(id) === String(value) ? 'selected' : ''}>${esc(label)}</option>`;
    })
    .join('');

// Ghép nhãn với điều khiển qua cùng một mã định danh.
export function field(name, title, value = '', type = 'text', attr = 'required', cls = '') {
  const common = `id="${name}" name="${name}" ${attr}`;
  const control = Array.isArray(type)
    ? `<select ${common}>${opts(type, value)}</select>`
    : type === 'textarea'
      ? `<textarea ${common}>${esc(value)}</textarea>`
      : `<input type="${type}" ${common} value="${esc(value)}">`;
  return `<div class="field ${cls}"><label for="${name}">${esc(title)}</label>${control}</div>`;
}

export const table = (headers, rows) =>
  `
    <div class="table-wrap" tabindex="0" role="region" aria-label="Bảng dữ liệu">
      <table>
        <thead>
          <tr>
            ${headers.map(h => `<th scope="col">${esc(h)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows.map(row => `<tr>${row.map((c, i) => `<td data-label="${esc(headers[i])}">${c}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;

export function on(parent, event, selector, handler) {
  parent.addEventListener(event, e => {
    const node = e.target.closest(selector);
    if (node && parent.contains(node)) handler(node, e);
  });
}
let snackTimer;

export function toast(message) {
  $('#snack').textContent = message;
  clearTimeout(snackTimer);
  snackTimer = setTimeout(() => {
    $('#snack').textContent = '';
  }, 3800);
}

// Tạo hộp thoại, chuyển tiêu điểm và dọn phần tử khi đóng.
export function modal(title, html, large = false) {
  const dialog = document.createElement('dialog');
  const id = 'dialog-' + $$('dialog').length;
  dialog.className = large ? 'large' : '';
  dialog.setAttribute('aria-labelledby', id);
  dialog.innerHTML = `
    <header class="dialog-head rowline">
      <h2 id="${id}">${esc(title)}</h2>
      ${circular('Đóng', 'close', 'data-close')}
    </header>
    <div class="dialog-body stack">
      ${html}
    </div>
  `;
  document.body.append(dialog);
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  on(dialog, 'click', '[data-close]', () => dialog.close());
  dialog.showModal();
  return dialog;
}

// Chặn nộp lặp và hiển thị lỗi bên cạnh biểu mẫu.
export function formAction(form, handle) {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (form.dataset.busy) return;
    const error = $('.error-text', form) || document.createElement('p');
    error.className = 'error-text';
    error.setAttribute('role', 'alert');
    error.textContent = '';
    if (!error.parentElement) form.append(error);
    const button = e.submitter;
    try {
      form.dataset.busy = 'true';
      if (button) button.disabled = true;
      await handle(val(form), form, button);
    } catch (err) {
      error.textContent = err.message;
      error.scrollIntoView({ block: 'nearest' });
    } finally {
      delete form.dataset.busy;
      if (button) button.disabled = false;
    }
  });
}

export function theme(value) {
  document.documentElement.dataset.theme = value;
  localStorage.setItem('skn.theme', value);
  const control = $('#theme');
  if (control) {
    control.innerHTML = icon(value === 'dark' ? 'sun' : 'moon');
    const label = value === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối';
    control.title = label;
    control.setAttribute('aria-label', label);
  }
}
const menus = {
  visitor: [
    ['index', 'Trang chủ'],
    ['visitor-preview', 'Trục thời gian'],
    ['visitor-preview#gallery', 'Kho tư liệu'],
    ['visitor-preview#quiz', 'Ôn thi THPT']
  ],
  student: [
    ['student-dashboard', 'Tổng quan'],
    ['student-timeline', 'Trục thời gian'],
    ['student-causality', 'Nhân quả'],
    ['student-quiz', 'Ôn thi THPT'],
    ['student-submission', 'Bài tập']
  ],
  teacher: [
    ['teacher-dashboard', 'Tổng quan'],
    ['teacher-event-manage', 'Sự kiện'],
    ['teacher-timeline-build', 'Trục thời gian'],
    ['teacher-causality-build', 'Nhân quả'],
    ['teacher-assignment', 'Bài tập']
  ],
  admin: [
    ['admin-dashboard', 'Tổng quan'],
    ['admin-user-management', 'Tài khoản'],
    ['admin-config', 'Cấu hình']
  ]
};

// Dựng điều hướng và chân trang theo vai trò.
export function shell() {
  const me = current();
  const signed = role() !== 'visitor';
  const brand = `
    <a class="brand" href="${href('index')}"><img src="${root}assets/icons/seal.svg" width="44" height="44" alt="">Sử Ký Số</a>
  `;
  const symbols = {
    index: 'landmark',
    'visitor-preview': 'timeline',
    gallery: 'photo',
    quiz: 'quiz',
    dashboard: 'grid',
    timeline: 'timeline',
    causality: 'graph',
    submission: 'file',
    assignment: 'quiz',
    event: 'calendar',
    user: 'users',
    config: 'settings'
  };
  const menu = menus[role()]
    .map(([slug, label]) => {
      const [name, hash] = slug.split('#');
      const symbol = symbols[hash || name] || symbols[name.split('-')[1]];
      const url = href(name) + (hash ? '#' + hash : '');
      const selected = page === name && location.hash === (hash ? '#' + hash : '');
      return `<a href="${url}" ${selected ? 'aria-current="page"' : ''}>${icon(symbol)}${label}</a>`;
    })
    .join('');
  const account = signed
    ? `
      <a class="icon-btn" aria-label="Thông báo" href="${href('notifications')}">${icon('bell')}</a>
      <div class="account">
        <button id="account-menu" aria-label="Tài khoản" aria-expanded="false" aria-controls="account-list" class="avatar">${esc(
          me.name
            .split(' ')
            .slice(-2)
            .map(s => s[0])
            .join('')
            .toUpperCase()
        )}</button>
        <div id="account-list" class="pop" hidden>
          <header>
            <strong>${esc(me.name)}</strong>
            <small>${roles[role()]}</small>
          </header>
          <a href="${href(dashboard())}">${icon('grid')}Tổng quan</a>
          <a href="${href('profile')}">${icon('user')}Hồ sơ cá nhân</a>
          <a href="${href('settings')}">${icon('settings')}Cài đặt</a>
          <button id="logout">${icon('out')}Đăng xuất</button>
        </div>
      </div>
    `
    : link(href('login'), 'Đăng nhập', 'open', 'button primary');
  $('.mast').innerHTML = `
    <div class="wrap mast-inner">
      ${brand}
      <nav class="site-nav" id="site-nav" aria-label="Điều hướng chính">
        ${menu}
      </nav>
      <div class="tools">
        ${circular('Giao diện', 'moon', 'id="theme"')}
        ${account}
        ${circular('Mở điều hướng', 'menu', 'id="nav-toggle" aria-controls="site-nav" aria-expanded="false"')}
      </div>
    </div>
  `;
  $('.site-footer').innerHTML = `
    <div class="wrap stack">
      <div class="rowline">
        ${brand}
        <div class="actions">
          ${link(href('visitor-preview') + '#gallery', 'Kho tư liệu', '', '')}
          ${link(href('settings'), 'Cài đặt', '', '')}
          ${link(root + 'docs/image-attributions.md', 'Nguồn hình ảnh', '', '')}
        </div>
      </div>
      <div class="rowline">
        <span>Sử Ký Ngày Nay · CSE122-67ANM01</span>
        <span>TimeLine &nbsp; / &nbsp; BTL-09</span>
      </div>
    </div>
  `;
  theme(localStorage.getItem('skn.theme') || 'light');
  $('#theme').addEventListener('click', () =>
    theme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')
  );
  $('#logout')?.addEventListener('click', () => {
    logout();
    go('index');
  });
  const pairs = [
    ['#nav-toggle', '#site-nav'],
    ['#account-menu', '#account-list']
  ];
  function toggle(target) {
    for (const [trigger, panel] of pairs) {
      const button = $(trigger);
      if (!button) continue;
      const open = button === target && button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      if (panel === '#site-nav') {
        $(panel).classList.toggle('open', open);
        button.setAttribute('aria-label', open ? 'Đóng điều hướng' : 'Mở điều hướng');
        button.title = button.getAttribute('aria-label');
        const next = open ? 'close' : 'menu';
        if (button.dataset.symbol !== next) {
          button.innerHTML = icon(next);
          button.dataset.symbol = next;
        }
      } else $(panel).hidden = !open;
    }
  }
  document.addEventListener('click', e => {
    const trigger = e.target.closest('#nav-toggle,#account-menu');
    toggle(trigger);
    if (trigger?.id === 'nav-toggle' && trigger.getAttribute('aria-expanded') === 'true') {
      $('#site-nav a')?.focus({ preventScroll: true });
    }
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.mast')) toggle(null);
  });
  matchMedia('(max-width:1020px)').addEventListener('change', () => toggle(null));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = $('.mast [aria-expanded=true]');
    toggle(null);
    open?.focus();
  });
}
