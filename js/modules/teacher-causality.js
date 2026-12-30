// Nối sự kiện và kiểm tra chu trình trước khi lưu.
import { $, main, esc, heading, btn, field, on, empty, tag, table, toast } from '../ui.js';
import { db, active, byId, save } from '../api.js';
import { graph, edges, cycle, trace } from './graph.js';
import { archiveButton, connectArchive, editButton } from './manage.js';
import { eventOptions, eventName } from './event-options.js';

export function render() {
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Biên tập học liệu', 'Dựng sơ đồ nhân quả', 'Chọn hai mốc, đặt tên quan hệ và giải thích cơ chế tác động.', btn('Tạo liên kết', 'id="new-link"', 'plus', 'button primary'))}
      <div class="stack-lg">
        <div class="split">
          <section class="panel stack" id="link-form"></section>
          <aside class="panel stack">
            <div class="eyebrow">Xem trước trực tiếp</div>
            <div id="draft-graph"></div>
            <p class="notice" id="draft-text">
            </p>
          </aside>
        </div>
        <section class="panel stack">
          <div class="rowline">
            <h2>Quan hệ đã tạo</h2>
            ${field('link-status', 'Hiển thị', 'active', [
              ['active', 'Đang dùng'],
              ['archived', 'Đã lưu trữ']
            ])}
          </div>
          <div id="saved-links"></div>
        </section>
      </div>
    </div>
  `;
  let row;
  function list() {
    const rows = db.causalityLinks.filter(c => c.status === $('#link-status').value);
    $('#saved-links').innerHTML = rows.length
      ? table(
          ['Nguyên nhân', 'Quan hệ', 'Kết quả', 'Thao tác'],
          rows.map(c => [
            esc(eventName(c.fromEventId)),
            tag(c.label),
            esc(eventName(c.toEventId)),
            `<div class="actions">${editButton(c.id)}${archiveButton(c, 'causalityLinks')}</div>`
          ])
        )
      : empty('Chưa có liên kết');
  }
  function values() {
    return Object.fromEntries([...new FormData($('#edge-editor'))].map(([k, v]) => [k, v.trim()]));
  }
  function check(v) {
    const a = v.fromEventId,
      b = v.toEventId,
      rest = active('causalityLinks').filter(c => c.id !== row?.id);
    if (!a || !b) return 'Cần hai mốc để nối.';
    if (cycle(a, b, rest)) return 'Liên kết tạo vòng lặp. Hãy chọn mốc khác.';
    if (rest.some(c => c.fromEventId === a && c.toEventId === b))
      return 'Đã có quan hệ giữa hai mốc này.';
    if (byId('events', a).date > byId('events', b).date) return 'Nguyên nhân phải có trước kết quả.';
    return '';
  }

  // Cập nhật bản xem trước theo thứ tự đã chọn.
  function preview() {
    const v = values(),
      err = check(v);
    $('#edge-error').textContent = err;
    $('#edge-submit').disabled = !!err;
    $('#trace-draft').disabled = !!err;
    $('#draft-text').textContent = v.explanation || 'Phần giải thích sẽ hiển thị ở đây.';
    if (err) {
      $('#draft-graph').innerHTML = empty('Chưa thể nối', err);
      return;
    }
    graph($('#draft-graph'), [{ ...v, id: 'draft', label: v.label || 'Dẫn đến' }], v.fromEventId);
  }
  function edit(item) {
    row = item;
    const opts = eventOptions();
    $('#link-form').innerHTML = `
        <h2>${row ? 'Sửa liên kết' : 'Liên kết mới'}</h2>
        <form class="stack" id="edge-editor">
      ${field('fromEventId', 'Nguyên nhân', row?.fromEventId || 'e16', opts)}${field('toEventId', 'Kết quả', row?.toEventId || 'e21', opts)}
      ${field('label', 'Nhãn quan hệ', row?.label, 'text', 'required maxlength="24" placeholder="Tạo điều kiện"')}
      ${field('explanation', 'Giải thích', row?.explanation, 'textarea', 'required minlength="12" maxlength="1800"')}
          <div class="error-text" id="edge-error" role="alert"></div>
          <div class="actions">${btn('Truy vết bằng AI', 'id="trace-draft"', 'spark')}<button class="button primary" id="edge-submit" type="submit">Lưu liên kết</button>
          </div>
        </form>
      `;
    $('#edge-editor').addEventListener('input', preview);
    $('#trace-draft').addEventListener('click', () => {
      const v = values();
      const evidence =
        v.explanation ||
        byId('events', v.fromEventId).meaning + ' ' + byId('events', v.toEventId).summary;
      trace(v.fromEventId, [{ ...v, id: 'draft', explanation: evidence }], value => {
        if (value.length > 1800) throw Error('Nội dung dài quá 1800 ký tự.');
        $('#explanation').value = value;
        preview();
      });
    });
    $('#edge-editor').addEventListener('submit', async e => {
      e.preventDefault();
      const v = values();
      const err = check(v);
      if (err || !v.label || v.explanation.length < 12) {
        $('#edge-error').textContent = err || 'Hãy ghi nhãn và giải thích ít nhất 12 ký tự.';
        return;
      }
      try {
        $('#edge-submit').disabled = true;
        const c = await save('causalityLinks', v, row?.id);
        edit(c);
        list();
        toast('Đã lưu quan hệ.');
      } catch (error) {
        $('#edge-error').textContent = error.message;
        $('#edge-submit').disabled = false;
      }
    });
    preview();
  }
  connectArchive(main, () => {
    list();
    preview();
  });
  $('#new-link').addEventListener('click', () => edit(null));
  on(main, 'click', '[data-edit]', b => {
    edit(byId('causalityLinks', b.dataset.edit));
    $('#link-form').scrollIntoView();
  });
  $('#link-status').addEventListener('change', list);
  list();
  edit(edges().find(c => c.fromEventId === 'e16') || edges()[0]);
}
