// Thi thử, luyện theo chủ đề và xem lại kết quả.
import {
  $,
  main,
  params,
  href,
  esc,
  heading,
  link,
  btn,
  field,
  on,
  empty,
  icon,
  tag,
  pad,
  date,
  books,
  modal,
  toast,
  events
} from '../ui.js';
import { db, save, active, byId, uid } from '../api.js';
import { current } from '../auth.js';
import { bars } from './charts.js';
import { grade, perfect, score, full, answered, answerText } from './scoring.js';

const EXAM_MINUTES = 50;
const QUESTION_COUNT = 28;
let session,
  questions,
  timer,
  key,
  bank,
  locked = false;
const ownResults = () =>
  db.quizResults
    .filter(r => r.userId === current().id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
const names = {
  exam: 'Thi thử',
  practice: 'Luyện tập',
  review: 'Ôn câu sai',
  history: 'Lịch sử & câu sai'
};
const examSet = () =>
  active('quizQuestions')
    .filter(q => q.examCode === '0801')
    .sort((a, b) => a.type.localeCompare(b.type) || a.number - b.number);

function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Tạo đề con ngẫu nhiên kiểu Azota từ ngân hàng câu hỏi.
function buildRandomSet({ period = '', count = 20, doShuffle = true }) {
  const pool = period ? bank.filter(q => q.periodId === period) : [...bank];
  if (!pool.length) return [];
  const mcqs = pool.filter(q => q.type === 'mcq');
  const tfs = pool.filter(q => q.type === 'tf');
  const pick = (arr, n) => (doShuffle ? shuffle(arr) : arr).slice(0, n);
  if (count === QUESTION_COUNT && !period && mcqs.length >= 24 && tfs.length >= 4) {
    return [...pick(mcqs, 24), ...pick(tfs, 4)];
  }
  const chosen = pick(pool, Math.min(count, pool.length));
  return [...chosen.filter(q => q.type === 'mcq'), ...chosen.filter(q => q.type === 'tf')];
}

// Mỗi câu chỉ tính lần trả lời gần nhất.
function wrongList() {
  const seen = new Set(),
    list = [];
  for (const r of ownResults())
    for (const id of r.questionIds) {
      if (seen.has(id)) continue;
      seen.add(id);
      const q = bank.find(x => x.id === id);
      if (q && !perfect(q, r.answers[id])) list.push(q);
    }
  return list;
}

function saveAttempt() {
  localStorage.setItem(key, JSON.stringify(session));
}

// Khởi tạo lượt làm bài và thời hạn tuyệt đối.
function begin(mode, list, opts = {}) {
  if (!list.length) return toast('Hãy chọn một bộ câu hỏi có dữ liệu.');
  const isCustom = Boolean(opts.custom);
  if (mode === 'exam' && !isCustom && list.length !== QUESTION_COUNT)
    return toast('Đề 0801 chưa đủ 28 câu. Hãy khôi phục dữ liệu mẫu.');
  const minutes = opts.minutes !== undefined ? Number(opts.minutes) : mode === 'exam' ? EXAM_MINUTES : 0;
  const now = Date.now();
  session = {
    token: uid(),
    mode,
    title: opts.title || (mode === 'exam' ? 'Thi thử · Mã 0801' : names[mode]),
    monitor: opts.monitor !== undefined ? Boolean(opts.monitor) : mode === 'exam',
    tabLeaves: 0,
    ids: list.map(q => q.id),
    answers: {},
    flags: [],
    index: 0,
    started: now,
    end: minutes > 0 ? now + minutes * 60 * 1000 : null
  };
  questions = list;
  saveAttempt();
  run();
}

function tabs(mode) {
  return `
    <nav class="quiz-tabs cluster" aria-label="Chế độ ôn tập">
      ${[
        ['exam', 'clock'],
        ['practice', 'book'],
        ['history', 'reset']
      ]
        .map(([id, glyph]) =>
          btn(names[id], `data-tab="${id}" aria-pressed="${mode === id}"`, glyph, 'pill')
        )
        .join('')}
    </nav>
  `;
}

// Chọn chế độ học và dừng đồng hồ của lượt trước.
function menu(mode = 'exam') {
  clearInterval(timer);
  history.replaceState({}, '', '?mode=' + mode);
  const results = ownResults();
  const exams = results.filter(r => r.mode === 'exam');
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Phòng luyện thi', 'Ôn thi tốt nghiệp THPT', 'Lịch sử · Chương trình GDPT 2018', tabs(mode))}
      <div id="mode-body" class="stack-lg"></div>
    </div>
  `;
  const body = $('#mode-body');
  if (mode === 'exam') return examMenu(body, exams);
  if (mode === 'practice') return practiceMenu(body);
  historyMenu(body, results);
}

// Giới thiệu đề và tổng hợp kết quả thi thử.
function examMenu(body, exams) {
  body.innerHTML = `
    <section class="quiz-hero">
      <div class="stack">
        <div class="eyebrow">Đề chính thức năm 2025 · Mã 0801</div>
        <h2>Sẵn sàng thử sức?</h2>
        <p>Hoàn thành hai phần trong 50 phút. Bạn có thể đánh dấu câu cần xem lại và quay về bất kỳ câu nào trước khi nộp.</p>
        <div class="cluster">
          ${tag('50 phút')}
          ${tag('28 câu')}
          ${tag('Thang điểm 10')}
        </div>
        <div>
          ${btn('Bắt đầu thi thử', 'id="begin"', 'play', 'button primary')}
        </div>
      </div>
      <div class="exam-sheet">
        <div class="rowline">
          <strong>Cấu trúc bài thi</strong>
          ${icon('quiz')}
        </div>
        <div class="list-item stack-sm">
          <strong>Phần I · 6 điểm</strong>
          <p>24 câu chọn một trong bốn phương án. Mỗi câu đúng được 0,25 điểm.</p>
        </div>
        <div class="list-item stack-sm">
          <strong>Phần II · 4 điểm</strong>
          <p>4 câu đúng/sai. Đúng 1, 2, 3 hoặc 4 ý trong một câu lần lượt được 0,1, 0,25, 0,5 hoặc 1 điểm.</p>
        </div>
      </div>
    </section>
    <section class="grid3">
      ${[
        ['Lượt thi thử', exams.length],
        ['Điểm cao nhất', exams.length ? Math.max(...exams.map(r => r.score)) + '/10' : '—'],
        ['Câu cần ôn', wrongList().length]
      ]
        .map(([k, v]) => `<div class="panel stack-sm"><span class="sub">${k}</span><h2>${v}</h2></div>`)
        .join('')}
    </section>
    <section class="panel stack azota-builder">
      <div class="stack-sm">
        <div class="eyebrow">Chế độ mở rộng · Kiểu Azota</div>
        <h3>Tạo đề thi ngẫu nhiên từ ngân hàng ${bank.length} câu</h3>
        <p class="sub">Tự chọn chủ đề, số câu, thời gian bấm giờ, trộn thứ tự câu hỏi và bật giám sát rời màn hình thi.</p>
      </div>
      <form id="custom-exam" class="grid3">
        ${field('custom-period', 'Phạm vi chủ đề', '', [['', 'Tất cả chủ đề (' + bank.length + ' câu)'], ...active('periods').map(p => [p.id, p.short])], '')}
        ${field(
          'custom-count',
          'Số lượng câu',
          '20',
          [
            ['10', '10 câu · Luyện nhanh'],
            ['20', '20 câu · Tổng ôn'],
            ['28', '28 câu · Chuẩn cấu trúc THPT'],
            ['40', '40 câu · Đề mở rộng']
          ],
          ''
        )}
        ${field(
          'custom-minutes',
          'Thời gian làm bài',
          '30',
          [
            ['15', '15 phút'],
            ['30', '30 phút'],
            ['50', '50 phút'],
            ['0', 'Không giới hạn']
          ],
          ''
        )}
      </form>
      <div class="cluster azota-opts">
        <label class="azota-check"><input id="custom-shuffle" type="checkbox" checked><span>Trộn thứ tự câu hỏi</span></label>
        <label class="azota-check"><input id="custom-monitor" type="checkbox" checked><span>Giám sát rời tab khi thi</span></label>
      </div>
      <div class="rowline">
        <div id="custom-match" class="sub small" aria-live="polite"></div>
        ${btn('Tạo & bắt đầu đề ngẫu nhiên', 'id="begin-custom"', 'play', 'button primary')}
      </div>
    </section>
    <p class="sub small">Đề giữ thứ tự câu và phương án của mã 0801. Đoạn trích và bảng dẫn liệu được lược thuật, có ghi xuất xứ. Đồng hồ tiếp tục chạy khi đóng hoặc tải lại trang.</p>
  `;
  $('#begin').addEventListener('click', () => begin('exam', examSet()));
  function updateCustomPreview() {
    const period = $('#custom-period').value;
    const reqCount = Number($('#custom-count').value);
    const poolSize = period ? bank.filter(q => q.periodId === period).length : bank.length;
    const actual = Math.min(reqCount, poolSize);
    const mins = Number($('#custom-minutes').value);
    $('#custom-match').textContent = actual
      ? `Sẵn sàng tạo đề ${actual} câu${mins > 0 ? ' · ' + mins + ' phút' : ' · không giới hạn thời gian'} (từ ${poolSize} câu khả dụng).`
      : 'Chủ đề này chưa có câu hỏi nào.';
    $('#begin-custom').disabled = !actual;
  }
  updateCustomPreview();
  $('#custom-exam').addEventListener('change', updateCustomPreview);
  $('#begin-custom').addEventListener('click', () => {
    const period = $('#custom-period').value;
    const count = Number($('#custom-count').value);
    const minutes = Number($('#custom-minutes').value);
    const doShuffle = $('#custom-shuffle').checked;
    const monitor = $('#custom-monitor').checked;
    const list = buildRandomSet({ period, count, doShuffle });
    begin('exam', list, {
      custom: true,
      minutes,
      monitor,
      title: `Đề ngẫu nhiên · ${list.length} câu${minutes > 0 ? ' · ' + minutes + 'p' : ''}`
    });
  });
}
// Đề tham khảo và câu do giáo viên duyệt được lọc riêng với đề chính thức.
function matchesFilters(question, filters) {
  const { period, year, type, book } = filters;
  if (period && question.periodId !== period) return false;
  if (type && question.type !== type) return false;
  if (
    book &&
    (!question.textbookRefs[book] || !byId('periods', question.periodId).books.includes(book))
  )
    return false;
  if (!year) return true;
  if (year === 'ref') return question.examCode === 'Tham khảo';
  if (year === 'teacher') return question.examCode === 'GV';
  return String(question.examYear) === year && !['GV', 'Tham khảo'].includes(question.examCode);
}

// Lọc câu hỏi theo chủ đề, năm, sách và dạng đề.
function practiceMenu(body) {
  const years = [...new Set(bank.filter(q => q.examCode !== 'GV').map(q => String(q.examYear)))]
    .sort()
    .reverse();
  body.innerHTML = `
    <section class="panel stack">
      <div class="stack-sm">
        <h2>Luyện theo nội dung</h2>
        <p class="sub">Sau khi chọn đủ đáp án, bạn sẽ thấy lời giải và liên kết đến mốc tương ứng.</p>
      </div>
      <form id="filters" class="grid2">
        ${field('period', 'Chủ đề', params.get('period'), [['', 'Tất cả chủ đề'], ...active('periods').map(p => [p.id, p.short])], '')}
        ${field('year', 'Năm thi', '', [['', 'Tất cả các năm'], ...years.map(y => [y, y]), ['ref', 'Đề tham khảo 2025'], ['teacher', 'Câu do giáo viên duyệt']], '')}
        ${field('book', 'Bộ sách', localStorage.getItem('skn.book.' + current().id), [['', 'Cả ba bộ'], ...books()], '')}
        ${field(
          'type',
          'Dạng câu hỏi',
          '',
          [
            ['', 'Cả hai phần'],
            ['mcq', 'Nhiều lựa chọn'],
            ['tf', 'Đúng / Sai']
          ],
          ''
        )}
      </form>
      <div class="rowline">
        <div id="match-count" aria-live="polite"></div>
        ${btn('Bắt đầu luyện', 'id="practice"', 'play', 'button primary')}
      </div>
    </section>
    <div class="panel stack-sm">
      <h3>Học theo sách của bạn</h3>
      <p class="sub">Các bộ có nhiều nội dung chung. Chọn bộ sách sẽ hiển thị đúng số bài của bộ đó bên cạnh lời giải. Các câu trước năm 2025 được nối với bài học tương ứng trong chương trình mới.</p>
    </div>
  `;
  let subset = [];
  function filter() {
    const f = Object.fromEntries(new FormData($('#filters')));
    subset = bank.filter(question => matchesFilters(question, f));
    $('#match-count').innerHTML = subset.length
      ? `<strong>${subset.length} câu phù hợp</strong>`
      : `<strong>0 câu phù hợp</strong><p class="sub small">Chưa có câu hỏi nào khớp đồng thời các bộ lọc đang chọn. Hãy đổi lại "Tất cả" ở Chủ đề, Năm thi hoặc Dạng câu hỏi để mở rộng kết quả.</p>`;
    $('#practice').disabled = !subset.length;
  }
  filter();
  $('#filters').addEventListener('change', filter);
  $('#practice').addEventListener('click', () => {
    const book = $('#book').value;
    begin('practice', subset);
    session.book = book;
    saveAttempt();
    paint();
  });
}

// Mở lại bài đã nộp hoặc luyện những câu sai.
function historyMenu(body, results) {
  const missed = wrongList();
  body.innerHTML = `
    <section class="panel rowline">
      <div class="stack-sm">
        <h2>${missed.length} câu cần ôn lại</h2>
        <p class="sub">Danh sách tính theo lần trả lời gần nhất của mỗi câu, gồm cả câu bỏ trống.</p>
      </div>
      ${btn('Ôn lại câu sai', 'id="review" ' + (!missed.length ? 'disabled' : ''), 'reset', 'button primary')}
    </section>
    <section class="panel stack">
      <h2>Lịch sử làm bài</h2>
      <div>
        ${
          results
            .map(
              r => `
                <div class="list-item rowline">
                  <div class="grow">
                    <strong>${names[r.mode]} · ${r.questionIds.length} câu</strong>
                    <p class="small sub">${date(r.createdAt)} · ${new Date(r.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                  ${tag(r.score + '/10', r.score >= 8 ? 'good' : 'warn')}
                  ${btn('Xem kết quả', `data-result="${esc(r.id)}"`, 'right', 'button mini')}
                </div>
              `
            )
            .join('') || empty('Chưa có kết quả', 'Hãy hoàn thành một bài luyện hoặc thi thử.')
        }
      </div>
    </section>
  `;
  $('#review').addEventListener('click', () => begin('review', missed));
}

function source(q, book = '') {
  const refs = Object.entries(q.textbookRefs)
    .filter(([k]) => !book || k === book)
    .map(([k, v]) => `<span>${esc(k === 'CD' ? 'Cánh diều' : k)} · ${esc(v)}</span>`)
    .join('');
  return `
    <div class="stack-sm small sub">
      <div class="cluster">
        ${refs}
      </div>
      <div>
        ${q.sourceUrl && /^https:\/\//.test(q.sourceUrl) ? `<a href="${esc(q.sourceUrl)}" target="_blank" rel="noopener">${esc(q.source)} ↗</a>` : esc(q.source)}
      </div>
    </div>
  `;
}

// Liên kết lời giải với nguồn đề và mốc lịch sử.
function feedback(q, a, book = '') {
  return `
    <section class="notice stack-sm ${perfect(q, a) ? '' : 'problem'}">
      <strong>${perfect(q, a) ? 'Chính xác' : 'Cần xem lại'} · ${score(q, a)}/${full(q)} điểm</strong>
      <span>Bạn chọn <b>${answerText(q, a)}</b> · Đáp án <b>${answerText(q, q.answer)}</b></span>
      <p>${esc(q.explanation)}</p>
      ${source(q, book)}
      <div>
        ${link(href('student-timeline') + '?event=' + encodeURIComponent(q.relatedEventId), 'Xem mốc này trên Trục thời gian', 'arrow', 'text-link')}
      </div>
    </section>
  `;
}

// Tạo lựa chọn cho câu đơn hoặc nhóm đúng sai.
function task(q, a, disabled = false) {
  const option = (value, text, checked, sub = '') => {
    const id = `ans-${q.id}-${sub}-${value}`;
    return `
      <label class="choice" for="${id}"><input id="${id}" type="radio" name="ans-${q.id}-${sub}" data-answer="${sub}" value="${value}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''}><span>${esc(text)}</span>
      </label>
    `;
  };
  const bodyHtml = `
      ${q.passage ? `<blockquote class="reading"><p>${esc(q.passage)}</p><cite>${esc(q.citation)}</cite></blockquote>` : ''}
      <fieldset class="stack">
        <legend>${esc(q.question)}</legend>
        ${
          q.type === 'mcq'
            ? `<div class="stack-sm">${q.options.map((o, i) => option(i, 'ABCD'[i] + '. ' + o, a === i)).join('')}</div>`
            : q.options
                .map(
                  (o, i) =>
                    `
                      <fieldset class="statement">
                        <legend>${'abcd'[i]}) ${esc(o)}</legend>
                        <div class="actions">
                          ${option(1, 'Đúng', a?.[i] === true, i)}
                          ${option(0, 'Sai', a?.[i] === false, i)}
                        </div>
                      </fieldset>
                    `
                )
                .join('')
        }
      </fieldset>
  `;
  return q.passage
    ? `<div class="passage-split">${bodyHtml}</div>`
    : `<div class="stack">${bodyHtml}</div>`;
}

// Báo trạng thái đã làm và đánh dấu cho cả người dùng trình đọc màn hình.
function questionButton({ q, i }, index) {
  const done = answered(q, session.answers[q.id]);
  const flagged = session.flags.includes(q.id);
  const label = ['Câu ' + (i + 1), done && 'đã làm', flagged && 'đánh dấu'].filter(Boolean).join(', ');
  const classes = [done && 'answered', flagged && 'flagged'].filter(Boolean).join(' ');
  const current = session.index === i ? 'step' : 'false';
  return `
    <button type="button" data-idx="${i}" aria-label="${label}" aria-current="${current}" class="${classes}">${index + 1}</button>
  `;
}

function navGrid() {
  const indexed = questions.map((q, i) => ({ q, i }));
  return ['mcq', 'tf']
    .map(type => {
      const rows = indexed.filter(item => item.q.type === type);
      if (!rows.length) return '';
      const title = type === 'mcq' ? 'Phần I · Lựa chọn' : 'Phần II · Đúng / Sai';
      return `
        <section class="stack-sm">
          <strong class="small">${title}</strong>
          <div class="question-grid">${rows.map(questionButton).join('')}</div>
        </section>
      `;
    })
    .join('');
}

function completed() {
  return questions.filter(q => answered(q, session.answers[q.id])).length;
}

function paint() {
  const i = session.index,
    q = questions[i],
    a = session.answers[q.id];
  const reveal = session.mode !== 'exam' && answered(q, a);
  const flagged = session.flags.includes(q.id);
  $('#question').innerHTML = `
    <header class="rowline">
      <div class="eyebrow">
        ${q.type === 'mcq' ? 'Phần I' : 'Phần II'} · Câu ${questions.slice(0, i + 1).filter(x => x.type === q.type).length}
      </div>
      ${btn(flagged ? 'Đã đánh dấu' : 'Đánh dấu', `id="flag" aria-pressed="${flagged}"`, 'pin', 'button mini')}
    </header>
    <small class="sub">${esc(q.source)}</small>
    ${task(q, a, reveal)}
    ${reveal ? feedback(q, a, session.book) : ''}
    <div class="rowline">
      ${btn('Câu trước', 'id="previous" ' + (i === 0 ? 'disabled' : ''), 'left')}
      ${i === questions.length - 1 ? btn('Nộp bài', 'data-finish', 'send', 'button primary') : btn('Câu tiếp theo', 'id="next"', 'arrow', 'button primary')}
    </div>
  `;
  $('#numbers').innerHTML = navGrid();
  $('#progress-text').textContent = completed() + ' / ' + questions.length + ' câu';
  $('#progress').value = completed();
}

// Tính thời gian còn lại từ hạn nộp, kể cả sau khi tải lại.
function tick() {
  if (!session?.end || locked) return;
  const left = Math.max(0, Math.ceil((session.end - Date.now()) / 1000));
  const clock = $('#timer');
  if (!left) {
    $('dialog[open]')?.close();
    finish();
    return;
  }
  if (!clock) return;
  clock.textContent = pad(Math.floor(left / 60)) + ':' + pad(left % 60);
  if (left < 5 * 60) clock.classList.add('red');
}

function updateProctorBar() {
  const bar = $('#proctor-bar');
  if (!bar || !session?.monitor) return;
  const n = session.tabLeaves || 0;
  bar.classList.toggle('warn', n > 0);
  bar.textContent = n
    ? `Cảnh báo giám sát (kiểu Azota): Bạn đã rời màn hình thi ${n} lần.`
    : 'Giám sát rời tab đang bật · Chưa rời màn hình thi.';
}

let proctorBound = false;
function bindProctor() {
  if (proctorBound) return;
  proctorBound = true;
  document.addEventListener('visibilitychange', () => {
    if (!session || locked || !session.monitor || !$('#question')) return;
    if (document.hidden) {
      session.tabLeaves = (session.tabLeaves || 0) + 1;
      saveAttempt();
    } else {
      updateProctorBar();
      if (session.tabLeaves > 0)
        toast(`Cảnh báo giám sát: Bạn vừa rời màn hình thi (tổng ${session.tabLeaves} lần).`);
    }
  });
}

// Kết nối các nút điều hướng và trả lời câu hỏi.
function run() {
  locked = false;
  clearInterval(timer);
  bindProctor();
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Lịch sử · THPT', session.title || (session.mode === 'exam' ? 'Thi thử · Mã 0801' : names[session.mode]), '', session.end ? '<div class="clock flex">' + icon('clock') + '<time id="timer" role="timer"></time></div>' : '')}
      ${session.monitor ? '<div id="proctor-bar" class="proctor-bar" role="status" aria-live="polite"></div>' : ''}
      <div class="exam-layout">
        <article id="question" class="panel stack"></article>
        <aside class="panel stack answer-map">
          <div class="rowline">
            <strong>Tiến độ</strong>
            <small id="progress-text"></small>
          </div>
          <progress id="progress" max="${questions.length}" value="0"></progress>
          <div id="numbers" class="stack"></div>
          <div class="cluster small sub">
            <span>● Đã làm</span>
            <span>○ Chưa làm</span>
            <span class="bronze">◆ Đánh dấu</span>
          </div>
          ${btn('Nộp bài', 'data-finish', 'send', 'button primary')}
          ${btn('Lưu và trở về', 'id="pause"', 'left', 'text-link')}
        </aside>
      </div>
    </div>
  `;
  if (session.end) main.classList.add('timed-exam');
  updateProctorBar();
  paint();
  if (session.end) {
    timer = setInterval(tick, 500);
    tick();
  }
}

function confirmFinish() {
  const d = modal(
    'Nộp bài?',
    `
      <p>Bạn đã trả lời đủ ${completed()}/${questions.length} câu và đánh dấu ${session.flags.length} câu. Sau khi nộp, bạn có thể xem lời giải.</p>
      <div class="actions">
        ${btn('Làm tiếp', 'data-close')}
        ${btn('Xác nhận nộp', 'id="yes"', 'check', 'button primary')}
      </div>
    `
  );
  $('#yes', d).addEventListener('click', () => {
    d.close();
    finish();
  });
}

// Khóa lượt nộp, chấm điểm và ghi kết quả.
async function finish() {
  if (locked) return;
  locked = true;
  clearInterval(timer);
  main.classList.remove('timed-exam');
  try {
    let result = db.quizResults.find(r => r.token === session.token);
    if (!result)
      result = await save('quizResults', {
        token: session.token,
        questionIds: session.ids,
        userId: current().id,
        answers: session.answers,
        mode: session.mode,
        examLabel: session.title || '',
        tabLeaves: session.monitor ? session.tabLeaves || 0 : undefined,
        score: grade(questions, session.answers),
        duration: Math.round((Math.min(Date.now(), session.end || Date.now()) - session.started) / 1000)
      });
    localStorage.removeItem(key);
    session = null;
    report(result);
  } catch (err) {
    main.innerHTML = `
      <div class="wrap within">
        <h1>Bài làm đã khóa</h1>
        ${empty('Chưa lưu được kết quả', err.message, btn('Thử lại', 'id="retry-save"'))}
      </div>
    `;
    $('#retry-save').addEventListener('click', () => {
      locked = false;
      finish();
    });
  }
}

// Tách kết quả theo chủ đề và hiển thị lời giải.
function report(r) {
  const list = r.questionIds.map(id => byId('quizQuestions', id)).filter(Boolean);
  const groups = active('periods').map(p => {
    const rows = list.filter(q => q.periodId === p.id);
    return [p.short, rows.length ? Math.round(grade(rows, r.answers) * 10) : null];
  });
  const strong = groups.filter(([, n]) => n !== null && n >= 75).map(([t]) => t);
  const weak = groups.filter(([, n]) => n !== null && n < 75).map(([t]) => t);
  const proctorSummary =
    typeof r.tabLeaves === 'number'
      ? r.tabLeaves === 0
        ? ' · Không rời tab'
        : ` · Rời tab ${r.tabLeaves} lần`
      : '';
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Kết quả · ' + (r.examLabel || names[r.mode]), 'Bạn đạt ' + r.score + '/10 điểm', date(r.createdAt) + ' · ' + list.filter(q => perfect(q, r.answers[q.id])).length + ' / ' + list.length + ' câu đúng trọn vẹn' + proctorSummary, tabs('history'))}
      <div class="stack-lg">
        <section class="panel grid2">
          <div class="stack">
            <h2>Phân tích theo chủ đề</h2>
            ${bars(
              groups.filter(([, n]) => n !== null),
              'Tỉ lệ điểm đạt được'
            )}
            <small class="sub">Chỉ hiển thị chủ đề có câu hỏi trong lượt làm bài này.</small>
          </div>
          <div class="stack">
            <div class="inset stack-sm">
              <h3>Điểm mạnh</h3>
              <p>${esc(strong.join(' · ') || 'Chưa có chủ đề đạt 75% số điểm.')}</p>
            </div>
            <div class="notice stack-sm">
              <h3>Nên ôn thêm</h3>
              <p>${esc(weak.join(' · ') || 'Bạn đã đạt ít nhất 75% ở các chủ đề có trong bài.')}</p>
            </div>
            <div>
              ${btn('Ôn các câu sai', 'data-tab="history"', 'reset', 'button primary')}
            </div>
          </div>
        </section>
        <section class="panel stack">
          <h2>Đáp án và lời giải</h2>
          <div>
            ${list
            .map(
              q => `
                <details class="list-item review-row">
                  <summary>${tag(perfect(q, r.answers[q.id]) ? 'Đúng' : 'Xem lại', perfect(q, r.answers[q.id]) ? 'good' : 'warn')} ${esc(q.source)}</summary>
                  <div class="stack">
                    ${task(q, r.answers[q.id], true)}
                    ${feedback(q, r.answers[q.id])}
                  </div>
                </details>
              `
            )
            .join('')}
          </div>
        </section>
      </div>
    </div>
  `;
  window.scrollTo(0, 0);
}

// Khôi phục lượt đang làm và kiểm tra hết giờ.
function resume() {
  session = JSON.parse(localStorage.getItem(key) || 'null');
  if (!session) return false;
  questions = session.ids.map(id => byId('quizQuestions', id)).filter(Boolean);
  if (questions.length !== session.ids.length) {
    localStorage.removeItem(key);
    return false;
  }
  if (session.end && session.end <= Date.now()) {
    run();
    return true;
  }
  if (params.get('paused') !== '1') {
    run();
    return true;
  }
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Phiên học', 'Bài đang làm', 'Bạn đã trả lời ' + completed() + '/' + questions.length + ' câu. ' + (session.end ? 'Đồng hồ vẫn đang chạy.' : ''))}
      <div class="actions">
        ${btn('Tiếp tục', 'id="resume"', 'play', 'button primary')}
        ${btn('Nộp bài', 'data-finish', 'send')}
      </div>
    </div>
  `;
  if (session.end) {
    const counter = document.createElement('time');
    counter.id = 'timer';
    counter.className = 'clock';
    counter.setAttribute('role', 'timer');
    $('main .actions').before(counter);
    timer = setInterval(tick, 500);
    tick();
  }
  $('#resume')?.addEventListener('click', () => {
    history.replaceState({}, '', '?mode=' + session.mode);
    run();
  });
  return true;
}

export function render() {
  key = 'skn.attempt.' + current().id;
  const ids = new Set(events().map(e => e.id));
  bank = active('quizQuestions').filter(q => ids.has(q.relatedEventId));
  on(main, 'click', '[data-tab]', el => {
    menu(el.dataset.tab);
    window.scrollTo(0, 0);
  });
  on(main, 'click', '[data-result]', el => report(byId('quizResults', el.dataset.result)));
  on(main, 'click', '[data-finish]', confirmFinish);
  on(main, 'click', '#pause', () => {
    saveAttempt();
    location.assign('?paused=1');
  });
  on(main, 'click', '#previous,#next,[data-idx]', el => {
    session.index =
      el.dataset.idx !== undefined
        ? Number(el.dataset.idx)
        : session.index + (el.id === 'next' ? 1 : -1);
    saveAttempt();
    paint();
    $('#question').scrollIntoView({ block: 'start' });
  });
  on(main, 'click', '#flag', () => {
    const id = questions[session.index].id;
    session.flags = session.flags.includes(id)
      ? session.flags.filter(v => v !== id)
      : [...session.flags, id];
    saveAttempt();
    paint();
  });
  on(main, 'change', '[data-answer]', el => {
    if (!session || locked) return;
    if (session.end && Date.now() >= session.end) {
      tick();
      return;
    }
    const q = questions[session.index];
    if (q.type === 'tf') {
      const answers = (session.answers[q.id] ||= Array(4).fill(null));
      answers[Number(el.dataset.answer)] = el.value === '1';
    } else session.answers[q.id] = Number(el.value);
    saveAttempt();
    const focus = el.id;
    paint();
    document.getElementById(focus)?.focus({ preventScroll: true });
  });
  if (!resume())
    menu(['practice', 'history'].includes(params.get('mode')) ? params.get('mode') : 'exam');
}
