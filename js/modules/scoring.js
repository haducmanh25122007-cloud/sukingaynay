// Điểm phần II tính theo số ý đúng trong từng nhóm bốn ý.
const points = [0, 0.1, 0.25, 0.5, 1];
export const full = q => (q.type === 'tf' ? 1 : 0.25);

export function answered(q, answer) {
  return q.type === 'tf'
    ? [0, 1, 2, 3].every(i => typeof answer?.[i] === 'boolean')
    : Number.isInteger(answer);
}

export function score(q, answer) {
  if (q.type === 'mcq') return q.answer === answer ? 0.25 : 0;
  const correct = q.answer.filter((v, i) => v === answer?.[i]).length;
  return points[correct];
}

export const perfect = (q, a) => score(q, a) === full(q);

// Tính điểm từ các câu đã trả lời.
export function grade(questions, answers) {
  const sum = questions.reduce((t, q) => t + score(q, answers[q.id]), 0);
  const total = questions.reduce((t, q) => t + full(q), 0);
  return total ? Math.round((sum * 1000) / total) / 100 : 0;
}

export const answerText = (q, value) =>
  q.type === 'mcq'
    ? 'ABCD'[value] || '—'
    : [0, 1, 2, 3].map(i => (value?.[i] === true ? 'Đ' : value?.[i] === false ? 'S' : '—')).join(' · ');
