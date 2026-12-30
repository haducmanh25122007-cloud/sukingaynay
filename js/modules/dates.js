// Định dạng mốc theo độ chính xác của ngày trong tư liệu.
export function milestoneDate(value) {
  const [year, month, day] = value.split('-');
  return day ? [day, month, year].join('.') : month ? month + '.' + year : year;
}
