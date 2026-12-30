// Tổng quan học liệu và các bài đang chờ chấm.
import { main, href, esc, heading, link, empty, icon, tag, date, events } from '../ui.js';
import { current } from '../auth.js';
import { db, active, byId } from '../api.js';
import { kpis, bars } from './charts.js';

export function render() {
  const me = current(),
    tasks = active('assignments').filter(a => a.teacherId === me.id);
  const pending = db.submissions.filter(
    s => s.status === 'submitted' && tasks.some(a => a.id === s.assignmentId)
  );
  const actions = [
    ['teacher-event-manage', 'Quản lý sự kiện', 'calendar'],
    ['teacher-timeline-build', 'Dựng trục thời gian', 'timeline'],
    ['teacher-causality-build', 'Nối quan hệ', 'graph'],
    ['teacher-assignment', 'Giao và chấm bài', 'quiz']
  ];
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Không gian giảng dạy', 'Phòng giáo viên', me.name + ' · Lớp ' + (me.className || 'chưa phân công'), link(href('teacher-assignment') + '?new=1', 'Giao bài mới', 'plus', 'button primary'))}
      <div class="stack-lg">
        ${kpis([
          ['Sự kiện', events().length, 'calendar'],
          ['Trục thời gian', active('timelines').length, 'timeline'],
          ['Bài đã giao', tasks.length, 'file'],
          ['Chờ chấm', pending.length, 'quiz']
        ])}
        <div class="dash-grid">
          <section class="panel stack">
            <header class="rowline">
              <h2>Bài nộp chờ chấm</h2>
              ${link(href('teacher-assignment') + '?tab=grade', 'Xem tất cả', 'arrow', 'text-link')}
            </header>
            <div>
              ${
                pending
                  .map(
                    s => `
                      <a class="task list-item rowline" href="${href('teacher-assignment')}?grade=${s.id}">
                      <div class="grow">
                        <strong>${esc(byId('users', s.userId)?.name)}</strong>
                        <p class="sub small">${esc(byId('assignments', s.assignmentId)?.title)}</p>
                      </div>
                      ${tag(date(s.submittedAt))}
                      ${icon('right')}</a>
                    `
                  )
                  .join('') || empty('Đã chấm hết bài', 'Chưa có bài nộp mới.')
              }
            </div>
            <h3>Thao tác nhanh</h3>
            <div class="grid2 quick-links">
              ${actions.map(([n, t, i]) => link(href(n), t, i)).join('')}
            </div>
          </section>
          <section class="panel stack">
            <h2>Học liệu theo chủ đề</h2>
            ${bars(
              active('periods').map(p => [p.short, events().filter(e => e.periodId === p.id).length]),
              'Số mốc theo chủ đề',
              Math.max(
                1,
                ...active('periods').map(p => events().filter(e => e.periodId === p.id).length)
              ),
              ' mốc'
            )}
            ${link(href('teacher-event-manage'), 'Xem kho sự kiện', 'arrow', 'text-link')}
          </section>
        </div>
      </div>
    </div>
  `;
}
