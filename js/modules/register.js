// Tạo tài khoản học sinh và chuyển tới góc học tập.
import { save, active } from '../api.js';
import { passwordFields, findEmail } from '../auth.js';
import { $, field, submit, formAction } from '../ui.js';
import { access, email, password, loginLink, redirect } from './access.js';

export function render() {
  access(
    'Tạo tài khoản',
    'Đăng ký góc học tập riêng. Chỉ dùng thông tin và mật khẩu mẫu cho bài thực hành này.',
    `
      <form class="stack">
        ${field('name', 'Họ và tên', '', 'text', 'required minlength="2" maxlength="65" autocomplete="name"')}
        ${email()}
        ${field(
          'className',
          'Lớp',
          '12A1',
          [
            ...new Set([
              '12A1',
              '12A2',
              ...active('users')
                .map(u => u.className)
                .filter(Boolean)
            ])
          ].map(c => [c, c])
        )}
        ${password('Mật khẩu', 'password', 'new-password')}
        ${password('Nhập lại mật khẩu', 'confirm', 'new-password')}
        ${submit('Tạo tài khoản', 'arrow')}
      </form>
      <p class="centered text-center small">Đã có tài khoản? ${loginLink}</p>
    `,
    'nha-rong'
  );
  formAction($('form'), async v => {
    if (v.name.length < 2) throw Error('Vui lòng nhập họ và tên.');
    if (v.password.length < 8 || v.password !== v.confirm)
      throw Error('Hai mật khẩu cần trùng nhau và có ít nhất 8 ký tự.');
    if (findEmail(v.email)) throw Error('Địa chỉ email đã được đăng ký.');
    const u = await save('users', {
      name: v.name,
      email: v.email.toLowerCase(),
      className: v.className,
      role: 'student',
      learned: [],
      readIds: [],
      ...(await passwordFields(v.password))
    });
    redirect(u);
  });
}
