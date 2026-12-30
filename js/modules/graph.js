// Tính quan hệ giữa các mốc và vẽ sơ đồ nhân quả.
import { dragScroll } from './drag-scroll.js';
import { active, byId } from '../api.js';
import { $, $$, esc, empty, on, circular, events, tag } from '../ui.js';
import { assistant } from './assistant.js';

export const edges = () => {
  const ids = new Set(events().map(e => e.id));
  return active('causalityLinks').filter(c => ids.has(c.fromEventId) && ids.has(c.toEventId));
};

// Duyệt các mốc có đường đi từ nút bắt đầu.
export function reachable(id, links, reverse = false) {
  const found = new Set([id]),
    todo = [id];
  while (todo.length) {
    const current = todo.shift();
    for (const c of links) {
      const [a, b] = reverse ? [c.toEventId, c.fromEventId] : [c.fromEventId, c.toEventId];
      if (a === current && !found.has(b)) {
        found.add(b);
        todo.push(b);
      }
    }
  }
  return found;
}

export const cycle = (a, b, links) => a === b || reachable(b, links).has(a);

export function chain(id, links) {
  const before = reachable(id, links, true),
    after = reachable(id, links);
  return links.filter(
    c =>
      (before.has(c.fromEventId) && before.has(c.toEventId)) ||
      (after.has(c.fromEventId) && after.has(c.toEventId))
  );
}
const event = id => byId('events', id);
export const ordered = links =>
  [...links].sort(
    (a, b) =>
      event(a.toEventId).date.localeCompare(event(b.toEventId).date) ||
      event(a.fromEventId).date.localeCompare(event(b.fromEventId).date)
  );
export const explanation = c =>
  `${event(c.fromEventId).title} → ${event(c.toEventId).title}. ${c.explanation}`;

// Sắp xếp các liên kết trước khi tạo lời giải thích.
export function trace(id, links, accept) {
  const rows = ordered(chain(id, links));
  const source = rows.map(c => explanation(c)).join('\n');
  return assistant({
    kind: 2,
    id,
    source,
    produce: text =>
      text
        .split(/\n+/)
        .filter(Boolean)
        .map((s, i) => `${i + 1}. ${s}`)
        .join('\n'),
    why: 'Các bước xuất phát từ liên kết đã biên soạn, đi theo chiều nguyên nhân đến kết quả. Một mốc có thể có nhiều nguyên nhân. Hãy phân biệt điều kiện, bối cảnh và tác động trực tiếp.',
    label: accept ? 'Lưu phần giải thích' : 'Lưu ghi chú',
    accept
  });
}

function lines(title) {
  const rows = [''];
  for (const word of title.split(/\s+/)) {
    if ((rows.at(-1) + ' ' + word).length > 20 && rows.at(-1)) rows.push(word);
    else rows[rows.length - 1] = (rows.at(-1) + ' ' + word).trim();
  }
  if (rows.length > 3) rows[2] = rows[2].slice(0, 17) + '…';
  return rows.slice(0, 3);
}
// Phân lớp theo số cạnh dài nhất từ nút gốc. Mỗi cột dùng một vùng riêng cho nhãn quan hệ.

// Xếp lớp cho các nút và tính kích thước vùng vẽ.
function layout(links, focus) {
  const ids = [...new Set([focus, ...links.flatMap(c => [c.fromEventId, c.toEventId])])];
  const level = new Map(ids.map(id => [id, 0]));
  for (let i = 0; i < ids.length; i++) {
    let changed = false;
    for (const c of links)
      if (level.get(c.toEventId) <= level.get(c.fromEventId)) {
        level.set(c.toEventId, level.get(c.fromEventId) + 1);
        changed = true;
      }
    if (!changed) break;
  }
  const layers = [];
  for (const id of ids) (layers[level.get(id)] ||= []).push(id);
  const pos = new Map(),
    height = Math.max(300, Math.max(...layers.map(row => row?.length || 0)) * 160 + 40);
  layers.forEach((row, i) =>
    row
      .sort((a, b) => event(a).date.localeCompare(event(b).date))
      .forEach((id, j) => {
        pos.set(id, { x: 30 + i * 338, y: (height - row.length * 160) / 2 + j * 160 + 22 });
      })
  );
  return { pos, height, width: layers.length * 338 - 78 };
}
let graphNumber = 0;

// Vẽ nút, cạnh và gắn thao tác chọn, kéo và thu phóng.
export function graph(parent, links, focus, onSelect) {
  const marker = 'tip' + ++graphNumber;
  if (!focus || !event(focus)) {
    parent.innerHTML = empty('Chưa có đường nối');
    return;
  }
  const { pos, width, height } = layout(links, focus);
  const paths = links
    .map(c => {
      const a = pos.get(c.fromEventId),
        b = pos.get(c.toEventId);
      const x = a.x + 190,
        y = a.y + 58,
        r = b.x - 4,
        s = b.y + 58,
        m = (x + r) / 2;
      return `<g class="edge" data-edge="${esc(c.id)}"><title>${esc(c.explanation)}</title>
      <path d="M${x},${y} C${m},${y} ${m},${s} ${r},${s}" marker-end="url(#${marker})"/>
      <rect x="${m - 52}" y="${(y + s) / 2 - 14}" rx="12" width="104" height="27"/>
      <text x="${m}" y="${(y + s) / 2 + 4}">${esc(c.label.length > 14 ? c.label.slice(0, 13) + '…' : c.label)}</text>
        </g>
      `;
    })
    .join('');
  const nodes = [...pos]
    .map(([id, { x, y }]) => {
      const e = event(id);
      return `<g class="vertex" tabindex="0" role="button" aria-label="${e.year} · ${esc(e.title)}" aria-pressed="${id === focus}" data-node="${esc(id)}" transform="translate(${x} ${y})">
      <title>${esc(e.title)}</title><rect width="190" height="116" rx="13"/><text class="year" x="95" y="32">${e.year}</text>
      ${lines(e.title)
        .map((line, i) => `<text x="95" y="${57 + i * 19}">${esc(line)}</text>`)
        .join('')}</g>
      `;
    })
    .join('');
  parent.innerHTML = `
    <div class="graph-tools rowline">
      <div class="cluster">
        ${tag(pos.size + ' mốc')}
        <small class="sub">Kéo để di chuyển · Chọn mốc để xem liên hệ</small>
      </div>
      <div class="cluster">
        ${circular('Thu nhỏ', 'minus', 'data-graph-zoom="-1"')}<output>100%</output>${circular('Phóng to', 'plus', 'data-graph-zoom="1"')}
        ${circular('Đưa về mốc chính', 'reset', 'data-graph-reset')}
      </div>
    </div>
    <div class="diagram" tabindex="0" role="region" aria-label="Sơ đồ kéo và thu phóng">
      <svg aria-label="Các mốc và quan hệ" role="group" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><marker id="${marker}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10Z" fill="var(--bronze)"/></marker></defs>${paths}
      ${nodes}</svg>
    </div>
  `;
  const area = $('.diagram', parent),
    drawing = $('svg', area);
  let scale = 1,
    selected = focus;
  function pan(id) {
    const point = pos.get(id);
    if (!point) return;
    area.scrollLeft = (point.x + 95) * scale - area.clientWidth / 2;
    area.scrollTop = (point.y + 58) * scale - area.clientHeight / 2;
  }
  function highlight(id, step) {
    selected = id;
    const relevant = step ? [step] : chain(id, links);
    const bright = new Set([id, ...relevant.flatMap(c => [c.fromEventId, c.toEventId])]);
    $$('[data-edge]', area).forEach(el =>
      el.classList.toggle('muted-edge', !relevant.some(c => c.id === el.dataset.edge))
    );
    $$('[data-node]', area).forEach(el => {
      el.setAttribute('aria-pressed', String(el.dataset.node === id));
      el.classList.toggle('dim', !bright.has(el.dataset.node));
    });
    pan(id);
  }
  function zoom(value) {
    scale = Math.max(0.5, Math.min(1.75, value));
    $('output', parent).textContent = scale * 100 + '%';
    drawing.style.width = width * scale + 'px';
    drawing.style.height = height * scale + 'px';
    pan(selected);
  }
  $$('[data-graph-zoom]', parent).forEach(b =>
    b.addEventListener('click', () => zoom(scale + Number(b.dataset.graphZoom) * 0.25))
  );
  $('[data-graph-reset]', parent).addEventListener('click', () => {
    zoom(1);
    highlight(focus);
    onSelect?.(focus);
  });
  function choose(node) {
    const id = node.dataset.node;
    highlight(id);
    onSelect?.(id);
  }
  const isClick = dragScroll(area);
  on(area, 'click', '[data-node]', (el, event) => {
    if (isClick(event)) choose(el);
  });
  on(area, 'keydown', '[data-node]', (el, e) => {
    if (['Enter', ' '].includes(e.key)) {
      e.preventDefault();
      choose(el);
    }
  });
  const observer = new ResizeObserver(() => {
    if (!area.isConnected) observer.disconnect();
    else pan(selected);
  });
  observer.observe(area);
  zoom(1);
  highlight(focus);
  return { highlight, pan };
}
