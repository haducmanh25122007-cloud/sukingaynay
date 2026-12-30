# Quay OBS cho 23 màn hình

[Mục 18 của đề tài](https://vietcodedi.id.vn/projects/topics/9#muc-19) yêu cầu mỗi giao diện đã duyệt có một video riêng. Bảng này lập kế hoạch cho 23 màn hình trong kho. Tên tệp là tên dự kiến. Video, đường dẫn task và bằng chứng commit do từng thành viên bổ sung sau khi quay.

1. Hiện khuôn mặt, sử dụng giọng nói của mình, nêu tên, vai trò và mã task.
2. Mở bản Figma hoặc Canva của nhóm và giải thích cách bố trí. [Ảnh giao diện](../design/mockups/README.md) hỗ trợ đối chiếu. Xem [tình trạng tệp thiết kế](../design/figma-link.txt).
3. Mở đúng tệp HTML, CSS và JavaScript. Theo dõi `data-module` từ [main.js](../js/main.js) đến `render()`, giải thích phần nào đọc và phần nào ghi dữ liệu. Thử trên cả khổ rộng và khổ hẹp.
4. Minh họa luồng trong bảng, giải thích điều khiển, trạng thái và dữ liệu sau thao tác. Thực hiện một thay đổi có ích ngay trong phạm vi được giao, lưu và chạy lại. Các bài tập trong bảng là gợi ý để luyện tập.
5. Dùng tài khoản cá nhân để commit và đẩy phần mình thực sự chỉnh. Nêu task, nhánh và mã commit. Che thông tin đăng nhập. Làm lại một thao tác do nhóm hoặc giảng viên yêu cầu và gắn video vào task tương ứng.

## SV1 · TRAN ANH TAI · 2551271212

`feature/sv1-student-visitor` · [Kiểu giao diện chính](../css/sv1-visitor-student.css) · [Responsive](../css/responsive.css) · [Biểu mẫu đăng ký dùng chung](../css/common.css)

| Tệp video | Mã cần mở | Luồng cần giải thích | Bài tập làm lại |
|---|---|---|---|
| `SV1-01-student-timeline.mp4` | [student-timeline.html](../pages/student-timeline.html) · [timeline.js](../js/modules/timeline.js) | Lọc theo bộ sách, chọn một mốc và mở ảnh | Thêm một khoảng năm và thử cả hai biên |
| `SV1-02-index.mp4` | [index.html](../index.html) · [home.js](../js/modules/home.js) | Chọn năm ở ảnh bìa và mở đúng mốc | Đổi thứ tự trưng bày rồi kiểm tra liên kết |
| `SV1-03-visitor-preview.mp4` | [visitor-preview.html](../pages/visitor-preview.html) · [visitor.js](../js/modules/visitor.js) | Lọc chủ đề, mở ảnh và trả lời câu mẫu | Đổi số ảnh hiển thị ban đầu |
| `SV1-04-register.mp4` | [register.html](../pages/register.html) · [register.js](../js/modules/register.js) | Thử nhập mật khẩu không khớp rồi đăng ký | Thêm gợi ý định dạng họ tên |
| `SV1-05-student-dashboard.mp4` | [student-dashboard.html](../pages/student-dashboard.html) · [student.js](../js/modules/student.js) | Đối chiếu tiến độ với các mốc đã học | Đổi số điểm gần đây hiển thị |
| `SV1-06-student-causality.mp4` | [student-causality.html](../pages/student-causality.html) · [causality.js](../js/modules/causality.js) | Chọn nút và đi qua từng quan hệ | Đổi nhãn bước cuối và thử phím Enter |
| `SV1-07-student-quiz.mp4` | [student-quiz.html](../pages/student-quiz.html) · [quiz.js](../js/modules/quiz.js) | Thi thử, đánh dấu rồi xem lại câu sai | Thêm mô tả khi bộ lọc trả về 0 câu |
| `SV1-08-student-submission.mp4` | [student-submission.html](../pages/student-submission.html) · [submission.js](../js/modules/submission.js) | Lưu nháp, tải lại, nộp và xem điểm | Thêm chỉ báo độ dài bên cạnh bộ đếm từ |

## SV2 · PHAN TAT QUAN · 2551271203

`feature/sv2-teacher-api` · [Kiểu giao diện chính](../css/sv2-teacher.css) · [Lưu dữ liệu](../js/api.js) · [Trợ lý](../js/modules/ai-assistant.js)

| Tệp video | Mã cần mở | Luồng cần giải thích | Bài tập làm lại |
|---|---|---|---|
| `SV2-01-teacher-causality-build.mp4` | [teacher-causality-build.html](../pages/teacher-causality-build.html) · [teacher-causality.js](../js/modules/teacher-causality.js) | Nối hai mốc và thử tạo chu trình ngược | Đổi thông báo khi chọn trùng hai mốc |
| `SV2-02-teacher-dashboard.mp4` | [teacher-dashboard.html](../pages/teacher-dashboard.html) · [teacher.js](../js/modules/teacher.js) | Đối chiếu số bài chờ chấm với danh sách | Thêm chỉ dẫn khi hàng đợi rỗng |
| `SV2-03-teacher-event-manage.mp4` | [teacher-event-manage.html](../pages/teacher-event-manage.html) · [teacher-events.js](../js/modules/teacher-events.js) | Sửa sự kiện, xem gợi ý rồi lưu trữ và khôi phục | Thêm bộ lọc theo năm diễn ra sự kiện |
| `SV2-04-teacher-timeline-build.mp4` | [teacher-timeline-build.html](../pages/teacher-timeline-build.html) · [teacher-timeline.js](../js/modules/teacher-timeline.js) | Thêm, di chuyển và lưu mốc trên trục mới | Thêm số lượng mốc vào tiêu đề xem trước |
| `SV2-05-teacher-assignment.mp4` | [teacher-assignment.html](../pages/teacher-assignment.html) · [teacher-assignment.js](../js/modules/teacher-assignment.js) | Giao bài, chấm, phản hồi và duyệt câu hỏi | Thêm số bài khớp bộ lọc trạng thái |

## SV3 · HA DUC MANH · 2551271180

`feature/sv3-admin-foundation` · [Kiểu giao diện chính](../css/sv3-admin.css) · [Khung trang](../css/style.css) · [Điều hướng](../js/ui.js) · [Xác thực](../js/auth.js)

| Tệp video | Mã cần mở | Luồng cần giải thích | Bài tập làm lại |
|---|---|---|---|
| `SV3-01-admin-user-management.mp4` | [admin-user-management.html](../pages/admin-user-management.html) · [admin-users.js](../js/modules/admin-users.js) | Gán vai trò và vô hiệu hóa tài khoản mẫu khác | Thêm bộ đếm theo vai trò |
| `SV3-02-admin-dashboard.mp4` | [admin-dashboard.html](../pages/admin-dashboard.html) · [admin.js](../js/modules/admin.js) | Đọc biểu đồ và nhật ký thao tác | Đổi số hoạt động hiển thị và nhãn tương ứng |
| `SV3-03-admin-config.mp4` | [admin-config.html](../pages/admin-config.html) · [admin-config.js](../js/modules/admin-config.js) | Thử tắt hết sách, xử lý lỗi và đổi nguồn API | Thêm mô tả dưới trường URL |
| `SV3-04-login.mp4` | [login.html](../pages/login.html) · [common-pages.js](../js/modules/common-pages.js) | Đăng nhập nhanh, sai mật khẩu và quay về trang đích | Đổi thứ tự nút theo vai trò |
| `SV3-05-forgot-password.mp4` | [forgot-password.html](../pages/forgot-password.html) · [common-pages.js](../js/modules/common-pages.js) | Thử mã sai rồi dùng đúng mã mô phỏng | Bổ sung nhắc hạn dùng mã |
| `SV3-06-profile.mp4` | [profile.html](../pages/profile.html) · [common-pages.js](../js/modules/common-pages.js) | Sửa hồ sơ và tải lại để kiểm chứng | Bổ sung gợi ý giới hạn độ dài tên |
| `SV3-07-settings.mp4` | [settings.html](../pages/settings.html) · [common-pages.js](../js/modules/common-pages.js) | Đổi chủ đề và thử trạng thái dữ liệu rỗng | Thêm giải thích cho tùy chọn giao diện |
| `SV3-08-notifications.mp4` | [notifications.html](../pages/notifications.html) · [common-pages.js](../js/modules/common-pages.js) | Đánh dấu đã đọc và mở bài được chấm | Đổi thông báo khi không còn tin mới |
| `SV3-09-403.mp4` | [403.html](../pages/403.html) · [common-pages.js](../js/modules/common-pages.js) | Mở trang sai quyền rồi trở về đúng vai trò | Điều chỉnh mô tả theo vai trò hiện tại |
| `SV3-10-404.mp4` | [404.html](../pages/404.html) · [common-pages.js](../js/modules/common-pages.js) | Thử đường dẫn quay lại trang chủ | Bổ sung một liên kết về trang khám phá |

## Bản trình diễn chung để luyện tập

Phần này giúp nhóm tập nối các vai trò trước buổi bảo vệ. Vẫn cần ghi riêng từng video trong ba bảng trên.

**Thời lượng gợi ý 8 phút 30 giây.** Dùng một hồ sơ trình duyệt riêng cho buổi quay. Phần thực hành theo một câu hỏi xuyên suốt. Chiến thắng Điện Biên Phủ đã tác động thế nào đến vị thế đàm phán của Việt Nam tại Genève?

### Chuẩn bị

- Dùng một nguồn ghi cửa sổ trình duyệt và một nguồn micro. Khung hình 1920 × 1080, 30 khung hình/giây. Chọn vùng trình duyệt rõ chữ, kiểm tra tiếng 15 giây trước khi quay và tắt thông báo cá nhân.
- Mở bản tích hợp đã thử trên máy theo [README](../README.md). Sau khi phát hành, kiểm tra đúng phiên bản trên [GitHub Pages](https://haducmanh25122007-cloud.github.io/cse122-timeline-teamSuKiNgayNay/). Đảm bảo nguồn dữ liệu đang để trống và kịch bản đang ở chế độ bình thường.
- Trên hồ sơ thử mới, chọn **Học sinh** và kiểm tra bài “Điện Biên Phủ và bàn đàm phán Genève” của lớp 12A1 còn ở trạng thái chưa nộp. Dùng cùng địa chỉ web và cùng hồ sơ trình duyệt khi chuyển vai trò.
- Chuẩn bị một đoạn tự luận của nhóm theo tiêu chí của bài. Không đưa thông tin cá nhân, màn hình đăng nhập GitHub hoặc mật khẩu thật vào bản ghi.

### Kịch bản quay

| Thời gian | Người trình bày | Thao tác trên màn hình | Ý chính cần nói |
|---|---|---|---|
| 00:00–00:35 | SV1 | Mở trang chủ, chuyển ảnh, chọn chủ đề giải phóng dân tộc | Giới thiệu nhóm, đề tài và câu hỏi về mối quan hệ giữa chiến trường với bàn đàm phán |
| 00:35–01:15 | SV1 | Vào Kho tư liệu, mở ảnh, xem kích thước gốc và chú thích | Nêu chủ thể, tác giả và giấy phép. Phân biệt ảnh thời điểm diễn ra sự kiện với ảnh hiện vật tại bảo tàng |
| 01:15–02:10 | SV1 | Đăng nhập học sinh, tìm “Điện Biên Phủ”, đổi bộ sách, đổi trục ngang/dọc, đánh dấu đã học | Cùng một mốc dẫn về bài tương ứng của từng bộ. Mở AI-1, kiểm tra câu tóm tắt và lưu ghi chú |
| 02:10–02:55 | SV1 | Mở chuỗi nhân quả, chọn Genève, thử từng bước. Bật AI-2 với trạng thái chưa chắc chắn | Giải thích một mũi tên bằng dẫn chứng. Chỉnh bản đề xuất để mở nút chấp nhận |
| 02:55–04:00 | SV1 | Vào luyện tập, chọn câu đúng/sai, xem lời giải và mở mốc. Nộp lượt luyện. Mở thi thử, đánh dấu câu đầu, chuyển sang phần II, nộp và xem kết quả | Trình bày 50 phút, cách tính điểm theo nhóm ý, thống kê sáu chủ đề và ôn câu sai. Nêu rõ nếu chỉ làm một phần của đề khi quay |
| 04:00–04:35 | SV1 | Mở bài tự luận về Genève, nhập bài, tải lại, xác nhận nộp | Bản nháp được phục hồi và bài đã nộp không còn cho sửa |
| 04:35–05:35 | SV2 | Chuyển sang giáo viên, mở một mốc, dựng trục hai mốc. Thử nối ngược Genève → Điện Biên Phủ | Xem trước thứ tự trực tiếp, nhận biết cảnh báo chu trình. Hủy thao tác thử để giữ dữ liệu |
| 05:35–06:40 | SV2 | Mở bài vừa nộp theo tên Nguyễn Minh Anh, chấm điểm và phản hồi. Mở ngân hàng câu hỏi, cho AI-3 tạo một bản nháp | Kiểm tra bốn lựa chọn trước khi duyệt. Câu giáo viên mang mã GV, tách khỏi mã đề 0801 |
| 06:40–07:35 | SV3 | Đăng nhập quản trị, xem biểu đồ, tìm tài khoản và mở cấu hình từng bộ sách. Mô phỏng lỗi, bấm Thử lại | Giải thích dữ liệu cục bộ, API tùy chọn và cách phục hồi. Tránh khôi phục mẫu lúc này để giữ bài đã chấm |
| 07:35–08:10 | SV3 | Về vai trò học sinh, mở thông báo và đọc lại điểm. Chuyển sang giao diện tối và khổ 390 px | Kiểm chứng phản hồi xuyên vai trò và bố cục trên điện thoại |
| 08:10–08:30 | Cả nhóm | Hiện [hồ sơ QA](qa-report.md), lịch sử PR và URL Pages | Nêu giới hạn của mô phỏng, cách tra nguồn và kết quả kiểm thử |

## Kiểm tra bản ghi

Nghe lại phần đầu, lúc chuyển người nói và đoạn kết. Dừng tại một câu đúng/sai để kiểm tra độ rõ của chữ. Bảo đảm thấy được mốc 7/5/1954, nhãn quan hệ, điểm giáo viên nhập và cùng điểm đó ở phía học sinh. Có thể ghi MKV rồi dùng chức năng remux của OBS để tạo MP4. Tên tệp gợi ý là `BTL09_VJZUD4_SuKyNgayNay.mp4`.
