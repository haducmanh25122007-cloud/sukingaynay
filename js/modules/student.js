// Tổng hợp tiến độ, điểm thi và bài cần nộp của học sinh.
import { active, db } from '../api.js';
import { current } from '../auth.js';
import { esc, main, href, date, link, photo, icon, events, empty, heading, tag, today } from '../ui.js';
import { kpis, bars, ring } from './charts.js';

export function render() {
  const me = current(),
    learned = me.learned || [],
    list = events();
  const complete = list.filter(e => learned.includes(e.id));
  const pct = rows =>
    rows.length ? Math.round((100 * rows.filter(e => learned.includes(e.id)).length) / rows.length) : 0;
  const results = db.quizResults
    .filter(r => r.userId === me.id && r.mode === 'exam')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const tasks = active('assignments')
    .filter(
      a =>
        a.className === me.className &&
        !db.submissions.some(s => s.assignmentId === a.id && s.userId === me.id && s.status !== 'draft')
    )
    .sort((a, b) => a.due.localeCompare(b.due));
  const next =
    list.find(e => !learned.includes(e.id) && e.periodId === 'p3' && e.grade === 12) ||
    list.find(e => !learned.includes(e.id)) ||
    list[0];
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Góc học tập · ' + (me.className || 'Tự học'), 'Chào ' + me.name.split(' ').at(-1) + '!', 'Theo dõi tiến độ và tiếp tục bài học của bạn.', link(href('student-quiz'), 'Ôn thi THPT', 'arrow', 'button primary'))}
      <div class="stack-lg">
        ${kpis([
          ['Mốc đã học', complete.length + '/' + list.length, 'timeline'],
          ['Điểm gần nhất', results.length ? results[0].score + '/10' : '—', 'award'],
          ['Lượt thi thử', results.length, 'quiz'],
          ['Bài cần nộp', tasks.length, 'file']
        ])}
        <div class="dash-grid">
          <div class="stack">
            ${
              next
                ? `
                  <section class="lesson-banner">
                    ${photo(next.image, true)}
                    <div>
                      <div class="eyebrow">Gợi ý tiếp theo</div>
                      <h2>${esc(next.title)}</h2>
                      <p>${esc(next.summary)}</p>
                      ${link(href('student-timeline') + '?event=' + next.id, 'Mở mốc thời gian', 'arrow', 'button primary')}
                    </div>
                  </section>
                `
                : ''
            }
            <section class="panel stack">
              <header class="rowline">
                <h2>Bài tập cần nộp</h2>
                ${link(href('student-submission'), 'Tất cả bài tập', 'arrow', 'text-link')}
              </header>
              <div>
                ${
                  tasks
                    .slice(0, 3)
                    .map(
                      a =>
                        `
                          <a class="rowline list-item task" href="${href('student-submission')}?assignment=${a.id}">
                          <div class="grow">
                            <strong>${esc(a.title)}</strong>
                            <div class="small sub">
                              Hạn nộp · ${date(a.due)}
                            </div>
                          </div>
                          ${tag(a.due < today() ? 'Đã quá hạn' : 'Chưa nộp', a.due < today() ? 'bad' : 'warn')}
                          ${icon('right')}</a>
                        `
                    )
                    .join('') || empty('Đã hoàn thành bài tập', 'Bạn đã nộp hết bài hiện có.')
                }
              </div>
            </section>
          </div>
          <div class="stack">
            <section class="panel stack">
              <header class="rowline">
                <h2>Tiến độ học tập</h2>
                ${tag(active('periods').length + ' chủ đề')}
              </header>
              <div class="flex">
                ${ring(pct(list))}
                <p class="sub small grow">Đã học <strong>${complete.length}</strong> trên ${list.length} mốc. Hãy đánh dấu sau khi đọc để cập nhật tiến độ.</p>
              </div>
              ${bars(
                active('periods').map(p => [p.short, pct(list.filter(e => e.periodId === p.id))]),
                'Tiến độ theo chủ đề'
              )}
              ${link(href('student-causality'), 'Khám phá sơ đồ nhân quả', 'graph')}
            </section>
          </div>
          <section class="panel stack recent-scores">
            <header class="rowline">
              <h2>Điểm thi thử</h2>
              ${link(href('student-quiz') + '?mode=history', 'Lịch sử làm bài', 'arrow', 'text-link')}
            </header>
            <div class="scores">
              ${
                results
                  .slice(0, 3)
                  .map(
                    r =>
                      `<div class="rowline"><span class="sub">${date(r.createdAt)}</span><strong>${r.score}/10</strong></div>`
                  )
                  .join('') || '<p>Chưa có bài thi thử.</p>'
              }
            </div>
          </section>
        </div>
      </div>
    </div>
  `;
}
