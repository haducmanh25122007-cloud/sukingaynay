// Mô phỏng gợi ý và yêu cầu người dùng duyệt trước khi lưu.
import { $, btn, field, submit, formAction, modal, esc, toast, icon, on } from '../ui.js';
import { wait, logAction } from '../api.js';
import { current } from '../auth.js';

// Ba kịch bản dùng chung quy trình duyệt. Không gửi dữ liệu ra ngoài.
const names = { 1: 'Tóm tắt sự kiện', 2: 'Truy vết nhân quả', 3: 'Soạn câu hỏi' };
export const noteKey = (kind, id) => `skn.ai.${current().id}.${kind}.${id}`;

export function assistant({
  kind,
  id,
  source,
  produce,
  why,
  accept,
  label = 'Lưu ghi chú',
  manual = ''
}) {
  const d = modal(
    names[kind],
    `
      <div class="cluster">
        ${icon('spark')}
        <strong>AI-${kind} · Mô phỏng tại máy</strong>
      </div>
      <form id="ai-input" class="stack">
        ${field('ai-source', 'Nội dung đầu vào', source, 'textarea', 'required minlength="12" maxlength="12000"')}
        ${field('ai-state', 'Kịch bản mô phỏng', 'ok', [
          ['ok', 'Gợi ý thông thường'],
          ['uncertain', 'Chưa chắc chắn'],
          ['error', 'Lỗi xử lý']
        ])}
        <div class="actions">
          ${submit('Tạo gợi ý', 'spark')}
          ${btn('Dùng thủ công', 'data-manual', 'edit')}
          ${btn('Bỏ qua', 'data-close')}
        </div>
      </form>
      <div id="ai-result" class="stack" aria-live="polite"></div>
    `
  );
  const input = $('#ai-input', d),
    output = $('#ai-result', d);

  // Bật bước sửa bắt buộc khi kết quả chưa chắc chắn.
  function result(content, uncertain, isManual = false) {
    output.innerHTML = `
      <form class="stack" id="ai-review">
        ${uncertain ? '<p class="notice problem">Chưa đủ căn cứ. Hãy đối chiếu bài học và chỉnh sửa trước khi chấp nhận.</p>' : ''}
        ${field('ai-text', isManual ? 'Nội dung tự soạn' : 'Kết quả đề xuất', content, 'textarea', 'required minlength="8" maxlength="12000" ' + (isManual ? '' : 'readonly'))}
        <p class="notice">${esc(isManual ? 'Bạn đang tự soạn nội dung. Hãy kiểm tra các mốc và cách diễn đạt trước khi lưu.' : why)}</p>
        <div class="actions">
          ${submit(label, 'check')}
          ${btn('Chỉnh sửa', 'data-edit-ai', 'edit')}
          ${btn('Thử lại', 'data-retry-ai', 'reset')}
          ${btn('Bỏ qua', 'data-close')}
        </div>
      </form>
    `;
    const text = $('#ai-text', d),
      ok = $('#ai-review button[type=submit]', d);
    if (uncertain) {
      ok.disabled = true;
      text.addEventListener('input', () => {
        ok.disabled = !text.value.trim() || text.value.trim() === content.trim();
      });
    }
    $('[data-edit-ai]', d).addEventListener('click', () => {
      text.readOnly = false;
      text.focus();
    });
    if (isManual) text.focus();
    formAction($('#ai-review', d), async data => {
      const value = data['ai-text'];
      if (value.length < 8 || (uncertain && value === content.trim()))
        throw Error('Hãy kiểm tra nội dung trước khi lưu.');
      if (accept) await accept(value);
      else localStorage.setItem(noteKey(kind, id), value);
      logAction('Duyệt gợi ý', names[kind]);
      d.close();
      toast(accept ? 'Đã áp dụng nội dung đã duyệt.' : 'Đã lưu trong ghi chú cá nhân.');
    });
    output.scrollIntoView({ block: 'nearest' });
  }
  formAction(input, async values => {
    const text = values['ai-source'];
    if (text.length < 12) throw Error('Hãy nhập tối thiểu 12 ký tự có nghĩa.');
    output.innerHTML = '<p class="notice" role="status">Đang xử lý dữ liệu…</p>';
    await wait(420);
    if (!d.open) return;
    if (values['ai-state'] === 'error') {
      output.innerHTML = `
        <div class="notice problem stack-sm">
          <strong>Không tạo được gợi ý</strong>
          <p>Đã giữ nguyên dữ liệu đầu vào.</p>
          <div class="actions">
            ${btn('Thử lại', 'data-retry-ai', 'reset')}
            ${btn('Dùng thủ công', 'data-manual', 'edit')}
            ${btn('Bỏ qua', 'data-close')}
          </div>
        </div>
      `;
      return;
    }
    result(produce(text), values['ai-state'] === 'uncertain');
  });
  on(d, 'click', '[data-retry-ai]', () => {
    $('#ai-state', d).value = 'ok';
    input.requestSubmit();
  });
  on(d, 'click', '[data-manual]', () => result(manual, false, true));
  return d;
}
