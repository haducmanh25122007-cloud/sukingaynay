// Lọc tài khoản, đổi vai trò và kiểm soát trạng thái truy cập.
import { $, main, esc, heading, btn, field, on, tag, table } from '../ui.js';
import { current, roles, passwordFields } from '../auth.js';
import { db, byId, save } from '../api.js';
import { editor, editButton, manageList } from './manage.js';
import { roleOptions } from './admin.js';

// Kiểm tra lớp và vai trò trước khi lưu tài khoản.
function userEditor(row, after) {
  const u = row || {};
  const self = u.id === current().id;
  const d = editor(
    u.id ? 'Sửa tài khoản' : 'Tạo tài khoản',
    `
      <div class="grid2">
        ${field('name', 'Họ và tên', u.name, 'text', 'required minlength="2" maxlength="65" autocomplete="off"')}
        ${field('email', 'Email', u.email, 'email', 'required maxlength="130" autocomplete="off"')}
        ${field('role', 'Vai trò', u.role || 'student', roleOptions, self ? 'disabled' : 'required')}
        ${field('className', 'Lớp', u.className, 'text', 'maxlength="24" placeholder="12A1"')}
        ${field('newPassword', u.id ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu thực hành', '', 'password', (u.id ? '' : 'required ') + 'minlength="8" maxlength="96" autocomplete="new-password"', 'full')}
        <p class="notice full">${self ? 'Bạn đang chỉnh sửa chính mình. Vai trò của phiên hiện tại được giữ nguyên.' : 'Dùng tài khoản minh họa và địa chỉ email mẫu trong môi trường thực hành.'}</p>
      </div>
    `,
    async v => {
      const role = self ? u.role : v.role;
      if (v.name.length < 2) throw Error('Họ tên cần ít nhất hai ký tự.');
      if (role !== 'admin' && !v.className) throw Error('Học sinh và giáo viên cần có lớp.');
      if ((!u.id && !v.newPassword) || (v.newPassword && v.newPassword.length < 8))
        throw Error('Mật khẩu cần ít nhất tám ký tự.');
      await save(
        'users',
        {
          name: v.name,
          email: v.email.toLowerCase(),
          role,
          className: role === 'admin' ? '' : v.className.toUpperCase(),
          ...(!u.id ? { learned: [], readIds: [] } : {}),
          ...(v.newPassword ? await passwordFields(v.newPassword) : {})
        },
        u.id
      );
    },
    { after }
  );
  function toggle() {
    const control = $('#className', d);
    control.disabled = $('#role', d).value === 'admin';
    control.required = !control.disabled;
  }
  $('#role', d).addEventListener('change', toggle);
  toggle();
}

export function render() {
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Quản trị hệ thống', 'Quản lý tài khoản', 'Phân lớp, giao vai trò và quản lý quyền sử dụng của tài khoản mẫu.')}
      <div id="tool" class="stack"></div>
    </div>
  `;
  const root = $('#tool');
  const refresh = manageList(root, {
    extra: field('role-filter', 'Vai trò', '', [['', 'Mọi vai trò'], ...roleOptions], ''),
    get: () => db.users.filter(u => !$('#role-filter').value || u.role === $('#role-filter').value),
    search: u => [u.name, u.email, u.className].join(' '),
    edit: userEditor,
    add: 'Thêm tài khoản',
    render: rows =>
      table(
        ['Tài khoản', 'Vai trò', 'Lớp', 'Trạng thái', 'Thao tác'],
        rows.map(u => [
          `
            <div class="stack-sm">
              <strong>${esc(u.name)} ${u.id === current().id ? '· Bạn' : ''}</strong>
              <small class="sub">${esc(u.email)}</small>
            </div>
          `,
          esc(roles[u.role]),
          esc(u.className || '—'),
          u.status === 'active' ? tag('Hoạt động', 'good') : tag('Vô hiệu hóa', 'bad'),
          `
            <div class="actions">
              ${editButton(u.id)}
              ${btn(u.status === 'active' ? 'Vô hiệu hóa' : 'Kích hoạt', `data-toggle-user="${u.id}" ${u.id === current().id ? 'disabled' : ''}`, u.status === 'active' ? 'archive' : 'reset', 'button mini')}
            </div>
          `
        ])
      )
  });
  $('#status option[value=archived]').textContent = 'Vô hiệu hóa';
  on(root, 'click', '[data-toggle-user]', b => {
    const u = byId('users', b.dataset.toggleUser);
    if (!u || u.id === current().id) return;
    const enabled = u.status === 'active',
      action = enabled ? 'Vô hiệu hóa' : 'Kích hoạt';
    editor(
      action + ' tài khoản',
      `<p>${action} tài khoản của <strong>${esc(u.name)}</strong>? Các bài đã nộp và kết quả cũ được giữ nguyên.</p>`,
      () => save('users', { status: enabled ? 'archived' : 'active' }, u.id),
      { after: refresh, label: action }
    );
  });
}
