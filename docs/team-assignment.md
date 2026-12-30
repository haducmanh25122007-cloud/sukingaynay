# Phân công nhóm Sử Ký Ngày Nay

**VJZUD4 · CSE122-67ANM01 · BTL-09**

Đã đối chiếu [mục 15 về phân công](https://vietcodedi.id.vn/projects/topics/9#muc-16), [mục 16 về GitHub](https://vietcodedi.id.vn/projects/topics/9#muc-17) và [mục 18 về OBS](https://vietcodedi.id.vn/projects/topics/9#muc-19) trong Chrome bằng phiên học phần ngày 28/12/2026. Đề bài quy định vai trò của SV1, SV2, SV3. Tên, mã số, nhánh và thứ tự tích hợp do nhóm chọn.

| Thành viên | MSSV | Trang | Trách nhiệm và nhánh |
|---|---|---:|---|
| SV1 · TRAN ANH TAI · Nhóm trưởng | 2551271212 | 8 | Khách, học sinh, ảnh tư liệu và responsive cho cả nhóm · `feature/sv1-student-visitor` |
| SV2 · PHAN TAT QUAN | 2551271203 | 5 | Giáo viên, Mock API, dữ liệu, trợ lý và review PR · `feature/sv2-teacher-api` |
| SV3 · HA DUC MANH | 2551271180 | 10 | Quản trị, bảy trang chung, bố cục, điều hướng, khả năng tiếp cận, QA và phát hành · `feature/sv3-admin-foundation` |

## Quy tắc làm việc

- Mỗi tệp có một người phụ trách. Khi cần thay đổi tệp dùng chung, ghi đề nghị trong task để người sở hữu sửa. Người khác được nhập mô-đun và dùng chức năng hiện có.
- SV1 quản lý `sv1-visitor-student.css`, `responsive.css` và mã trang khách, học sinh. SV2 quản lý `sv2-teacher.css`, mã giáo viên, trợ lý, hai tệp dữ liệu, tầng API và công cụ soạn học liệu. SV3 quản lý `sv3-admin.css`, các kiểu dùng chung, khung trang, xác thực và kiểm thử. Xem [kiểm kê màn hình](screen-list.md) và [kịch bản từng video](obs-video-script-guide.md).
- Tạo task, tách nhánh từ `dev`, hiểu và thử mã, commit theo từng thay đổi, đẩy nhánh bằng tài khoản cá nhân và mở PR vào `dev`. Mô tả cách thử, ảnh, phạm vi và video. Ghi đúng người đã chỉnh sửa và khai báo [việc dùng AI](ai-usage-report.md).
- SV2 review phần của SV3 và SV1. SV3 hoặc SV1 review phần của SV2. Người khác xem và duyệt trước khi hợp nhất. Chọn thứ tự **SV3 → SV2 → SV1**. Sau khi tích hợp đủ, kiểm thử lại `dev` rồi mới mở PR từ `dev` vào `main`.
- Viết commit ngắn, mô tả thay đổi cụ thể với `feat:`, `fix:`, `style:`, `refactor:` hoặc `docs:`. Tránh nội dung chung chung và commit rỗng. Mỗi người tự thực hiện và giải thích ít nhất một luồng hoàn chỉnh từ giao diện đến dữ liệu, có phần sửa trực tiếp khi quay.

## Điểm giao nhau

- SV1 và SV2 thống nhất `event.id`, `textbookRefs` và cách sắp xếp `eventIds`. Kiểm tra một trục vừa lưu bằng tài khoản học sinh.
- SV2 và SV3 kiểm tra chín danh mục API, trạng thái lưu trữ và khôi phục. Dùng bản sao dữ liệu để thử ghi từ xa.
- SV3 và SV1 rà bố cục đầu trang, chân trang, nhãn điều khiển, SVG, khung ảnh và thứ tự hiển thị trên thiết bị nhỏ.
- Cả nhóm dùng cùng kịch bản nộp và chấm một bài. Đối chiếu điểm, nhận xét và thông báo ở cả hai đầu luồng.

## Lịch sử trước khi chia lại mã nguồn

Các PR dưới đây thuộc bản đã phát hành qua [PR số 10](https://github.com/haducmanh25122007-cloud/cse122-timeline-teamSuKiNgayNay/pull/10). Lịch sử này được giữ nguyên. Nhóm ghi bằng chứng riêng cho ba nhánh ở trên sau khi từng thành viên thực sự thao tác.

| PR vào `dev` | Nhánh tính năng | Phạm vi |
|---|---|---|
| [#1](https://github.com/haducmanh25122007-cloud/cse122-timeline-teamSuKiNgayNay/pull/1) | `feature/01-foundation` | Thiết kế, ảnh và tầng dùng chung |
| [#2](https://github.com/haducmanh25122007-cloud/cse122-timeline-teamSuKiNgayNay/pull/2) | `feature/02-data-sgk-thpt-exams` | Học liệu và đề thi |
| [#3](https://github.com/haducmanh25122007-cloud/cse122-timeline-teamSuKiNgayNay/pull/3) | `feature/03-visitor-auth-common` | Khách, xác thực và màn hình chung |
| [#4](https://github.com/haducmanh25122007-cloud/cse122-timeline-teamSuKiNgayNay/pull/4) | `feature/04-student-timeline-gallery` | Học sinh, trục thời gian và ảnh |
| [#5](https://github.com/haducmanh25122007-cloud/cse122-timeline-teamSuKiNgayNay/pull/5) | `feature/05-student-causality-svg` | Sơ đồ nhân quả |
| [#6](https://github.com/haducmanh25122007-cloud/cse122-timeline-teamSuKiNgayNay/pull/6) | `feature/06-student-thpt-quiz-submission` | Thi, luyện tập và tự luận |
| [#7](https://github.com/haducmanh25122007-cloud/cse122-timeline-teamSuKiNgayNay/pull/7) | `feature/07-teacher-portal` | Không gian giáo viên |
| [#8](https://github.com/haducmanh25122007-cloud/cse122-timeline-teamSuKiNgayNay/pull/8) | `feature/08-admin-portal-ai` | Quản trị và thử trợ lý |
| [#9](https://github.com/haducmanh25122007-cloud/cse122-timeline-teamSuKiNgayNay/pull/9) | `feature/09-docs-qa-release` | Kiểm thử tích hợp, hồ sơ và chuẩn bị phát hành |

Phát hành qua PR từ `dev` vào `main`. Xem [danh sách PR thực tế](https://github.com/haducmanh25122007-cloud/cse122-timeline-teamSuKiNgayNay/pulls?q=is%3Apr+is%3Amerged) để đối chiếu tác giả, người duyệt và các lần hợp nhất. Bảng phân công nêu trách nhiệm theo đặc tả của nhóm. Lịch sử Git ghi nhận tài khoản thực sự thao tác.
