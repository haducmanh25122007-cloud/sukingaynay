// Các màn hình tài khoản, thông báo và lỗi điều hướng.
import {
  db,
  save,
  active,
  byId,
  restore,
  simulation,
  setSimulation,
  isRemote,
  usingFallback
} from '../api.js';
import {
  current,
  role,
  roles,
  dashboard,
  logout,
  matches,
  passwordFields,
  findEmail
} from '../auth.js';
import {
  $,
  main,
  page,
  href,
  go,
  esc,
  heading,
  btn,
  link,
  icon,
  field,
  submit,
  formAction,
  empty,
  modal,
  toast,
  theme,
  on,
  tag,
  date,
  books
} from '../ui.js';
import { access, email, password, loginLink, redirect } from './access.js';

// Xử lý đăng nhập nhanh hoặc đăng nhập bằng email.
function signIn() {
  access(
    'Đăng nhập',
    'Chọn một vai trò để trải nghiệm hoặc dùng tài khoản đã đăng ký.',
    `
      <section class="stack-sm">
        <strong>Đăng nhập nhanh</strong>
        <div class="quick grid2">
          ${[
            ['visitor', 'compass'],
            ['student', 'school'],
            ['teacher', 'users'],
            ['admin', 'shield']
          ]
            .map(([r, i]) => btn(roles[r], `data-role="${r}"`, i))
            .join('')}
        </div>
      </section>
      <div class="or">hoặc đăng nhập bằng email</div>
      <form class="stack-sm">
        ${email()}
        ${password()}
        <div class="rowline">
          <span class="small sub">Tài khoản thực hành</span>
          ${link(href('forgot-password'), 'Quên mật khẩu?', '', 'text-link')}
        </div>
        ${submit('Đăng nhập', 'arrow')}
      </form>
      <p class="centered text-center small">Chưa có tài khoản? ${link(href('register'), 'Đăng ký học sinh', '', 'text-link')}</p>
    `
  );
  on(main, 'click', '[data-role]', b => {
    if (b.dataset.role === 'visitor') {
      logout();
      go('visitor-preview');
      return;
    }
    const u = active('users').find(
      u =>
        u.role === b.dataset.role &&
        ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9'].includes(u.id)
    );
    if (!u) return toast('Không có tài khoản mẫu đang hoạt động cho vai trò này.');
    redirect(u);
  });
  formAction($('form'), async v => {
    const u = findEmail(v.email);
    if (!u || !(await matches(u, v.password))) throw Error('Email hoặc mật khẩu chưa đúng.');
    redirect(u);
  });
}

// Kiểm tra mã xác nhận mô phỏng có thời hạn.
function forgot() {
  access(
    'Quên mật khẩu',
    'Nhập email tài khoản thực hành. Mã xác nhận mô phỏng chỉ hiển thị trên trình duyệt này.',
    `<form class="stack">${email()}${submit('Tạo mã xác nhận', 'send')}</form><p>Quay lại ${loginLink}</p>`
  );
  formAction($('form'), v => {
    const user = findEmail(v.email);
    if (!user || user.status !== 'active') throw Error('Không tìm thấy tài khoản đang hoạt động.');
    const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    const expires = Date.now() + 5 * 60000;
    const dialog = modal(
      'Đặt lại mật khẩu',
      `
        <p class="notice">Mã mô phỏng <strong>${code}</strong> có hiệu lực 5 phút. Không gửi email thật.</p>
        <form class="stack">
          ${field('code', 'Mã xác nhận', '', 'text', 'required pattern="[0-9]{6}" inputmode="numeric"')}
          ${password('Mật khẩu mới', 'replacement', 'new-password')}
          ${submit('Lưu mật khẩu')}
        </form>
      `
    );
    formAction($('form', dialog), async a => {
      if (a.code !== code || Date.now() > expires) throw Error('Mã không đúng hoặc đã hết hạn.');
      if (a.replacement.length < 8) throw Error('Mật khẩu cần ít nhất 8 ký tự.');
      await save('users', await passwordFields(a.replacement), user.id);
      dialog.close();
      logout();
      go('login');
    });
  });
}

// Cập nhật thông tin cá nhân và đổi mật khẩu.
function profile() {
  const u = current();
  main.innerHTML = `
    <div class="wrap within narrow">
      ${heading('Tài khoản', 'Hồ sơ cá nhân', 'Quản lý thông tin hiển thị trong lớp học.')}
      <section class="panel stack">
        <header class="flex">
          <span class="avatar">${esc(u.name.slice(0, 1))}</span>
          <div>
            <h2>${esc(u.name)}</h2>
            <p class="sub">${roles[u.role]} ${u.className ? ' · ' + esc(u.className) : ''}</p>
          </div>
        </header>
        <form class="stack">
          ${field('name', 'Họ và tên', u.name, 'text', 'required minlength="2" maxlength="65"')}
          ${field('email', 'Email', u.email, 'email', 'required maxlength="130"')}
          <div class="actions">
            ${submit()}
            ${btn('Đổi mật khẩu', 'id="change"', 'settings')}
          </div>
        </form>
      </section>
    </div>
  `;
  formAction($('form'), async v => {
    if (v.name.length < 2) throw Error('Họ và tên quá ngắn.');
    await save('users', v, u.id);
    $('h2').textContent = v.name;
    toast('Đã lưu hồ sơ.');
  });
  $('#change').addEventListener('click', () => {
    const d = modal(
      'Đổi mật khẩu',
      `
        <form class="stack">
          ${password('Mật khẩu hiện tại')}
          ${password('Mật khẩu mới', 'next', 'new-password')}
          ${submit()}
        </form>
      `
    );
    formAction($('form', d), async v => {
      if (!(await matches(current(), v.password))) throw Error('Mật khẩu hiện tại chưa đúng.');
      if (v.next.length < 8) throw Error('Mật khẩu mới quá ngắn.');
      await save('users', await passwordFields(v.next), u.id);
      d.close();
      toast('Đã đổi mật khẩu.');
    });
  });
}

export function resetDialog() {
  const d = modal(
    'Khôi phục dữ liệu mẫu?',
    `
      <p>Dữ liệu học tập, tài khoản tự tạo, bài nộp và bản nháp trên trình duyệt này sẽ được thay bằng dữ liệu mẫu. Thao tác không thay đổi máy chủ từ xa.</p>
      <div class="actions">
        ${btn('Hủy', 'data-close')}
        ${btn('Khôi phục', 'id="reset-yes"', 'reset', 'button primary')}
      </div>
    `
  );
  $('#reset-yes', d).addEventListener('click', async () => {
    try {
      await restore();
      logout();
      go('login');
    } catch (err) {
      $('.dialog-body', d).append(err.message);
    }
  });
}

// Lưu giao diện, bộ sách mặc định và trạng thái mô phỏng.
function settings() {
  const key = 'skn.book.' + (current()?.id || 'visitor');
  main.innerHTML = `
    <div class="wrap within narrow">
      ${heading('Tùy chọn', 'Cài đặt', 'Giao diện và tùy chọn được ghi nhớ trên thiết bị này.')}
      <form class="panel stack">
        ${field('theme-mode', 'Giao diện', document.documentElement.dataset.theme, [
          ['light', 'Sáng · Giấy ấm'],
          ['dark', 'Tối · Sơn mài']
        ])}
        ${field('book-choice', 'Bộ sách mặc định', localStorage.getItem(key), [['', 'Tất cả bộ sách'], ...books()], '')}
        ${field('simulation', 'Mô phỏng dữ liệu', simulation(), [
          ['normal', 'Bình thường'],
          ['loading', 'Đang tải · 1,8 giây'],
          ['empty', 'Danh sách rỗng'],
          ['error', 'Lỗi kết nối']
        ])}
        <p class="notice">Mô phỏng áp dụng khi mở trang tiếp theo. Bạn có thể quay lại Cài đặt hoặc dùng nút Thử lại để tắt.</p>
        <div class="actions">
          ${submit('Lưu cài đặt')}
          ${link(href(dashboard()), 'Về trang chính', 'arrow')}
        </div>
      </form>
      <section class="panel stack-sm">
        <h2>Dữ liệu thực hành</h2>
        <p class="sub">${isRemote() ? 'Đang kết nối API từ xa.' : usingFallback() ? 'API không khả dụng. Đã chuyển qua bộ nhớ trình duyệt.' : 'Đang dùng bộ nhớ trình duyệt.'}</p>
        <div>
          ${btn('Khôi phục dữ liệu mẫu', 'id="restore"', 'reset')}
        </div>
      </section>
    </div>
  `;
  formAction($('form'), v => {
    theme(v['theme-mode']);
    localStorage.setItem(key, v['book-choice']);
    setSimulation(v.simulation);
    toast('Đã lưu cài đặt.');
  });
  $('#restore').addEventListener('click', resetDialog);
}

// Lập danh sách thông báo theo vai trò và đánh dấu đã đọc.
function notifications() {
  const u = current();
  const messages = [];
  if (role() === 'student') {
    active('assignments')
      .filter(a => a.className === u.className)
      .forEach(a => {
        const s = db.submissions.find(
          s => s.userId === u.id && s.assignmentId === a.id && s.status !== 'draft'
        );
        if (!s || s.status === 'graded')
          messages.push([
            s ? s.id + '-' + s.score : a.id,
            s ? 'Đã chấm · ' + a.title : 'Bài tập · ' + a.title,
            s ? s.score + '/10 · ' + s.feedback : 'Hạn nộp ' + date(a.due),
            href('student-submission') + '?assignment=' + a.id
          ]);
      });
  } else if (role() === 'teacher') {
    db.submissions
      .filter(s => s.status === 'submitted' && byId('assignments', s.assignmentId)?.teacherId === u.id)
      .forEach(s =>
        messages.push([
          s.id,
          'Bài nộp mới · ' + byId('users', s.userId)?.name,
          byId('assignments', s.assignmentId)?.title,
          href('teacher-assignment') + '?grade=' + s.id
        ])
      );
  } else {
    messages.push(
      [
        'accounts',
        'Quản lý truy cập',
        active('users').length + ' tài khoản đang hoạt động.',
        href('admin-user-management')
      ],
      [
        'sources',
        'Cấu hình học liệu',
        active('periods').length + ' chủ đề đã bật.',
        href('admin-config')
      ]
    );
  }
  const ids = u.readIds || [];
  main.innerHTML = `
    <div class="wrap within narrow">
      ${heading('Hộp thư', 'Thông báo', messages.filter(m => !ids.includes(m[0])).length + ' thông báo chưa đọc', btn('Đánh dấu đã đọc tất cả', 'id="read-all"', 'check', 'button mini'))}
      <div class="panel">
        ${
          messages
            .map(
              ([
                id,
                title,
                detail,
                url
              ]) => `
                <a class="mail list-item rowline" data-message="${esc(id)}" href="${esc(url)}">
                <div class="grow stack-sm">
                  <strong>${esc(title)}</strong>
                  <small class="sub">${esc(detail)}</small>
                </div>
                ${!ids.includes(id) ? tag('Mới') : ''}
                ${icon('right')}</a>
              `
            )
            .join('') || empty('Chưa có thông báo')
        }
      </div>
    </div>
  `;
  async function read(items, url) {
    try {
      await save('users', { readIds: [...new Set([...ids, ...items])] }, u.id);
      if (url) location.assign(url);
      else notifications();
    } catch (err) {
      toast(err.message);
    }
  }
  $('#read-all').addEventListener('click', () => read(messages.map(m => m[0])));
  for (const a of main.querySelectorAll('[data-message]'))
    a.addEventListener('click', e => {
      e.preventDefault();
      read([a.dataset.message], a.href);
    });
}

// Chọn thông báo và đường quay lại cho lỗi 403 hoặc 404.
function errorPage() {
  const denied = page === '403';
  main.innerHTML = `
    <div class="wrap within fault centered text-center stack">
      <div class="fault-number">
        ${page}
      </div>
      <h1>${denied ? 'Bạn chưa có quyền truy cập' : 'Không tìm thấy trang'}</h1>
      <p class="sub">${denied ? 'Trang này dành cho vai trò khác. Bạn đang truy cập với vai trò ' + roles[role()] + '.' : 'Địa chỉ này có thể đã thay đổi. Hãy trở về trang chính để tiếp tục khám phá.'}</p>
      <div class="actions">
        ${link(href(dashboard()), 'Về trang chính', 'arrow', 'button primary')}
        ${link(href(denied ? 'login' : 'visitor-preview'), denied ? 'Đổi tài khoản' : 'Xem tư liệu')}
      </div>
    </div>
  `;
}

export function render() {
  const actions = {
    login: signIn,
    'forgot-password': forgot,
    profile,
    settings,
    notifications,
    403: errorPage,
    404: errorPage
  };
  actions[page]();
}
