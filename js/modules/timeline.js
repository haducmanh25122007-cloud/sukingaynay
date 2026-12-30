// Khám phá theo giai đoạn, chủ đề và bộ sách.
import { dragScroll } from './drag-scroll.js';
import { active, byId, save } from '../api.js';
import { current } from '../auth.js';
import {
  $,
  $$,
  esc,
  main,
  params,
  href,
  btn,
  link,
  photo,
  circular,
  icon,
  credit,
  events,
  on,
  empty,
  heading,
  field,
  toast,
  books,
  bookNames,
  fold
} from '../ui.js';
import { gallery, showPhoto } from './gallery.js';
import { milestoneDate } from './dates.js';
import { summarize, note } from './assistant.js';
// Lọc trước khi sắp xếp để không thay đổi thứ tự của dữ liệu gốc.
function filterEvents(records, filters) {
  const { route, period, era, book, query } = filters;
  const order = byId('timelines', route)?.eventIds;
  const keyword = fold(query.trim());
  const matches = records.filter(event => {
    if (order && !order.includes(event.id)) return false;
    if (period && event.periodId !== period) return false;
    if (era && Number(era) !== [1945, 1955, 1976, 1991, Infinity].findIndex(year => event.year < year))
      return false;
    if (book && (!event.textbookRefs[book] || !byId('periods', event.periodId).books.includes(book)))
      return false;
    return fold([event.title, event.figures, event.year].join(' ')).includes(keyword);
  });
  if (order) return matches.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return matches.sort((a, b) => a.date.localeCompare(b.date));
}

export function render() {
  const initial = events();
  const me = current();
  let selected =
    initial.find(e => e.id === params.get('event')) || initial.find(e => e.id === 'e16') || initial[0];
  let direction = 'horizontal',
    scale = 1;
  const preferred = localStorage.getItem('skn.book.' + me.id) || '';
  // Một đường dẫn trực tiếp từ lời giải luôn ưu tiên mốc được yêu cầu.
  const book =
    params.has('event') && selected && !byId('periods', selected.periodId)?.books.includes(preferred)
      ? ''
      : preferred;
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Không gian học tập', 'Trục thời gian', 'Kéo dải mốc hoặc chọn một sự kiện để mở hồ sơ tư liệu.', link('#gallery', 'Kho tư liệu', 'photo'))}
      <div class="stack-lg">
        <section class="panel stack timeline-panel" aria-label="Khám phá sự kiện">
          <form class="filters" id="timeline-filters">
            ${field('query', 'Tìm sự kiện', '', 'search', 'placeholder="Tên, nhân vật hoặc năm…"', 'search')}
            ${field('period', 'Chủ đề', params.get('period'), [['', 'Tất cả chủ đề'], ...active('periods').map(p => [p.id, p.short])], '')}
            ${field(
              'era',
              'Giai đoạn',
              '',
              [
                ['', 'Mọi giai đoạn'],
                ['0', 'Trước 1945'],
                ['1', '1945 – 1954'],
                ['2', '1955 – 1975'],
                ['3', '1976 – 1990'],
                ['4', 'Từ 1991']
              ],
              ''
            )}
            ${field('book', 'Bộ sách', book, [['', 'Cả ba bộ'], ...books()], '')}
            ${field('route', 'Trục do giáo viên dựng', params.get('timeline'), [['', 'Theo niên đại'], ...active('timelines')], '')}
          </form>
          <div class="rowline">
            <div class="cluster">
              ${btn('Ngang', 'data-direction="horizontal" aria-pressed="true"', 'timeline', 'button mini')}
              ${btn('Dọc', 'data-direction="vertical" aria-pressed="false"', 'file', 'button mini')}
              <span id="matches" class="sub small"></span>
            </div>
            <div class="cluster">
              ${circular('Thu nhỏ', 'minus', 'data-zoom="-1"')}<output id="scale">100%</output>${circular('Phóng to', 'plus', 'data-zoom="1"')}
              ${circular('Đặt lại bộ lọc', 'reset', 'id="clear-filters"')}
            </div>
          </div>
          <div class="rail-row">
            ${circular('Sự kiện trước', 'back', 'data-jump="-1"')}
            <div id="rail" class="rail horizontal" role="region" aria-label="Các mốc lịch sử" tabindex="0">
            </div>
            ${circular('Sự kiện tiếp', 'right', 'data-jump="1"')}
          </div>
        </section>
        <div id="event-detail"></div>
        <section id="gallery" class="stack-lg block-section divider"></section>
      </div>
    </div>
  `;
  const rail = $('#rail'),
    detail = $('#event-detail'),
    filters = $('#timeline-filters');
  let visible = [];

  // Hiển thị sự kiện, tư liệu và tiến độ cá nhân.
  function inspect() {
    if (!visible.length || !selected) {
      detail.innerHTML = '';
      return;
    }
    const e = selected;
    const learned = current().learned?.includes(e.id);
    const refs = Object.entries(e.textbookRefs).filter(
      ([code]) => !$('#book').value || $('#book').value === code
    );
    detail.innerHTML = `
      <article class="event-spread">
        <div class="stack">
          <figure>
            <button class="frame" type="button" id="enlarge" aria-label="Xem ảnh lớn">${photo(e.image, true)}
            <span>${icon('expand')}</span></button>
            <figcaption>
              ${credit(e.image)}
              ${e.photoNote ? '<small class="sub">' + esc(e.photoNote) + '</small>' : ''}
            </figcaption>
          </figure>
          <aside class="panel stack-sm">
            <h3>Đối chiếu sách giáo khoa</h3>
            ${refs
            .map(
              ([key, text]) => `
                <div class="rowline small list-item">
                  <strong>${esc(bookNames[key])}</strong>
                  <span class="sub">${esc(text)}</span>
                </div>
              `
            )
            .join('')}
          </aside>
        </div>
        <div class="stack">
          <div class="stack-sm">
            <div class="eyebrow">
              ${milestoneDate(e.date)} · ${esc(byId('periods', e.periodId)?.short)}
            </div>
            <h2>${esc(e.title)}</h2>
            <p class="intro">${esc(e.summary)}</p>
          </div>
          <p class="small sub"><strong>Nhân vật và lực lượng</strong> · ${esc(e.figures)}</p>
          <div class="stack-sm">
            <h3>Diễn biến</h3>
            <p>${esc(e.detail)}</p>
          </div>
          <div class="notice stack-sm">
            <h4>Ý nghĩa lịch sử</h4>
            ${esc(e.meaning)}
          </div>
          <div class="actions">
            ${btn(learned ? 'Đã học' : 'Đánh dấu đã học', `id="learn" aria-pressed="${!!learned}"`, 'check', 'button ' + (learned ? '' : 'primary'))}
            ${btn('Tóm tắt bằng AI', 'id="summary"', 'spark')}
          </div>
          <div class="inset stack-sm" id="saved-note" ${note(1, e.id) ? '' : 'hidden'}>
            <strong>Ghi chú cá nhân</strong>
            <p>${esc(note(1, e.id))}</p>
          </div>
          <div class="actions">
            ${active('causalityLinks').some(c => [c.fromEventId, c.toEventId].includes(e.id)) ? link(href('student-causality') + '?event=' + e.id, 'Xem chuỗi nhân quả', 'arrow', 'text-link') : ''}
            ${link(href('student-quiz') + '?mode=practice&period=' + e.periodId, 'Luyện theo chủ đề', 'arrow', 'text-link')}
          </div>
        </div>
      </article>
    `;
    $('#enlarge').addEventListener('click', () =>
      showPhoto([e.image, ...new Set(visible.map(row => row.image).filter(image => image !== e.image))])
    );
    $('#learn').addEventListener('click', async () => {
      const ids = new Set(current().learned || []);
      if (learned) ids.delete(e.id);
      else ids.add(e.id);
      try {
        await save('users', { learned: [...ids] }, current().id);
        inspect();
        toast(learned ? 'Đã bỏ đánh dấu.' : 'Đã ghi nhận tiến độ.');
      } catch (err) {
        toast(err.message);
      }
    });
    $('#summary').addEventListener('click', () =>
      summarize(e).addEventListener('close', () => {
        if (selected === e) inspect();
      })
    );
  }

  // Căn giữa mốc sau khi đổi hướng hoặc mức phóng.
  function center() {
    const node = $('[aria-pressed=true]', rail);
    if (!node) return;
    const slots = Math.max(1, Math.floor(rail.clientWidth / (154 * scale)));
    const columns = slots % 2 ? slots : slots - 1;
    rail.style.setProperty('--tile', rail.clientWidth / columns + 'px');
    rail.scrollLeft = node.offsetLeft + (node.offsetWidth - rail.clientWidth) / 2;
    rail.scrollTop = node.offsetTop + (node.offsetHeight - rail.clientHeight) / 2;
  }

  // Chọn mốc và cập nhật vùng xem.
  function choose(e, scroll = true) {
    selected = e;
    if (!e) return;
    $$('[data-milestone]', rail).forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.milestone === e.id))
    );
    const url = new URL(location);
    url.searchParams.set('event', e.id);
    url.searchParams.delete('period');
    if ($('#route').value) url.searchParams.set('timeline', $('#route').value);
    else url.searchParams.delete('timeline');
    history.replaceState({}, '', url);
    center();
    inspect();
    if (scroll && innerWidth < 700) detail.scrollIntoView({ block: 'start' });
  }

  // Đồng bộ danh sách với bộ lọc hiện tại.
  function refresh() {
    visible = filterEvents(initial, Object.fromEntries(new FormData(filters)));
    $('#matches').textContent = visible.length + ' sự kiện';
    rail.className = 'rail ' + direction;
    rail.innerHTML =
      visible
        .map(
          e =>
            `
              <button type="button" data-milestone="${esc(e.id)}" class="milestone"><time datetime="${esc(e.date)}">${e.year}</time><span class="dot"></span>
              ${photo(e.image)}
              <strong>${esc(e.title)}</strong></button>
            `
        )
        .join('') || empty('Không có mốc phù hợp', 'Thử thay đổi chủ đề, năm hoặc bộ sách.');
    $$('[data-jump]').forEach(b => (b.disabled = visible.length < 2));
    if (!visible.length) {
      detail.innerHTML = '';
      return;
    }
    choose(visible.includes(selected) ? selected : visible[0], false);
  }
  filters.addEventListener('submit', e => e.preventDefault());
  filters.addEventListener('input', refresh);
  $('#clear-filters').addEventListener('click', () => {
    $$('input,select', filters).forEach(x => (x.value = ''));
    refresh();
  });
  on(main, 'click', '[data-direction]', b => {
    direction = b.dataset.direction;
    $$('[data-direction]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    refresh();
  });
  on(main, 'click', '[data-zoom]', b => {
    scale = Math.max(0.75, Math.min(1.75, scale + Number(b.dataset.zoom) * 0.25));
    rail.style.setProperty('--scale', scale);
    $('#scale').textContent = scale * 100 + '%';
    center();
  });
  on(main, 'click', '[data-jump]', b =>
    choose(
      visible[(visible.indexOf(selected) + Number(b.dataset.jump) + visible.length) % visible.length],
      false
    )
  );
  const isClick = dragScroll(rail, { nativeTouch: true, threshold: 6 });
  on(rail, 'click', '[data-milestone]', (button, event) => {
    if (isClick(event)) choose(byId('events', button.dataset.milestone));
  });
  new ResizeObserver(center).observe(rail);
  refresh();
  document.fonts.ready.then(center);
  gallery($('#gallery'));
}
