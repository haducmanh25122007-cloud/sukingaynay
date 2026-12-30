# Sử Ký Số

**TimeLine · BTL-09** là website học Lịch sử qua ảnh tư liệu, trục thời gian và sơ đồ nhân quả. Học sinh có thể đi từ một đáp án sai về đúng mốc kiến thức, rồi dùng tư liệu để viết bài. Giáo viên biên tập nội dung, giao bài và phản hồi ngay trên cùng bộ dữ liệu.

[Trải nghiệm trên GitHub Pages](https://haducmanh25122007-cloud.github.io/cse122-timeline-teamSuKiNgayNay/) · [Đăng nhập nhanh](https://haducmanh25122007-cloud.github.io/cse122-timeline-teamSuKiNgayNay/pages/login.html) · [Ảnh giao diện](design/mockups/README.md) · [Kịch bản bảo vệ](docs/obs-video-script-guide.md)

![Trang chủ với ảnh tư liệu Điện Biên Phủ](design/mockups/index-1440-light.jpg)

## Thành viên và phạm vi

| Thành viên | Phạm vi | Số trang |
|---|---|---:|
| TRAN ANH TAI · 2551271212 · Nhóm trưởng | Khách, học sinh và responsive | 8 |
| PHAN TAT QUAN · 2551271203 | Giáo viên, Mock API và review PR | 5 |
| HA DUC MANH · 2551271180 | Quản trị, các trang chung, tích hợp và phát hành | 10 |

Xem [phân công](docs/team-assignment.md), [danh mục 23 trang](docs/screen-list.md) và [video cần quay](docs/obs-video-script-guide.md). Các liên kết GitHub Pages luôn phản ánh bản đã phát hành từ `main`. Dùng máy chủ cục bộ để xem bản đang làm trên nhánh.

## Khám phá triển lãm

Dùng mũi tên ở ảnh bìa để chuyển qua bốn sự kiện hoặc chọn thẳng năm 1945, 1954, 1973 hay 1975. Mở tên sự kiện để xem tư liệu, tác giả và bối cảnh. Thanh đọc ở mép trên theo dõi vị trí cuộn. Nếu thiết bị bật giảm chuyển động, nội dung sẽ hiện ngay.

Giao diện sử dụng xanh ngọc, vàng đồng, Playfair Display và Be Vietnam Pro. Xem [quy tắc thiết kế và ba mẫu tham khảo](design/design-system.md) cùng [ảnh điện thoại](design/mockups/index-390-light.jpg). Ảnh nền và biểu tượng nằm trong kho, tách riêng khỏi 20 ảnh JPEG ở thư viện lịch sử.

## Thử trong ba phút

1. Chọn **Đăng nhập → Học sinh → Trục thời gian**. Tìm “Điện Biên Phủ”, mở ảnh và xem thông tin tác giả. Chuyển giữa ba bộ sách để xem số bài của từng bộ.
2. Mở **Xem chuỗi nhân quả**. Chọn **Truy vết từng bước** để đọc quan hệ giữa chiến thắng ngày 7/5/1954 và việc đàm phán tại Genève.
3. Vào **Ôn thi THPT → Luyện tập**. Chọn năm và loại câu hỏi, trả lời rồi theo liên kết trong lời giải về đúng mốc. Đề bấm giờ dùng mã 0801 năm 2025, gồm 24 câu chọn đáp án và 4 nhóm đúng/sai, thời gian 50 phút.
4. Trong **Bài tập**, lưu nháp và nộp một bài. Đăng xuất ở ảnh đại diện, chọn **Giáo viên → Bài tập → Chấm bài**. Cho điểm, nhận xét và mở lại tài khoản học sinh để xem phản hồi.
5. Chọn **Quản trị viên → Cấu hình → API và dữ liệu** để thử trạng thái tải, rỗng hoặc lỗi. Khôi phục mẫu sẽ thay dữ liệu thực hành trên trình duyệt và kết thúc phiên hiện tại.

## Chạy cục bộ

Mở terminal trong thư mục chứa `index.html`. Chế độ mặc định chỉ cần Python 3 và trình duyệt hiện đại.

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Truy cập [trang chủ cục bộ](http://127.0.0.1:8000/). Mở qua HTTP để trình duyệt nạp được ES Modules và JSON. GitHub Pages phục vụ trực tiếp các tệp trong nhánh `main`. Bootstrap 6.0.0-alpha.2 được tham chiếu từ jsDelivr. Phông và ảnh nằm trong kho.

### Tài khoản thực hành

Bốn nút đăng nhập nhanh tương ứng với Khách, Học sinh, Giáo viên và Quản trị viên. Khách không cần tài khoản. Ba tài khoản mẫu dưới đây dùng mật khẩu `SuKy2026!`.

| Vai trò | Email | Thao tác chính |
|---|---|---|
| Học sinh | `student@sukiso.example` | Học theo mốc, luyện thi, nộp bài lớp 12A1 |
| Giáo viên | `teacher@sukiso.example` | Dựng bài giảng, giao bài, chấm điểm |
| Quản trị viên | `admin@sukiso.example` | Gán lớp và vai trò, cấu hình sách và nguồn dữ liệu |

Đây là bài thực hành frontend. Phiên đăng nhập, phân quyền, mã khôi phục và ba trợ lý đều được mô phỏng ở phía trình duyệt. Chỉ dùng thông tin mẫu. Trên Pages, dữ liệu dùng chung giữa các vai trò trong cùng hồ sơ trình duyệt và cùng địa chỉ web. Hai máy khác nhau cần một API dùng chung để thấy dữ liệu của nhau.

### JSON Server tùy chọn

Dùng Node.js 22 trở lên và mở terminal thứ hai. Lệnh `npm ci` cài các công cụ phát triển theo `package-lock.json`.

```powershell
npm ci
npm run api
```

Đặt nguồn dữ liệu trong trang quản trị thành `http://127.0.0.1:3001` khi dùng máy chủ cục bộ. Lệnh `npm run api` chạy JSON Server 0.17.4 trực tiếp trên `db.json` và các thao tác ghi sẽ thay đổi tệp đó. Khi cần giữ nguyên bản mẫu, có thể chạy trên một bản sao riêng.

```powershell
New-Item -ItemType Directory -Force test-results
Copy-Item db.json test-results/demo.json
npx json-server --watch test-results/demo.json --port 3001 --host 127.0.0.1
```

Để trống URL để quay lại dữ liệu trên thiết bị. Một MockAPI tương thích cần hỗ trợ GET danh sách, POST và PUT theo `id` cho cả chín danh mục. Với Pages, dùng dịch vụ HTTPS cho phép CORS. Nếu tải API không thành công, ứng dụng dùng bản đã lưu trên máy hoặc `assets/data/db.json`. Khi ghi từ xa thất bại, giao diện báo lỗi để người dùng thử lại. Hai nguồn không tự hợp nhất. Nút khôi phục không sửa máy chủ từ xa.

## Dữ liệu và kiểm thử

| Danh mục | Số bản ghi ban đầu | Danh mục | Số bản ghi ban đầu |
|---|---:|---|---:|
| `users` | 9 | `quizQuestions` | 60 |
| `periods` | 6 | `quizResults` | 6 |
| `events` | 51 | `assignments` | 6 |
| `timelines` | 6 | `submissions` | 8 |
| `causalityLinks` | 34 | Ảnh JPEG lưu kèm | 20 |

60 câu giữ mã đề, số câu, giải thích và liên hệ bài học ở ba bộ sách. Phần trích dẫn và bảng tư liệu được lược thuật có xuất xứ. Các mốc, câu hỏi và liên kết có thể tra cứu trong [hồ sơ học liệu](docs/learning-sources.md). Bài làm và điểm mẫu là dữ liệu minh họa.

```powershell
npm ci
npm test
npm run qa:scroll
npm run qa:interaction
```

Bộ thử ưu tiên Chrome đã cài. Nếu máy chưa có Chrome, dùng `npx playwright install chromium`. Có thể chạy riêng `npm run check`, `npm run qa` và `npm run journeys`. Hai lệnh sau kiểm tra cuộn tới chân trang, đổi ảnh khi mạng chậm, giảm chuyển động và đồng hồ thi. Ma trận tạo ảnh toàn trang và báo cáo tại `test-results/`. Đặt `$env:MOCKUPS='1'` trước khi chạy để lưu lại bộ ảnh trình bày trong `design/mockups/`.

## Tài liệu bàn giao

| Nội dung | Tệp |
|---|---|
| Mục tiêu, kiến trúc, bốn kỹ năng và mô hình dữ liệu | [Đề xuất dự án](docs/project-proposal.md) |
| Đường dẫn và tiêu chí kiểm tra | [23 màn hình](docs/screen-list.md) |
| CSE122-67ANM01 · Sử Ký Ngày Nay · VJZUD4 | [Phân công nhóm](docs/team-assignment.md) |
| Trợ lý mô phỏng, cách duyệt và giới hạn | [Báo cáo sử dụng AI](docs/ai-usage-report.md) |
| Giấy phép ảnh và xuất xứ | [20 ảnh tư liệu và ảnh nền](docs/image-attributions.md) |
| Bảng màu, phông, bố cục và quy tắc tương tác | [Hệ thống thiết kế](design/design-system.md) · [Tình trạng Figma](design/figma-link.txt) |
| Phạm vi kiểm tra và cách tái hiện | [Biên bản QA](docs/qa-report.md) |

Kho [cse122-timeline-teamSuKiNgayNay](https://github.com/haducmanh25122007-cloud/cse122-timeline-teamSuKiNgayNay) sử dụng nhánh tính năng, tích hợp qua `dev` và phát hành từ `main`. Toàn bộ thay đổi có thể tra cứu trong [lịch sử Pull Request](https://github.com/haducmanh25122007-cloud/cse122-timeline-teamSuKiNgayNay/pulls?q=is%3Apr+is%3Amerged).
