// Đọc thử trục, xem ảnh và làm câu hỏi mẫu.
import { active, byId } from '../api.js';
import { role } from '../auth.js';
import {
  $,
  $$,
  esc,
  main,
  params,
  href,
  link,
  btn,
  photo,
  credit,
  events,
  on,
  empty,
  heading
} from '../ui.js';
import { gallery, showPhoto } from './gallery.js';
import { milestoneDate } from './dates.js';

export function render() {
  const all = events().sort((a, b) => a.date.localeCompare(b.date));
  let period = params.get('period') || '';
  let selected =
    all.find(e => e.id === params.get('event')) ||
    all.find(e => e.periodId === period) ||
    all.find(e => e.id === 'e16') ||
    all[0];
  const test = active('quizQuestions').find(q => q.id === 'q25-I-01');
  main.innerHTML = `
    <div class="wrap within stack-lg">
      ${heading('Không gian mở', 'Khám phá trục thời gian', 'Chọn một chủ đề rồi mở từng mốc để đọc câu chuyện đằng sau bức ảnh.')}
      <nav class="cluster" id="periods" aria-label="Chủ đề">
        ${[['', 'Tất cả'], ...active('periods').map(p => [p.id, p.short])].map(([id, title]) => btn(title, `data-period="${esc(id)}"`, '', 'pill')).join('')}
      </nav>
      <section class="split">
        <div class="preview-list" aria-label="Dòng thời gian"></div>
        <article class="panel stack preview-detail"></article>
      </section>
      <section id="gallery" class="block-section divider stack-lg"></section>
      <section id="quiz" class="panel grid2">
        <div class="stack">
          <div class="eyebrow">Ôn thi tốt nghiệp THPT</div>
          <h2>Thử sức với một câu hỏi</h2>
          <p class="sub">Đăng nhập bằng tài khoản học sinh để làm trọn đề, lưu kết quả và luyện lại câu sai.</p>
          <div>
            ${link(role() === 'student' ? href('student-quiz') : href('login') + '?next=student-quiz', 'Vào phòng thi', 'arrow', 'button primary')}
          </div>
        </div>
        <div id="sample" class="stack-sm">
          ${test ? `<small class="red">${esc(test.source)}</small><strong>${esc(test.question)}</strong>${test.options.map((o, i) => btn('ABCD'[i] + '. ' + o, `data-sample="${i}"`)).join('')}<p role="status" class="sub small"></p>` : ''}
        </div>
      </section>
    </div>
  `;
  function draw() {
    const list = all.filter(e => !period || period === e.periodId);
    $$('#periods button').forEach(b =>
      b.setAttribute('aria-pressed', String(period === b.dataset.period))
    );
    $('.preview-list').innerHTML = list
      .map(
        e =>
          `
            <button type="button" class="preview-row" data-event="${esc(e.id)}" aria-pressed="${selected === e}"><span>${e.year}</span>
            ${esc(e.title)}</button>
          `
      )
      .join('');
    const e = selected;
    $('.preview-detail').innerHTML =
      e && list.length
        ? `
          <button class="frame" data-open aria-label="Xem ảnh lớn">${photo(e.image, true)}</button>
          <div class="stack-sm">
            <div class="eyebrow">
              ${milestoneDate(e.date)}
            </div>
            <h2>${esc(e.title)}</h2>
            <p>${esc(e.summary)}</p>
            <p>${esc(e.detail)}</p>
            <p class="notice">${esc(e.meaning)}</p>
            ${credit(e.image)}
            ${e.photoNote ? '<small class="sub">' + esc(e.photoNote) + '</small>' : ''}
          </div>
          <div>
            ${link(role() === 'student' ? href('student-timeline') + '?event=' + e.id : href('login') + '?next=' + encodeURIComponent('student-timeline?event=' + e.id), 'Học trên trục thời gian', 'arrow', 'text-link')}
          </div>
        `
        : empty('Chưa có mốc cho chủ đề này');
    const target = $('.preview-row[aria-pressed=true]');
    if (target) $('.preview-list').scrollTop = target.offsetTop - 80;
  }
  draw();
  on(main, 'click', '[data-period]', b => {
    period = b.dataset.period;
    selected = all.find(e => !period || e.periodId === period);
    draw();
  });
  on(main, 'click', '[data-event]', b => {
    selected = byId('events', b.dataset.event);
    draw();
    if (innerWidth < 1021) $('.preview-detail').scrollIntoView({ block: 'start' });
  });
  on(main, 'click', '[data-open]', () => showPhoto([selected.image]));
  on(main, 'click', '[data-sample]', b => {
    $$('#sample button').forEach(a => a.setAttribute('aria-pressed', String(a === b)));
    $('#sample p').textContent =
      (Number(b.dataset.sample) === test.answer ? 'Chính xác. ' : 'Chưa đúng. ') + test.explanation;
  });
  gallery($('#gallery'));
}
