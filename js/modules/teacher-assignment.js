// Giao bài, chấm và quản lý câu hỏi.
import {
  $,
  main,
  params,
  esc,
  heading,
  btn,
  link,
  field,
  on,
  empty,
  tag,
  date,
  events,
  table,
  toast,
  today,
  fold,
  bookNames
} from '../ui.js';
import { current } from '../auth.js';
import { db, active, byId, save } from '../api.js';
import { archiveButton, connectArchive, editor, editButton, manageList, tabs } from './manage.js';
import { assistant } from './ai-assistant.js';
import { answerText } from './scoring.js';

const tasks = () => db.assignments.filter(a => a.teacherId === current().id);
const assignment = id => tasks().find(a => a.id === id);
const handed = id => db.submissions.filter(s => s.assignmentId === id && s.status !== 'draft');

// Kiểm tra lớp, mốc và thời hạn trước khi giao bài.
function assignmentEditor(row, after) {
  const a = row || {};
  const classes = [
    ...new Set(
      active('users')
        .filter(u => u.role === 'student' && u.className)
        .map(u => u.className)
    )
  ];
  const list = events().map(e => [e.id, e.year + ' · ' + e.title]);
  if (!classes.length || !list.length) return toast('Cần có lớp và sự kiện đang hoạt động.');
  const published = a.id && handed(a.id).length;
  editor(
    a.id ? 'Sửa bài tập' : 'Giao bài tập',
    `
      <div class="grid2">
        ${field('title', 'Tên bài', a.title, 'text', 'required maxlength="160"', 'full')}
        ${field(
          'className',
          'Lớp nhận bài',
          a.className || current().className,
          classes.map(c => [c, c]),
          published ? 'disabled' : 'required'
        )}
        ${field('due', 'Hạn nộp', a.due, 'date', 'required')}
        ${field('relatedEventId', 'Mốc liên quan', a.relatedEventId, list, 'required', 'full')}
        ${field('instructions', 'Yêu cầu và tiêu chí chấm', a.instructions, 'textarea', 'required minlength="12" maxlength="4000"', 'full')}
        <p class="small sub full">Điểm tối đa 10. ${published ? 'Bài đã có học sinh nộp nên giữ nguyên lớp.' : 'Học sinh của lớp sẽ thấy thông báo sau khi lưu.'}</p>
      </div>
    `,
    async v => {
      if (v.due < today() && v.due !== a.due) throw Error('Hãy chọn hạn nộp từ hôm nay.');
      await save(
        'assignments',
        {
          ...v,
          className: v.className || a.className,
          teacherId: current().id,
          maxScore: 10,
          periodId: byId('events', v.relatedEventId).periodId
        },
        a.id
      );
    },
    { after, label: a.id ? 'Lưu bài tập' : 'Giao bài' }
  );
}

function assignments(root) {
  const refresh = manageList(root, {
    get: tasks,
    search: r => r.title + ' ' + r.className,
    add: 'Giao bài mới',
    edit: assignmentEditor,
    render: rows =>
      table(
        ['Bài tập', 'Lớp', 'Hạn nộp', 'Đã nộp', 'Thao tác'],
        rows.map(a => [
          `<strong>${esc(a.title)}</strong>`,
          esc(a.className),
          date(a.due),
          handed(a.id).length +
            ' / ' +
            active('users').filter(u => u.role === 'student' && u.className === a.className).length,
          `<div class="actions">${editButton(a.id)}${archiveButton(a, 'assignments')}</div>`
        ])
      )
  });
  if (params.has('new')) {
    params.delete('new');
    assignmentEditor(null, refresh);
  }
}

// Ghi điểm và phản hồi cho bài đã nộp.
function grade(root) {
  root.innerHTML = `
    <div class="filters">
      ${field('filter-task', 'Chọn bài', '', [['', 'Tất cả bài tập'], ...tasks()], '')}
      ${field(
        'grade-state',
        'Trạng thái',
        '',
        [
          ['', 'Tất cả bài nộp'],
          ['submitted', 'Chờ chấm'],
          ['graded', 'Đã chấm']
        ],
        ''
      )}
    </div>
    <div id="papers"></div>
  `;
  function draw() {
    const status = $('#grade-state').value,
      task = $('#filter-task').value;
    const list = db.submissions
      .filter(
        s =>
          assignment(s.assignmentId) &&
          s.status !== 'draft' &&
          (!task || s.assignmentId === task) &&
          (!status || s.status === status)
      )
      .sort(
        (a, b) =>
          Number(a.status === 'graded') - Number(b.status === 'graded') ||
          b.submittedAt.localeCompare(a.submittedAt)
      );
    $('#papers').innerHTML = list.length
      ? table(
          ['Học sinh', 'Bài tập', 'Ngày nộp', 'Kết quả', 'Thao tác'],
          list.map(s => [
            esc(byId('users', s.userId)?.name),
            esc(assignment(s.assignmentId).title),
            date(s.submittedAt) + (s.late ? ' · muộn' : ''),
            s.status === 'graded' ? tag(s.score + '/10', 'good') : tag('Chờ chấm', 'warn'),
            btn(
              s.status === 'graded' ? 'Sửa điểm' : 'Chấm bài',
              `data-grade="${s.id}"`,
              'edit',
              'button mini'
            )
          ])
        )
      : empty('Chưa có bài nộp phù hợp');
  }
  function open(id) {
    const s = byId('submissions', id);
    if (!s || !assignment(s.assignmentId)) return;
    editor(
      'Chấm bài · ' + byId('users', s.userId)?.name,
      `<h3>${esc(assignment(s.assignmentId).title)}</h3><p class="sub small">${esc(assignment(s.assignmentId).instructions)}</p>
      <div class="inset preserve breakable">${esc(s.text)}</div>${field('score', 'Điểm trên 10', s.score ?? '', 'number', 'required min="0" max="10" step="0.01"')}
      ${field('feedback', 'Nhận xét gửi học sinh', s.feedback, 'textarea', 'required maxlength="2600"')}`,
      async v => {
        if (!Number.isFinite(+v.score) || +v.score < 0 || +v.score > 10)
          throw Error('Điểm phải từ 0 đến 10.');
        await save(
          'submissions',
          {
            score: +v.score,
            feedback: v.feedback,
            status: 'graded',
            gradedBy: current().id,
            gradedAt: new Date().toISOString()
          },
          s.id
        );
      },
      { after: draw, label: 'Lưu điểm và phản hồi', large: true }
    );
  }
  on(root, 'change', 'select', draw);
  on(root, 'click', '[data-grade]', b => open(b.dataset.grade));
  draw();
  if (params.has('grade')) {
    open(params.get('grade'));
    params.delete('grade');
  }
}

// Kiểm tra câu hỏi và bốn phương án trước khi đưa vào ngân hàng.
function questionEditor(e, seed, after) {
  const q = seed || {};
  const answers = q.options || ['', '', '', ''];
  const form = editor(
    q.id ? 'Sửa câu hỏi' : 'Duyệt câu hỏi trước khi lưu',
    `
      <div class="grid2">
        <p class="notice full">Câu này sẽ hiện trong mục luyện tập do giáo viên duyệt. Hãy kiểm tra tên sự kiện, đáp án và lời giải trước khi xuất bản.</p>
        ${field('question', 'Nội dung câu hỏi', q.question, 'textarea', 'required minlength="10" maxlength="900"', 'full')}
        ${answers.map((a, i) => field('opt' + i, 'Phương án ' + 'ABCD'[i], a, 'text', 'required maxlength="330"')).join('')}
        ${field(
          'answer',
          'Đáp án đúng',
          String(q.answer ?? 0),
          [...'ABCD'].map((a, i) => [i, a])
        )}
        ${field(
          'relatedEventId',
          'Mốc liên quan',
          e.id,
          events().map(r => [r.id, r.title])
        )}
        ${field('explanation', 'Giải thích', q.explanation || e.meaning, 'textarea', 'required minlength="12" maxlength="1800"', 'full')}
        <label for="approved" class="flex full"><input type="checkbox" id="approved" required> Tôi đã kiểm tra nội dung và đáp án.</label>
      </div>
    `,
    async v => {
      const options = [v.opt0, v.opt1, v.opt2, v.opt3];
      const event = byId('events', v.relatedEventId);
      if (new Set(options.map(fold)).size < 4) throw Error('Bốn lựa chọn phải khác nhau.');
      if (db.quizQuestions.some(r => r.id !== q.id && fold(r.question) === fold(v.question)))
        throw Error('Câu hỏi đã có trong ngân hàng.');
      const number = q.number || db.quizQuestions.filter(r => r.examCode === 'GV').length + 1;
      await save(
        'quizQuestions',
        {
          question: v.question,
          options,
          answer: Number(v.answer),
          type: 'mcq',
          examCode: 'GV',
          examYear: new Date().getFullYear(),
          number,
          source: 'Giáo viên duyệt · Câu ' + number,
          sourceUrl: '',
          relatedEventId: event.id,
          periodId: event.periodId,
          textbookRefs: event.textbookRefs,
          teacherId: current().id,
          explanation: v.explanation,
          passage: '',
          citation: ''
        },
        q.id
      );
    },
    { large: true, after, label: 'Duyệt và lưu' }
  );
  return form;
}

// Lọc câu hỏi và duyệt gợi ý mới.
function bank(root) {
  const usable = events();
  root.innerHTML = `
    <div class="panel stack">
      <div class="rowline">
        <div>
          <h2>Soạn câu luyện tập</h2>
          <p class="sub small">Mọi đề xuất đều cần giáo viên duyệt trước khi học sinh nhìn thấy.</p>
        </div>
        ${tag('AI-3 · Mô phỏng')}
      </div>
      <div class="filters">
        ${field(
          'source-event',
          'Sự kiện dùng làm căn cứ',
          'e16',
          usable.map(e => [e.id, e.year + ' · ' + e.title])
        )}
        ${btn('Sinh câu hỏi', 'id="generate"', 'spark', 'button primary')}
        ${btn('Soạn thủ công', 'id="manual"', 'edit')}
      </div>
    </div>
    <div class="filters">
      ${field('search', 'Tìm câu hỏi', '', 'search', 'placeholder="Nhập từ khóa…"', 'search')}
      ${field('source-year', 'Nguồn đề', '', [['', 'Tất cả'], ['GV', 'Giáo viên duyệt'], ['Tham khảo', 'Đề tham khảo'], ...[2025, 2024, 2023, 2022, 2021].map(y => [y, y])], '')}
      ${field(
        'bank-type',
        'Dạng câu',
        '',
        [
          ['', 'Cả hai phần'],
          ['mcq', 'Nhiều lựa chọn'],
          ['tf', 'Đúng / Sai']
        ],
        ''
      )}
    </div>
    <div id="question-bank" class="panel"></div>
  `;
  function draw() {
    const s = fold($('#search').value),
      type = $('#bank-type').value,
      year = $('#source-year').value;
    const list = db.quizQuestions
      .filter(
        q =>
          fold(q.question + ' ' + q.source + ' ' + q.passage).includes(s) &&
          (!type || type === q.type) &&
          (!year ||
            year === q.examCode ||
            (!['GV', 'Tham khảo'].includes(q.examCode) && String(q.examYear) === year))
      )
      .sort((a, b) => Number(b.examCode === 'GV') - Number(a.examCode === 'GV'));
    $('#question-bank').innerHTML =
      `<div class="rowline"><h2>Ngân hàng câu hỏi</h2>${tag(list.length + ' câu')}</div>` +
      (list
        .map(
          q => `
            <details class="list-item bank-item">
              <summary><span class="red small">${esc(q.source)} ${q.status !== 'active' ? ' · Đã lưu trữ' : ''}</span>
              <br>${esc(q.question)}</summary>
              <div class="stack-sm">
                ${q.passage ? `<p class="notice">${esc(q.passage)}<br><small>${esc(q.citation)}</small></p>` : ''}
                <ol type="${q.type === 'mcq' ? 'A' : 'a'}">${q.options.map(o => `<li>${esc(o)}</li>`).join('')}</ol><strong>Đáp án · ${answerText(q, q.answer)}</strong>
                <p>${esc(q.explanation)}</p>
                <p class="sub small">${Object.entries(q.textbookRefs)
                .map(([k, v]) => esc(bookNames[k] + ' · ' + v))
                .join(' / ')}</p>
                ${q.examCode === 'GV' ? `<div class="actions">${editButton(q.id)}${archiveButton(q, 'quizQuestions')}</div>` : link(q.sourceUrl, 'Xem nguồn đề', 'arrow', 'text-link')}
              </div>
            </details>
          `
        )
        .join('') || empty('Chưa có câu phù hợp'));
  }
  function generate() {
    const e = byId('events', $('#source-event').value);
    if (!e) return toast('Cần một mốc để tạo câu hỏi.');
    const distractors = usable
      .filter(x => x.id !== e.id && x.year !== e.year)
      .sort((a, b) => Math.abs(a.year - e.year) - Math.abs(b.year - e.year))
      .slice(0, 3);
    if (distractors.length !== 3) return toast('Cần ít nhất ba sự kiện khác năm. Hãy soạn thủ công.');
    const choices = distractors.map(x => x.title),
      answer = e.year % 4;
    choices.splice(answer, 0, e.title);
    const template = `Sự kiện nào sau đây diễn ra vào năm ${e.year}?`;
    assistant({
      kind: 3,
      id: e.id,
      source: e.summary + '\n' + e.meaning,
      manual: '',
      produce: text =>
        [template, ...choices.filter(Boolean), 'Căn cứ • ' + text.split('\n')[0]].join('\n'),
      why: 'Mốc đã chọn cung cấp năm và đáp án. Ba sự kiện khác năm, gần về thời gian làm phương án nhiễu. Mỗi dòng là một trường. Bước tiếp theo cho phép thay đổi cả bốn lựa chọn và đáp án.',
      label: 'Chuyển sang duyệt',
      accept: text => {
        const [question, ...rest] = text.split('\n').filter(Boolean);
        const options = choices.map((a, i) => rest[i] || a);
        setTimeout(
          () =>
            questionEditor(
              e,
              {
                question,
                options,
                answer,
                explanation: rest[4]?.replace('Căn cứ • ', '') || e.summary
              },
              draw
            ),
          0
        );
      }
    });
  }
  $('#generate').addEventListener('click', generate);
  $('#manual').addEventListener('click', () => {
    const e = byId('events', $('#source-event').value);
    if (e) questionEditor(e, null, draw);
    else toast('Hãy thêm một sự kiện.');
  });
  on(root, 'click', '[data-edit]', b => {
    const q = byId('quizQuestions', b.dataset.edit);
    questionEditor(byId('events', q.relatedEventId), q, draw);
  });
  on(root, 'input', '#search,#bank-type,#source-year', draw);
  connectArchive(root, draw);
  draw();
}

export function render() {
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Lớp học', 'Giao và chấm bài', 'Quản lý bài tự luận, phản hồi học sinh và xây dựng câu hỏi luyện tập.')}
      <div class="stack-lg">
        <nav id="tabs" class="cluster" aria-label="Công cụ lớp học"></nav>
        <section id="tool"></section>
      </div>
    </div>
  `;
  const screens = { assignments, grade, bank };
  const start = params.has('grade')
    ? 'grade'
    : ['grade', 'bank'].includes(params.get('tab'))
      ? params.get('tab')
      : 'assignments';
  tabs(
    $('#tabs'),
    [
      ['assignments', 'Bài đã giao'],
      ['grade', 'Chấm bài'],
      ['bank', 'Ngân hàng câu hỏi']
    ],
    start,
    (id, root) => {
      history.replaceState({}, '', '?tab=' + id);
      screens[id](root);
    }
  );
}
