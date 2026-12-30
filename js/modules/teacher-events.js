// Biên tập, lưu trữ và khôi phục sự kiện.
import { $, main, esc, heading, btn, field, date, table, photo, bookNames, fold } from '../ui.js';
import { db, active, byId, save } from '../api.js';
import { summarize } from './assistant.js';
import {
  archiveButton,
  editor,
  editButton,
  manageList,
  periodTable,
  photoList,
  tabs
} from './manage.js';

// Nhập thông tin mốc, ảnh minh họa và tham chiếu sách.
function eventEditor(row, after) {
  const e = row || {};
  const d = editor(
    e.id ? 'Chỉnh sửa sự kiện' : 'Thêm sự kiện',
    `
      <div class="grid2">
        ${field('title', 'Tên sự kiện', e.title, 'text', 'required maxlength="125"', 'full')}
        ${field('date', 'Thời điểm (YYYY, YYYY-MM hoặc YYYY-MM-DD)', e.date, 'text', 'required placeholder="1954-05-07"')}
        ${field(
          'periodId',
          'Chủ đề',
          e.periodId,
          active('periods').map(p => [p.id, p.short])
        )}
        ${field('figures', 'Nhân vật và lực lượng', e.figures, 'text', 'required maxlength="240"')}
        ${field('image', 'Ảnh từ kho tư liệu', e.image, photoList())}
        ${field('photoNote', 'Bối cảnh của ảnh (nếu cần)', e.photoNote, 'text', 'maxlength="350"', 'full')}
        <div class="full cluster">
          ${btn('Tóm tắt bằng AI', 'id="suggest"', 'spark', 'button mini')}
        </div>
        ${field('summary', 'Tóm tắt', e.summary, 'textarea', 'required maxlength="1300"', 'full')}
        ${field('detail', 'Diễn biến', e.detail, 'textarea', 'required maxlength="6000"')}
        ${field('meaning', 'Ý nghĩa', e.meaning, 'textarea', 'required maxlength="2100"')}
        <div class="grid3 full">
          ${Object.entries(bookNames)
          .map(([code, title]) =>
            field(
              code,
              title,
              e.textbookRefs?.[code],
              'text',
              'required maxlength="90" placeholder="Lịch sử 12 · Bài 7"'
            )
          )
          .join('')}
        </div>
      </div>
    `,
    async v => {
      if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(v.date)) throw Error('Thời điểm không đúng định dạng.');
      const expanded =
        v.date.length === 4 ? v.date + '-01-01' : v.date.length === 7 ? v.date + '-01' : v.date;
      if (
        !Number.isFinite(Date.parse(expanded)) ||
        new Date(expanded).toISOString().slice(0, 10) !== expanded
      )
        throw Error('Ngày không tồn tại.');
      const { KNTT, CTST, CD, ...data } = v;
      if (db.events.some(x => x.id !== e.id && x.date === v.date && fold(x.title) === fold(v.title)))
        throw Error('Đã có sự kiện trùng tên và thời điểm.');
      await save(
        'events',
        {
          ...data,
          year: Number(v.date.slice(0, 4)),
          grade: Number(KNTT.match(/\b(10|11|12)\b/)?.[0] || 12),
          textbookRefs: { KNTT, CTST, CD }
        },
        e.id
      );
    },
    { large: true, after }
  );
  $('#suggest', d).addEventListener('click', () =>
    summarize(
      {
        id: e.id || 'draft',
        summary: $('#summary', d).value,
        detail: $('#detail', d).value,
        meaning: $('#meaning', d).value
      },
      v => {
        $('#summary', d).value = v;
      }
    )
  );
}

export function render() {
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Học liệu', 'Quản lý sự kiện', 'Biên soạn nội dung và đối chiếu từng mốc với ba bộ sách.')}
      <div class="stack">
        <nav id="tabs" class="cluster" aria-label="Loại học liệu"></nav>
        <section id="tool"></section>
      </div>
    </div>
  `;
  tabs(
    $('#tabs'),
    [
      ['events', 'Sự kiện'],
      ['periods', 'Chủ đề và giai đoạn']
    ],
    'events',
    (id, root) => {
      if (id === 'periods') {
        periodTable(root);
        return;
      }
      manageList(root, {
        extra: field(
          'filter-period',
          'Chủ đề',
          '',
          [['', 'Mọi chủ đề'], ...db.periods.map(p => [p.id, p.short])],
          ''
        ),
        get: () =>
          db.events
            .filter(e => !$('#filter-period').value || e.periodId === $('#filter-period').value)
            .sort((a, b) => b.date.localeCompare(a.date)),
        add: 'Thêm sự kiện',
        search: e => [e.title, e.figures, e.year].join(' '),
        edit: eventEditor,
        render: list =>
          table(
            ['Thời điểm', 'Sự kiện', 'Chủ đề', 'Thao tác'],
            list.map(e => [
              date(e.date),
              `<div class="flex record-name">${photo(e.image)}<strong>${esc(e.title)}</strong></div>`,
              esc(byId('periods', e.periodId)?.short),
              `<div class="actions">${editButton(e.id)}${archiveButton(e, 'events')}</div>`
            ])
          )
      });
    }
  );
}
