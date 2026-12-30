// Lọc ảnh tư liệu và mở trình xem ảnh bằng chuột hoặc bàn phím.
import { photos } from '../photos.js';
import { $, esc, modal, circular, photo, credit, on, btn, pad, icon } from '../ui.js';

function historyNote(key) {
  if (key !== 'van-mieu') return '';
  return `
    <p class="small">Liên hệ Lịch sử 10 · Văn minh Đại Việt. Triều Lý dựng Văn Miếu năm 1070 và lập Quốc Tử Giám năm 1076.
    Kết nối tri thức bài 10, Chân trời sáng tạo bài 18, Cánh diều bài 15.
    <a href="https://www.vanmieu.gov.vn/vi/introduction/site-history" target="_blank" rel="noopener">Lịch sử di tích ↗</a>
    </p>
  `;
}

// Mở ảnh đang chọn, hỗ trợ chuyển ảnh và xem kích thước gốc.
export function showPhoto(keys, start = 0) {
  const list = keys.filter(key => photos[key]);
  if (!list.length) return;
  const dialog = modal('Kho tư liệu', '<div class="lightbox"></div>');
  dialog.classList.add('photo-viewer');
  const viewer = $('.lightbox', dialog);
  let i = start;
  function paint(delta = 0) {
    i = (i + delta + list.length) % list.length;
    const key = list[i];
    const item = photos[key];
    const nav = step =>
      list.length > 1
        ? circular(
            step > 0 ? 'Ảnh tiếp theo' : 'Ảnh trước',
            step > 0 ? 'right' : 'back',
            `data-step="${step}"`
          )
        : '';
    viewer.innerHTML = `
      <figure>
        <div class="photo-stage" tabindex="0" role="region" aria-label="Ảnh tư liệu">
          ${photo(key, true)}
        </div>
        <figcaption>
          ${credit(key)}
          ${historyNote(key)}
        </figcaption>
      </figure>
      <div class="photo-nav cluster">
        ${nav(-1)}
        <span aria-live="polite">${pad(i + 1)} / ${pad(list.length)}</span>
        ${nav(1)}
        ${circular('Xem kích thước gốc', 'expand', 'data-size aria-pressed="false"')}
        <small class="sub">${item.width} × ${item.height}</small>
      </div>
    `;
    if (delta) $(`[data-step="${delta}"]`, dialog)?.focus({ preventScroll: true });
  }
  paint();
  on(dialog, 'click', '[data-step]', el => paint(Number(el.dataset.step)));
  on(dialog, 'click', '[data-size],.photo-stage img', () => {
    const stage = $('.photo-stage', dialog);
    const button = $('[data-size]', dialog);
    const original = stage.classList.toggle('original-size');
    button.setAttribute('aria-pressed', String(original));
    button.title = original ? 'Vừa màn hình' : 'Xem kích thước gốc';
    button.setAttribute('aria-label', button.title);
    stage.scrollTo(
      (stage.scrollWidth - stage.clientWidth) / 2,
      (stage.scrollHeight - stage.clientHeight) / 2
    );
  });
  dialog.addEventListener('keydown', e => {
    if (list.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    if (e.target.closest('.original-size')) return;
    e.preventDefault();
    paint(e.key === 'ArrowLeft' ? -1 : 1);
  });
}

// Hiển thị danh sách ảnh và nạp thêm theo yêu cầu.
export function gallery(parent, keys = Object.keys(photos), initial = 6) {
  const list = [...new Set(keys)].filter(key => photos[key]);
  let count = initial;
  function draw() {
    parent.innerHTML = `
      <header class="rowline">
        <div class="stack-sm">
          <div class="eyebrow">Bộ sưu tập · ${pad(list.length)} ảnh</div>
          <h2>Kho tư liệu lịch sử</h2>
        </div>
      </header>
      <div class="grid3">${list
        .slice(0, count)
        .map(
          (key, i) =>
            `
              <figure>
                <button type="button" class="frame" data-photo="${i}" aria-label="Phóng to ${esc(photos[key].caption)}">${photo(key)}
                <span>${icon('expand')}</span></button>
                <figcaption>
                  ${credit(key)}
                </figcaption>
              </figure>
            `
        )
        .join('')}</div>
      ${count < list.length ? `<div class="centered text-center">${btn('Xem thêm tư liệu', 'data-more', 'plus')}</div>` : ''}`;
  }
  draw();
  on(parent, 'click', '[data-photo]', el => showPhoto(list, Number(el.dataset.photo)));
  on(parent, 'click', '[data-more]', () => {
    count += 6;
    draw();
  });
}
