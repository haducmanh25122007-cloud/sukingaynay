import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { grade, score, answered } from '../js/modules/scoring.js';
const db = JSON.parse(readFileSync('db.json', 'utf8'));
const exam = db.quizQuestions.filter(q => q.examCode === '0801');
const all = Object.fromEntries(exam.map(q => [q.id, q.answer]));
assert.equal(grade(exam, all), 10);
assert.equal(grade(exam, {}), 0);
for (const q of exam.filter(q => q.type === 'tf')) {
  for (let i = 0; i < 5; i++) {
    const a = q.answer.map((x, j) => (j < i ? x : !x));
    assert.equal(score(q, a), [0, 0.1, 0.25, 0.5, 1][i]);
    assert.equal(answered(q, a), true);
    assert.equal(answered(q, a.slice(0, 3)), false);
  }
}
for (const r of db.quizResults) assert.equal(grade(exam, r.answers), r.score);
console.log('Điểm trống, đúng toàn bộ, bốn nhóm đúng/sai và kết quả mẫu hợp lệ.');
