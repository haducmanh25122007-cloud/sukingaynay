// Phân biệt thao tác kéo vùng cuộn với thao tác chọn một mốc.
export function dragScroll(area, { nativeTouch = false, threshold = 5 } = {}) {
  let start = null;
  let moved = false;
  area.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    moved = false;
    if (nativeTouch && event.pointerType === 'touch') return;
    start = { x: event.clientX, y: event.clientY, left: area.scrollLeft, top: area.scrollTop };
  });
  area.addEventListener('pointermove', event => {
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) < threshold) return;
    moved = true;
    area.setPointerCapture(event.pointerId);
    area.scrollTo(start.left - dx, start.top - dy);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
    area.addEventListener(type, () => {
      start = null;
    });
  }
  return event => !moved || event.detail === 0;
}
