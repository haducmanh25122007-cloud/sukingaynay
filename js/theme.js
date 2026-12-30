// Đặt giao diện trước khi trình duyệt vẽ trang.
// Đặt giao diện trước lần vẽ đầu tiên để tránh nháy nền sáng.
document.documentElement.dataset.theme =
  localStorage.getItem('skn.theme') === 'dark' ? 'dark' : 'light';
