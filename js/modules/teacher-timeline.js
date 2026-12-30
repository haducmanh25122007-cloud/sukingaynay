// Sắp xếp mốc và đồng bộ bản xem trước của trục.
import {
  $,
  main,
  esc,
  heading,
  btn,
  field,
  on,
  empty,
  tag,
  events,
  table,
  photo,
  toast,
  pad
} from '../ui.js';
import { current } from '../auth.js';
import { db, active, byId, save } from '../api.js';
import { archiveButton, connectArchive, editButton, status } from './manage.js';
import { eventName } from './event-options.js';

export function render() {
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Biên tập học liệu', 'Dựng trục thời gian', 'Dùng mũi tên để thay đổi thứ tự. Bản xem trước tự làm mới theo từng thao tác.', btn('Tạo trục mới', 'id="new-route"', 'plus', 'button primary'))}
      <div class="stack-lg">
        <div class="builder">
          <section class="panel stack" id="route-form"></section>
          <aside class="panel stack" id="live" aria-live="polite">
          </aside>
        </div>
        <section class="panel stack">
          <h2>Danh sách trục</h2>
          <div id="routes"></div>
        </section>
      </div>
    </div>
  `;
  let item, ids;
  function renderRoutes() {
    $('#routes').innerHTML = table(
      ['Tên trục', 'Mốc', 'Trạng thái', 'Thao tác'],
      db.timelines.map(t => [
        esc(t.title),
        t.eventIds.length,
        status(t),
        `<div class="actions">${editButton(t.id)}${archiveButton(t, 'timelines')}</div>`
      ])
    );
  }

  // Cập nhật bản xem trước theo thứ tự đã chọn.
  function preview() {
    const present = events();
    $('#choose-event').innerHTML = present
      .filter(e => !ids.includes(e.id))
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(e => `<option value="${esc(e.id)}">${e.year} · ${esc(e.title)}</option>`)
      .join('');
    $('#add-event').disabled = !$('#choose-event').value;
    $('#route-order').innerHTML = ids
      .map(
        (id, i) =>
          `
            <div class="rowline list-item">
              <div class="grow">
                <small class="red">${pad(i + 1)} · ${byId('events', id)?.year}</small>
                <p>${esc(eventName(id))} ${present.some(e => e.id === id) ? '' : tag('Ẩn')}</p>
              </div>
              <div class="cluster">
                ${[
                  ['up', 'Lên', !i],
                  ['down', 'Xuống', i === ids.length - 1],
                  ['close', 'Bỏ mốc', false]
                ]
                  .map(([k, s, disabled]) =>
                    btn(
                      '',
                      `aria-label="${s} ${i + 1}" data-move="${k}" data-index="${i}" ${disabled ? 'disabled' : ''}`,
                      k,
                      'icon-btn'
                    )
                  )
                  .join('')}
              </div>
            </div>
          `
      )
      .join('');
    $('#live').innerHTML = `
      <div class="eyebrow">Xem trước trực tiếp</div>
      <h2>${esc($('#route-title').value || 'Trục mới')}</h2>
      <p class="sub">${esc($('#route-description').value)}</p>
      <div class="preview-route">
        ${
          ids
            .map(id => present.find(e => e.id === id))
            .filter(Boolean)
            .map(
              e =>
                `
                  <article class="route-stop">
                    <span class="serif red">${e.year}</span>
                    ${photo(e.image)}
                    <div class="grow">
                      <strong>${esc(e.title)}</strong>
                      <p class="sub small">${esc(e.summary)}</p>
                    </div>
                  </article>
                `
            )
            .join('') || empty('Chưa có mốc', 'Hãy thêm sự kiện đầu tiên.')
        }
      </div>
    `;
  }
  function edit(t) {
    item = t;
    ids = t ? [...t.eventIds] : [];
    $('#route-form').innerHTML = `
        <h2>${t ? 'Chỉnh sửa trục' : 'Tạo trục mới'}</h2>
        <form id="route-editor" class="stack">
      ${field('route-title', 'Tên trục', t?.title, 'text', 'required maxlength="110"')}${field('route-description', 'Giới thiệu', t?.description, 'textarea', 'required maxlength="420"')}
          <div class="filters">${field('choose-event', 'Chọn sự kiện', '', [], '')}${btn('Thêm mốc', 'id="add-event"', 'plus')}</div>
          <div class="rowline"><strong>Sắp xếp mốc</strong>${btn('Theo niên đại', 'id="sort-route"', 'calendar', 'button mini')}</div>
          <div id="route-order"></div>
          <div class="error-text" role="alert"></div><button type="submit" class="button primary">Lưu trục thời gian</button>
        </form>
      `;
    $('#route-editor').addEventListener('input', e => {
      if (e.target.id !== 'choose-event') preview();
    });
    $('#route-editor').addEventListener('submit', async e => {
      e.preventDefault();
      const title = $('#route-title').value.trim(),
        description = $('#route-description').value.trim();
      if (!ids.length || !title || !description) {
        $('.error-text').textContent = 'Cần tên, giới thiệu và tối thiểu một mốc.';
        return;
      }
      const submitter = e.submitter;
      submitter.disabled = true;
      try {
        const t = await save(
          'timelines',
          {
            title,
            description,
            eventIds: ids,
            periodId: byId('events', ids[0]).periodId,
            teacherId: current().id
          },
          item?.id
        );
        renderRoutes();
        edit(t);
        toast('Đã lưu trục thời gian.');
      } catch (err) {
        $('.error-text').textContent = err.message;
        submitter.disabled = false;
      }
    });
    preview();
  }
  on(main, 'click', '#add-event', () => {
    const id = $('#choose-event').value;
    if (id && !ids.includes(id)) ids.push(id);
    preview();
  });
  on(main, 'click', '#new-route', () => edit(null));
  on(main, 'click', '[data-edit]', el => {
    edit(byId('timelines', el.dataset.edit));
    $('#route-form').scrollIntoView();
  });
  on(main, 'click', '#sort-route', () => {
    ids.sort((a, b) => byId('events', a).date.localeCompare(byId('events', b).date));
    preview();
  });
  on(main, 'click', '[data-move]', el => {
    const i = Number(el.dataset.index);
    const move = el.dataset.move;
    if (move === 'close') ids.splice(i, 1);
    else {
      const j = i + (move === 'up' ? -1 : 1);
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    preview();
  });
  connectArchive(main, renderRoutes);
  renderRoutes();
  edit(active('timelines')[2] || active('timelines')[0]);
}
