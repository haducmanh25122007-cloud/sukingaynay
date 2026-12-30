// Tóm tắt mốc lịch sử và đọc ghi chú cá nhân.
import { assistant, noteKey } from './ai-assistant.js';
export { assistant };
// Mỗi người dùng có ghi chú riêng cho từng loại trợ lý và từng mốc.
export const note = (kind, id) => localStorage.getItem(noteKey(kind, id)) || '';

// Trích câu đầu và câu cuối, bỏ nội dung lặp.
export function summarize(e, accept) {
  return assistant({
    kind: 1,
    id: e.id,
    source: [e.summary, e.detail, e.meaning].filter(Boolean).join('\n'),
    produce: text => {
      const lines = text
        .split(/[.!?]\s+|\n/)
        .map(s => s.trim())
        .filter(Boolean);
      return [...new Set([lines[0], lines.at(-1)])].map(s => s.replace(/[.!?]$/, '') + '.').join(' ');
    },
    why: 'Câu mở đầu nêu bối cảnh, câu cuối nêu kết quả hoặc ý nghĩa. Bộ tóm tắt trích xuất tại máy không tự kiểm chứng sự kiện.',
    label: accept ? 'Dùng bản tóm tắt' : 'Lưu ghi chú',
    accept
  });
}
