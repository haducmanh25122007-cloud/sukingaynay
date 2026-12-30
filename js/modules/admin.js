// Thống kê tài khoản, học liệu và hoạt động gần đây.
import { main, href, esc, heading, link, empty, tag, date, events, table } from '../ui.js';
import { roles } from '../auth.js';
import { db, active, byId, isRemote, usingFallback } from '../api.js';
import { kpis, bars, ring } from './charts.js';

export const roleOptions = Object.entries(roles).filter(([r]) => r !== 'visitor');
export const connection = () =>
  isRemote() ? 'API trực tuyến' : usingFallback() ? 'Dữ liệu dự phòng' : 'Bộ nhớ trình duyệt';

export function render() {
  const list = active('users'),
    graded = db.submissions.filter(s => s.status === 'graded').length;
  const questions = active('quizQuestions');
  const counts = active('periods').map(period => [
    period.short,
    questions.filter(question => question.periodId === period.id).length
  ]);
  const log = JSON.parse(localStorage.getItem('skn.log') || '[]').slice(0, 6);
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Quản trị hệ thống', 'Tổng quan quản trị', 'Nguồn hiện tại · ' + connection(), link(href('admin-config'), 'Cấu hình hệ thống', 'settings', 'button primary'))}
      <div class="stack-lg">
        ${kpis([
          ['Tài khoản hoạt động', list.length, 'users'],
          ['Sự kiện', events().length, 'timeline'],
          ['Ngân hàng đề', questions.length, 'quiz'],
          ['Bài nộp', db.submissions.length, 'file']
        ])}
        <div class="grid2">
          <section class="panel stack">
            <div class="rowline">
              <h2>Phân bố vai trò</h2>
              ${link(href('admin-user-management'), 'Quản lý', 'arrow', 'text-link')}
            </div>
            ${bars(
              roleOptions.map(([k, v]) => [v, list.filter(u => u.role === k).length]),
              'Tài khoản theo vai trò',
              list.length,
              ' người'
            )}
            <div class="flex inset">
              ${ring(Math.round((100 * graded) / Math.max(1, db.submissions.length)))}
              <div class="grow stack-sm">
                <h3>Tiến độ chấm bài</h3>
                <p class="sub small">Đã trả điểm cho ${graded}/${db.submissions.length} bài nộp.</p>
              </div>
            </div>
          </section>
          <section class="panel stack">
            <div class="rowline">
              <h2>Kho học liệu</h2>
              ${tag(active('periods').length + ' chủ đề')}
            </div>
            ${bars(counts, 'Số câu mỗi chủ đề', Math.max(1, ...counts.map(([, count]) => count)), ' câu')}
            <div class="rowline small">
              <span>${active('timelines').length} trục thời gian</span>
              <span>${active('causalityLinks').length} liên kết nhân quả</span>
            </div>
          </section>
        </div>
        <section class="panel stack">
          <header class="rowline">
            <h2>Hoạt động trên thiết bị</h2>
            <small class="sub">6 thao tác gần đây</small>
          </header>
          ${
            log.length
              ? table(
                  ['Thời gian', 'Tài khoản', 'Hoạt động', 'Nội dung'],
                  log.map(r => [
                    date(r.date) + ' · ' + new Date(r.date).toLocaleTimeString('vi-VN'),
                    esc(byId('users', r.user)?.name || 'Khách'),
                    esc(r.action),
                    esc(r.label)
                  ])
                )
              : empty(
                  'Chưa có thao tác',
                  'Các lần đăng nhập và lưu thay đổi trên thiết bị sẽ được ghi tại đây.'
                )
          }
        </section>
      </div>
    </div>
  `;
}
