// Cung cấp tên và danh sách mốc cho công cụ biên tập.
import { events } from '../ui.js';
import { byId } from '../api.js';

const eventOptions = () =>
  events()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(e => [e.id, e.year + ' · ' + e.title]);
const eventName = id => byId('events', id)?.title || 'Mốc đã lưu trữ';
export { eventOptions, eventName };
