// Quản lý phiên và quyền truy cập trong bản thực hành.
import { byId, db, logAction, uid } from './api.js';

export const roles = {
  student: 'Học sinh',
  teacher: 'Giáo viên',
  admin: 'Quản trị viên',
  visitor: 'Khách'
};
export const current = () => byId('users', sessionStorage.getItem('skn.session'));
export const role = () => (current()?.status === 'active' ? current().role : 'visitor');
export const dashboard = () => (role() === 'visitor' ? 'index' : role() + '-dashboard');

// Đối chiếu vai trò với nhóm trang được phép mở.
export function allowed(page) {
  const prefix = page.split('-')[0];
  if (['student', 'teacher', 'admin'].includes(prefix)) return prefix === role();
  if (['profile', 'notifications'].includes(page)) return role() !== 'visitor';
  return true;
}

// Tạo phiên riêng cho thẻ đang mở.
export function login(id) {
  const user = byId('users', id);
  if (!user || user.status !== 'active') throw Error('Tài khoản không khả dụng.');
  sessionStorage.setItem('skn.session', id);
  logAction('Đăng nhập', roles[user.role]);
}

export function logout() {
  sessionStorage.removeItem('skn.session');
}

export const findEmail = email =>
  db.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
// Chỉ sử dụng tài khoản minh họa. Quyền và phiên ở phía trình duyệt phục vụ bài tập giao diện.

// Tạo dữ liệu kiểm tra mật khẩu cho tài khoản thực hành.
export async function passwordFields(password, salt = uid()) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveBits'
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 },
    key,
    256
  );
  return { salt, passwordHash: btoa(String.fromCharCode(...new Uint8Array(bits))) };
}

export async function matches(user, password) {
  return user && (await passwordFields(password, user.salt)).passwordHash === user.passwordHash;
}
