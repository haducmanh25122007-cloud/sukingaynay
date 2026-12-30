// Theo dõi vùng nhìn, vị trí cuộn và tùy chọn giảm chuyển động.
// Giữ thao tác cuộn tự nhiên. Các phần tử luôn đọc được khi tắt hiệu ứng.
export function setupMotion() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const bar = document.createElement('div');
  bar.className = 'reading-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.append(bar);
  const hero = document.querySelector('.hero-image');
  let frame = 0,
    observer,
    total = 0,
    lastShift;
  function measure() {
    total = document.documentElement.scrollHeight - innerHeight;
    schedule();
  }
  function paint() {
    frame = 0;
    if (reduce.matches) return;
    const y = Math.max(0, scrollY);
    bar.style.transform = 'scaleX(' + (total > 0 ? Math.min(1, y / total) : 0) + ')';
    if (hero && innerWidth > 760) {
      const shift = Math.min(40, y * 0.07);
      if (shift !== lastShift) hero.style.transform = 'translate3d(0,' + shift + 'px,0)';
      lastShift = shift;
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  // Đồng bộ chuyển động khi thiết lập hệ thống thay đổi.
  function refresh() {
    observer?.disconnect();
    document.querySelectorAll('[data-reveal]').forEach(el => el.removeAttribute('data-reveal'));
    lastShift = undefined;
    if (hero) hero.style.transform = '';
    if (reduce.matches) bar.style.transform = '';
    measure();
    if (reduce.matches || !('IntersectionObserver' in window)) return;
    observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          el.dataset.reveal = 'in';
          observer.unobserve(el);
        }
      },
      { rootMargin: '0px 0px 28px 0px' }
    );
    const nodes = document.querySelectorAll(
      [
        '#topics > header',
        '.topic',
        '.learn-band',
        '#gallery > header',
        '#gallery figure',
        '.kpi',
        '.dash-grid .panel',
        '.lesson-banner',
        '.within > .panel',
        '.grid2 > .panel',
        '.within > .stack-lg > section',
        '.auth-box > header',
        '.preview-detail',
        '.event-spread',
        '.title-row',
        '.builder > section',
        '#quiz',
        '.site-footer > div'
      ].join(',')
    );
    const visible = new Set([...nodes].filter(el => el.getBoundingClientRect().top < innerHeight));
    for (const el of nodes) {
      if (el.parentElement.closest('[data-reveal]') || el.querySelector('.kpi')) continue;
      if (visible.has(el) && !el.matches('.kpi, .title-row, .auth-box > header')) continue;
      const n = Array.prototype.indexOf.call(el.parentElement.children, el);
      el.style.setProperty('--lag', (n % 3) * 55 + 'ms');
      el.dataset.reveal = 'ready';
      observer.observe(el);
    }
  }
  function revealNow(e) {
    const el = e.target.closest('[data-reveal]');
    if (!el || (e.type === 'animationend' && (e.animationName !== 'enter' || e.target !== el))) return;
    observer?.unobserve(el);
    el.dataset.reveal = 'done';
  }
  document.addEventListener('animationend', revealNow);
  document.addEventListener('focusin', revealNow);
  refresh();
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', () => {
    if (hero && innerWidth <= 760) {
      hero.style.transform = '';
      lastShift = undefined;
    }
    measure();
  });
  new ResizeObserver(measure).observe(document.body);
  reduce.addEventListener('change', refresh);
}
