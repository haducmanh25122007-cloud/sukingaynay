// Đọc và lưu chín danh mục qua API hoặc bản dữ liệu trên thiết bị.
// Để trống khi chạy Pages. Có thể đổi trong Cài đặt mà không cần sửa mã.
export const API_BASE_URL = '';
export const collections = [
  'users',
  'periods',
  'events',
  'timelines',
  'causalityLinks',
  'quizQuestions',
  'quizResults',
  'assignments',
  'submissions'
];
const dbKey = 'skn.data.v1';
const baseKey = 'skn.api';
const seed = new URL('../assets/data/db.json', import.meta.url);
let base = '';
let offline = false;
export const db = {};
export const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
export const byId = (name, id) => db[name]?.find(row => String(row.id) === String(id));
export const active = name => (db[name] || []).filter(row => row.status === 'active');
export const getBase = () => localStorage.getItem(baseKey) ?? API_BASE_URL;
export const isRemote = () => Boolean(base);
export const usingFallback = () => offline;
export const simulation = () => localStorage.getItem('skn.sim') || 'normal';
export const setSimulation = mode => localStorage.setItem('skn.sim', mode);
export const clone = obj => JSON.parse(JSON.stringify(obj));

export function setBase(value) {
  value = value.trim().replace(/\/+$/, '');
  if (value && !/^https?:\/\//i.test(value))
    throw Error('Địa chỉ cần bắt đầu bằng http:// hoặc https://.');
  if (value) {
    const url = new URL(value);
    if (url.username || url.password || url.search || url.hash)
      throw Error('Nhập URL gốc, không kèm tài khoản hoặc tham số.');
  }
  localStorage.setItem(baseKey, value);
}

// Gửi yêu cầu và kiểm tra phản hồi JSON.
async function request(url, method = 'GET', data) {
  const res = await fetch(url, {
    method,
    signal: AbortSignal.timeout(6000),
    cache: 'no-store',
    ...(data && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
  });
  if (!res.ok)
    throw Error(
      `Máy chủ phản hồi ${res.status}. Kiểm tra nguồn dữ liệu.${method !== 'GET' ? ' Thay đổi chưa lưu.' : ''}`
    );
  return res.json();
}

// Kiểm tra cấu trúc dữ liệu trước khi gắn vào giao diện.
function assertData(data) {
  for (const key of collections) {
    if (!Array.isArray(data[key]) || data[key].some(row => row.id == null))
      throw Error(`Thiếu dữ liệu ${key}.`);
  }
  return data;
}

// Ưu tiên máy chủ đã cấu hình, sau đó dùng bản lưu cục bộ.
export async function init() {
  base = getBase();
  offline = false;
  if (base) {
    try {
      const rows = await Promise.all(collections.map(name => request(`${base}/${name}`)));
      Object.assign(db, assertData(Object.fromEntries(collections.map((key, i) => [key, rows[i]]))));
      return;
    } catch {
      offline = true;
      base = '';
    }
  }
  const stored = localStorage.getItem(dbKey);
  const data = assertData(stored ? JSON.parse(stored) : await request(seed));
  if (!stored) localStorage.setItem(dbKey, JSON.stringify(data));
  Object.assign(db, data);
}

// Khôi phục dữ liệu mẫu trên trình duyệt.
export async function restore() {
  const data = assertData(await request(seed));
  localStorage.setItem(dbKey, JSON.stringify(data));
  for (const key of Object.keys(localStorage)) {
    if (/^skn\.(draft|attempt|ai|notes|log|sim)\b/.test(key)) localStorage.removeItem(key);
  }
  setBase('');
  base = '';
  offline = false;
  Object.assign(db, data);
}

export function logAction(action, label) {
  const items = JSON.parse(localStorage.getItem('skn.log') || '[]');
  items.unshift({
    action,
    label,
    date: new Date().toISOString(),
    user: sessionStorage.getItem('skn.session')
  });
  localStorage.setItem('skn.log', JSON.stringify(items.slice(0, 80)));
}

export function uid() {
  return Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('');
}
// Truyền id để sửa, bỏ qua id để tạo mới. Không xóa dữ liệu đang được tham chiếu.

// Kiểm tra bản ghi và lưu theo nguồn dữ liệu hiện tại.
export async function save(name, values, id) {
  if (!collections.includes(name)) throw Error('Danh mục không hợp lệ.');
  if (!base) Object.assign(db, JSON.parse(localStorage.getItem(dbKey)));
  const prev = id != null && byId(name, id);
  if (
    !prev &&
    name === 'submissions' &&
    db.submissions.some(
      s => s.assignmentId === values.assignmentId && s.userId === values.userId && s.status !== 'draft'
    )
  ) {
    throw Error('Bài này đã được nộp. Hãy tải lại trang để xem kết quả.');
  }
  if (name === 'quizResults' && values.token) {
    const existing = db.quizResults.find(r => r.token === values.token && r.userId === values.userId);
    if (existing) return existing;
  }
  if (id != null && !prev) throw Error('Không tìm thấy bản ghi. Hãy tải lại trang.');
  const now = new Date().toISOString();
  let item = {
    status: 'active',
    ...prev,
    ...values,
    id: prev ? prev.id : uid(),
    createdAt: prev ? prev.createdAt : now,
    updatedAt: now
  };
  if (
    name === 'users' &&
    db.users.some(u => u.id !== item.id && u.email.toLowerCase() === item.email.toLowerCase())
  ) {
    throw Error('Email này đã được sử dụng.');
  }
  if (base) {
    const path = `${base}/${name}` + (prev ? '/' + encodeURIComponent(prev.id) : '');
    item = { ...item, ...(await request(path, prev ? 'PUT' : 'POST', item)) };
  }
  const rows = prev ? db[name].map(r => (r.id === prev.id ? item : r)) : [...db[name], item];
  if (!base) localStorage.setItem(dbKey, JSON.stringify({ ...db, [name]: rows }));
  db[name] = rows;
  logAction(prev ? 'Cập nhật' : 'Tạo mới', item.title || item.name || item.label || name);
  return item;
}

export function archive(name, id) {
  const status = byId(name, id).status === 'active' ? 'archived' : 'active';
  return save(name, { status }, id);
}
