// Trang chủ và bộ chọn ảnh theo niên đại.
import { active } from '../api.js';
import { role, dashboard } from '../auth.js';
import { $, $$, esc, main, href, pad, link, photo, circular, icon, events, on, toast } from '../ui.js';
import { milestoneDate } from './dates.js';
const preview = href('visitor-preview');

export function render() {
  const records = events();
  const featured = ['e16', 'e12', 'e21', 'e20']
    .map(id => records.find(e => e.id === id))
    .filter(Boolean);
  if (!featured.length && records.length) featured.push(records[0]);
  const signed = role() !== 'visitor';
  // La bàn niên đại luôn xếp theo năm. Hai nút lật ảnh giữ thứ tự của triển lãm.
  const chronology = featured
    .map((event, index) => ({ event, index }))
    .sort((a, b) => a.event.date.localeCompare(b.event.date));
  const years = chronology
    .map(({ event, index }) => {
      const label = esc(event.year + ' · ' + event.title);
      const year = `<span>${esc(event.year)}</span><i aria-hidden="true"></i>`;
      return `<button type="button" data-year="${index}" aria-label="${label}" aria-pressed="false">${year}</button>`;
    })
    .join('');
  const topics = active('periods')
    .map((period, index) => {
      const image = period.image || records.find(e => e.periodId === period.id)?.image;
      return `
        <a class="topic" href="${preview}?period=${esc(period.id)}">
          <div class="frame">
            ${photo(image)}
            <span class="topic-no">Chủ đề ${pad(index + 1)}</span>
          </div>
          <div class="topic-body">
            <div class="rowline">
              <h3>${esc(period.short || period.title)}</h3>
              ${icon('open')}
            </div>
            <p>${esc(period.description)}</p>
          </div>
        </a>
      `;
    })
    .join('');
  main.innerHTML = `
    <section class="hero" aria-label="Triển lãm nổi bật" aria-roledescription="Trình chiếu">
      <div id="hero-image" class="hero-image"></div>
      <div class="halo" aria-hidden="true"></div>
      <div class="wrap hero-layout">
        <div class="hero-copy">
          <div class="eyebrow">Bảo tàng lịch sử tương tác</div>
          <h1>Dòng chảy<br>lịch sử Việt Nam</h1>
          <p>Khám phá những dấu mốc làm nên lịch sử qua trục thời gian, ảnh tư liệu và sơ đồ nhân quả.</p>
          <div class="actions">
            ${link(role() === 'student' ? href('student-timeline') : preview, 'Khám phá ngay', 'arrow', 'button primary')}
            ${link(signed ? href(dashboard()) : href('register'), signed ? 'Vào không gian của tôi' : 'Tạo tài khoản', '', 'button secondary')}
          </div>
        </div>
        <div class="hero-label" aria-live="polite" aria-atomic="true"></div>
        <div class="hero-foot" ${featured.length ? '' : 'hidden'}>
          <div class="hero-controls">
            ${circular('Mốc trước', 'back', 'data-hero="-1"')}
            ${circular('Mốc tiếp theo', 'right', 'data-hero="1"')}
            <div class="counter">
              <strong id="slide-index">01</strong>
              <span>/</span>
              ${pad(featured.length)}
            </div>
          </div>
          <div class="year-scale" role="group" aria-label="Chọn năm trong triển lãm">
            ${years}
          </div>
          <a href="#topics" class="scroll-cue" aria-label="Cuộn đến các chủ đề">${icon('down')}</a>
        </div>
      </div>
    </section>
    <section class="wrap block-section stack-lg" id="topics">
      <header class="rowline">
        <div class="stack-sm">
          <div class="eyebrow">Chương trình Lịch sử 12</div>
          <h2>Khám phá theo chủ đề</h2>
        </div>
        ${link(preview, 'Tất cả sự kiện', 'arrow', 'text-link')}
      </header>
      <div class="topic-grid">
        ${topics}
      </div>
    </section>
    <section class="wrap learn-band">
      <div>
        <div class="eyebrow">Góc ôn luyện</div>
        <h2>Sẵn sàng cho kỳ thi tốt nghiệp?</h2>
        <p>Thử sức với đề Lịch sử trong 50 phút và xem lại từng lời giải.</p>
      </div>
      ${link(signed && role() === 'student' ? href('student-quiz') : preview + '#quiz', 'Làm bài thử', 'arrow', 'button primary')}
    </section>
  `;
  const image = $('#hero-image');
  let i = 0,
    request = 0;

  // Chỉ hiển thị ảnh khi lựa chọn vẫn còn hiệu lực.
  async function slide(delta) {
    if (!featured.length) return;
    const ticket = ++request;
    i = (i + delta + featured.length) % featured.length;
    const e = featured[i];
    if (image.dataset.event === e.id) {
      image.removeAttribute('aria-busy');
      return;
    }
    const picture = document.createElement('picture');
    picture.dataset.picture = e.image;
    const cover = ['dien-bien', 'ba-dinh', 'dinh-doc-lap', 'paris'].includes(e.image)
      ? `<source srcset="assets/exhibit/${e.image}.webp" type="image/webp">`
      : '';
    picture.innerHTML = cover + photo(e.image, true);
    // Giữ ảnh và chú thích cũ cho đến khi ảnh được chọn đã giải mã xong.
    if (image.firstElementChild) {
      image.setAttribute('aria-busy', 'true');
      const img = picture.querySelector('img');
      try {
        await img.decode();
      } catch {
        if (ticket !== request) return;
        picture.querySelector('source')?.remove();
        try {
          await img.decode();
        } catch {
          if (ticket !== request) return;
          image.removeAttribute('aria-busy');
          i = featured.findIndex(item => item.id === image.dataset.event);
          toast('Chưa tải được ảnh tư liệu. Hãy chọn lại mốc.');
          return;
        }
      }
      if (ticket !== request) return;
    }
    image.replaceChildren(picture);
    image.dataset.event = e.id;
    image.removeAttribute('aria-busy');
    $('.hero-label').innerHTML =
      `
        <a href="${preview}?event=${esc(e.id)}"><span>${milestoneDate(e.date)}</span>
        <strong>${esc(e.title)}</strong>
        ${icon('open')}</a>
      `;
    $('#slide-index').textContent = pad(i + 1);
    $$('[data-year]').forEach(b =>
      b.setAttribute('aria-pressed', String(Number(b.dataset.year) === i))
    );
  }
  slide(0);
  on(main, 'click', '[data-hero]', el => slide(Number(el.dataset.hero)));
  on(main, 'click', '[data-year]', el => slide(Number(el.dataset.year) - i));
}
