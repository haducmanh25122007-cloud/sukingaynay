// Dựng các chỉ số và biểu đồ SVG từ dữ liệu hiện tại.
import { esc, icon } from '../ui.js';

export const kpis = data =>
  `
    <section class="grid4" aria-label="Số liệu nổi bật">
      ${data
      .map(
        ([name, value, glyph]) => `
          <article class="panel kpi">
            <span class="sub">${esc(name)}</span>
            ${icon(glyph)}
            <strong>${esc(value)}</strong>
          </article>
        `
      )
      .join('')}
    </section>
  `;

// Quy đổi số liệu thành chiều dài cột.
export function bars(rows, title, max = 100, unit = '%') {
  const values = rows
    .map(([label, n], i) => {
      const width = Math.max(0, Math.min(1, n / Math.max(max, 1))) * 425;
      return `<g transform="translate(0,${i * 53})"><text y="15">${esc(label)}</text><text y="15" x="425" text-anchor="end">${n}${unit}</text>
      <rect y="28" width="425" height="10" rx="5" class="track"/><rect y="28" width="${width}" height="10" rx="5" class="bar"/>
        </g>
      `;
    })
    .join('');
  return `<svg class="chart" viewBox="0 0 428 ${Math.max(rows.length, 1) * 53}" role="img" aria-label="${esc(title + '. ' + rows.map(([l, n]) => l + ' ' + n + unit).join(', '))}">${values}</svg>
  `;
}

export function ring(percent) {
  return `<svg class="ring" viewBox="0 0 120 120" role="img" width="132" height="132" aria-label="Hoàn thành ${percent}%"><circle cx="60" cy="60" r="50" stroke="var(--muted)" stroke-width="10" fill="none"/><circle cx="60" cy="60" r="50" fill="none" stroke="var(--accent)" stroke-width="10" pathLength="100" stroke-linecap="round" stroke-dasharray="${percent} 100" transform="rotate(-90 60 60)"/><text x="60" y="68" text-anchor="middle" fill="var(--ink)" font-size="22" font-weight="700">${percent}%</text>
    </svg>
  `;
}
