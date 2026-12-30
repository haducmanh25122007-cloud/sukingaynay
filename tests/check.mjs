import path from 'node:path';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { photos } from '../js/photos.js';
const read = f => readFileSync(f, 'utf8');
assert.equal(read('db.json'), read('assets/data/db.json'));
// Khi mở ảnh riêng, trình duyệt còn có thể hỏi biểu tượng ở gốc website.
const favicon = readFileSync('favicon.ico');
assert.equal(favicon.readUInt32LE(), 0x00010000, 'Định dạng ICO');
assert.ok(favicon.readUInt16LE(4) > 0, 'Thiếu kích thước biểu tượng');
const data = JSON.parse(read('db.json'));
const min = {
  users: 8,
  periods: 6,
  events: 18,
  timelines: 6,
  causalityLinks: 18,
  quizQuestions: 48,
  quizResults: 6,
  assignments: 6,
  submissions: 8
};
assert.deepEqual(Object.keys(data).sort(), Object.keys(min).sort());
for (const [key, count] of Object.entries(min)) {
  const rows = data[key];
  assert.ok(rows.length >= count, key);
  assert.equal(rows.length, new Set(rows.map(row => row.id)).size, key);
}
const ids = key => new Set(data[key].map(row => row.id));
const events = ids('events');
assert.equal(Object.keys(photos).length, 20);
for (const [name, p] of Object.entries(photos)) {
  assert.ok(p.author && p.license && p.source.startsWith('https://commons.wikimedia.org/wiki/File:'));
  const bytes = readFileSync('assets/images/' + name + '.jpg');
  assert.equal(bytes.readUInt16BE(), 0xffd8);
  assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9);
}
for (const e of [...data.events, ...data.quizQuestions]) {
  assert.ok(ids('periods').has(e.periodId));
  assert.ok(
    ['KNTT', 'CTST', 'CD'].every(book => e.textbookRefs[book]?.includes('Bài ')),
    e.id
  );
}
for (const e of data.events)
  assert.ok(photos[e.image] && e.year === Number(e.date.slice(0, 4)) && e.meaning && e.detail);
for (const t of data.timelines) assert.ok(t.eventIds.every(id => events.has(id)));
for (const c of data.causalityLinks) assert.ok(events.has(c.fromEventId) && events.has(c.toEventId));
const visited = new Set();
function traverse(id, path = []) {
  assert.ok(!path.includes(id), 'Chu trình ' + id);
  if (visited.has(id)) return;
  data.causalityLinks
    .filter(c => c.fromEventId === id)
    .forEach(c => traverse(c.toEventId, [...path, id]));
  visited.add(id);
}
for (const id of events) traverse(id);
for (const q of data.quizQuestions) {
  assert.ok(
    events.has(q.relatedEventId) && q.sourceUrl.startsWith('https://') && q.explanation && q.source
  );
  assert.equal(q.options.length, 4);
  assert.ok(
    q.type === 'tf'
      ? q.passage && q.answer.length === 4 && q.answer.every(a => typeof a === 'boolean')
      : Number.isInteger(q.answer) && q.options[q.answer]
  );
  assert.doesNotMatch(JSON.stringify(q), /nghóa|nơng|Đơng|cơng|�|Báo lỗi|Lời giải/);
}
const key = code =>
  data.quizQuestions
    .filter(q => q.examCode === code)
    .map(q => (q.type === 'mcq' ? 'ABCD'[q.answer] : q.answer.map(v => (v ? 'Đ' : 'S')).join('')))
    .join('');
assert.equal(key('0801'), 'BDABADBACBDDCABDBADDBCAC' + 'SĐĐSĐĐSĐSĐĐSĐSSS');
assert.equal(key('Tham khảo'), 'ADBBĐSSSĐSĐSSSSĐSĐSS');
for (const result of data.quizResults)
  assert.ok(
    ids('users').has(result.userId) && result.questionIds.every(id => ids('quizQuestions').has(id))
  );
for (const a of data.assignments)
  assert.ok(ids('users').has(a.teacherId) && events.has(a.relatedEventId));
for (const s of data.submissions)
  assert.ok(ids('users').has(s.userId) && ids('assignments').has(s.assignmentId));
const pages = [
  'index.html',
  ...readdirSync('pages')
    .filter(f => f.endsWith('.html'))
    .map(f => 'pages/' + f)
].filter(existsSync);
for (const file of pages) {
  const text = read(file);
  assert.doesNotMatch(text, /\son\w+\s*=/i, file);
  // Mô-đun thay tiêu đề dự phòng khi JavaScript hoạt động.
  for (const marker of [
    '<!-- Thanh điều hướng -->',
    '<!-- Nội dung chính -->',
    '<!-- Chân trang -->',
    '<header ',
    '<main ',
    '<h1>',
    '<footer '
  ])
    assert.ok(text.includes(marker), file + ' → ' + marker);
  assert.doesNotMatch(text, /<footer[^>]*(?:sr-only|visually-hidden|hidden)/i);
  const sv1 = file === 'index.html' || /^pages\/(?:student-|visitor-|register)/.test(file);
  const expected = sv1
    ? 'sv1-visitor-student'
    : file.startsWith('pages/teacher-')
      ? 'sv2-teacher'
      : 'sv3-admin';
  assert.deepEqual(
    [...text.matchAll(/css\/(sv[123]-[a-z-]+)\.css/g)].map(m => m[1]),
    [expected],
    file
  );
  assert.ok(text.indexOf('css/responsive.css') > text.indexOf(expected), file);
}
// Đối chiếu theo cột mã đề và số thứ tự gốc, kể cả khi chỉ lấy một số câu.
for (const [year, code, answers] of [
  [2021, '301', '1D 2A 3A 4B 5A 6B'],
  [2022, '301', '1A 3D 4D 8B 9A 10A'],
  [2023, '310', '1C 3D 5D 6B 9D 11A'],
  [2024, '301', '2D 4C 5B 6B 9C 10D']
]) {
  const subset = data.quizQuestions.filter(q => q.examYear === year && q.examCode === code);
  assert.equal(subset.map(q => q.number + 'ABCD'[q.answer]).join(' '), answers, String(year));
}
const paper = data.quizQuestions.filter(q => q.examCode === '0801');
assert.equal(paper.filter(q => q.type === 'mcq').length, 24);
assert.equal(paper.filter(q => q.type === 'tf').length, 4);
assert.equal(new Set(paper.map(q => q.periodId)).size, 6);
assert.equal(data.quizQuestions.length, 60);
assert.equal(data.periods.length, 6);
assert.equal(new Set(data.timelines.flatMap(t => t.eventIds)).size, events.size);
assert.equal(
  new Set(data.quizQuestions.map(q => [q.examYear, q.examCode, q.type, q.number].join('-'))).size,
  60
);
for (const c of data.causalityLinks) {
  const day = id => data.events.find(e => e.id === id).date;
  assert.ok(day(c.fromEventId) <= day(c.toEventId), c.id);
}
for (const e of data.events) {
  const period = data.periods.find(p => p.id === e.periodId);
  assert.ok(period.start <= e.year && e.year <= period.end, e.id);
}
assert.equal(pages.length, 23);
function target(file, ref) {
  if (!ref || /^(https?:|data:|#)/i.test(ref)) return;
  const resolved = path.resolve(path.dirname(file), decodeURIComponent(ref.split(/[?#]/)[0]));
  assert.ok(resolved.startsWith(process.cwd() + path.sep) && existsSync(resolved), file + ' → ' + ref);
}
for (const file of pages) {
  const html = read(file);
  assert.match(html, /<html lang="vi">/);
  assert.match(html, /bootstrap@6\.0\.0-alpha\.2\/dist\/css\/bootstrap\.min\.css/);
  const mod = html.match(/data-module="([\w-]+)"/)[1];
  assert.ok(existsSync('js/modules/' + mod + '.js'), mod);
  for (const [, ref] of html.matchAll(/(?:src|href)="([^"]+)"/g)) target(file, ref);
}
const cssFiles = readdirSync('css')
  .filter(f => f.endsWith('.css'))
  .map(f => 'css/' + f);
const modules = readdirSync('js', { recursive: true })
  .filter(f => f.endsWith('.js'))
  .map(f => 'js/' + f);
for (const f of cssFiles) {
  for (const [, ref] of read(f).matchAll(/url\(['"]?([^)'"\s]+)['"]?\)/g)) target(f, ref);
}
for (const f of modules) {
  assert.doesNotMatch(read(f), /\son(?:click|input|change|load|error|submit)\s*=/i, f);
  for (const [, ref] of read(f).matchAll(/from\s+['"]([^'"]+)['"]/g)) target(f, ref);
}
// Kiểm tra các nguồn động mà cú pháp URL trong CSS không liệt kê được.
const attributions = read('docs/image-attributions.md');
for (const f of readdirSync('assets/exhibit').filter(f => f.endsWith('.webp'))) {
  assert.ok(attributions.includes('../assets/exhibit/' + f + ')'), 'Thiếu ghi công ' + f);
}
for (const key of ['dien-bien', 'ba-dinh', 'dinh-doc-lap', 'paris']) {
  assert.ok(existsSync('assets/exhibit/' + key + '.webp') && photos[key], 'Thiếu ảnh bìa ' + key);
}
const tokens = new Set([...read('css/tokens.css').matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]));
const used = new Set(
  [
    ...cssFiles
      .concat(modules)
      .map(read)
      .join('\n')
      .matchAll(/var\(\s*(--[\w-]+)/g)
  ].map(m => m[1])
);
assert.deepEqual(
  [...tokens].filter(t => !used.has(t)),
  [],
  'Biến :root thừa'
);
for (const dir of ['docs', 'design', 'design/mockups', '.']) {
  if (!existsSync(dir)) continue;
  for (const name of readdirSync(dir).filter(f => f.endsWith('.md'))) {
    const file = path.join(dir, name);
    for (const [, ref] of read(file).matchAll(/\]\(([^)]+)\)/g)) target(file, ref);
  }
}
console.log('Lược đồ, nguồn, đáp án, khóa ngoại, ảnh, đồ thị và liên kết hợp lệ.');
console.log(pages.length, 'trang HTML ·', tokens.size, 'biến :root đều được dùng.');
