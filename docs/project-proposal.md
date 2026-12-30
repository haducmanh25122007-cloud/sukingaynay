# Đề xuất dự án TimeLine

**BTL-09 · Phát triển ứng dụng Web cơ bản · CSE122-67ANM01**

Nhóm Sử Ký Ngày Nay · Mã VJZUD4 · Sản phẩm Sử Ký Số

## Vấn đề cần giải quyết

Một học sinh có thể nhớ ngày 7/5/1954 nhưng chưa giải thích được vì sao chiến thắng Điện Biên Phủ ảnh hưởng đến Hội nghị Genève. Giáo viên cần đặt ảnh, mốc và mối quan hệ cạnh nhau, sau đó xem học sinh có lập luận được bằng chứng cứ hay không. Website tổ chức hoạt động này thành một chuỗi học tập có phản hồi.

## Bốn kỹ năng truyền đạt

| Kỹ năng | Nhiệm vụ học tập | Dấu hiệu hoàn thành |
|---|---|---|
| Kể lại theo trình tự | Xếp các mốc 1945, 1946, 1954 lên trục và kể lại bước chuyển giữa các giai đoạn | Nêu đúng thứ tự, đối tượng và bối cảnh |
| Đọc và chú giải tư liệu | Mở ảnh, xác định chủ thể, tác giả và thời điểm chụp | Phân biệt ảnh sự kiện với ảnh di tích hoặc hiện vật chụp về sau |
| Giải thích nhân quả | Chọn nút, đi theo mũi tên và giải thích nhãn quan hệ | Phân biệt điều kiện, tác động trực tiếp và kết quả |
| Trình bày lập luận | Trả lời câu hỏi theo đoạn tư liệu rồi viết bài tự luận | Dùng dẫn chứng, nêu nhận định, đối chiếu lời giải hoặc phản hồi của giáo viên |

Bốn cách truyền đạt trên được đối chiếu với [mục 11](https://vietcodedi.id.vn/projects/topics/9#muc-12) của đề tài. Xem [phân công và quy trình Git](team-assignment.md) cho mục 15 và 16. Trang học phần yêu cầu đăng nhập.

## Phạm vi và tiêu chí nghiệm thu

- **Khách** xem triển lãm, lọc theo chủ đề, mở ảnh và thử một câu trước khi đăng ký.
- **Học sinh** có góc học tập cá nhân, trục và đồ thị tương tác, ôn thi theo đề, bài tự luận lưu nháp và phản hồi.
- **Giáo viên** quản lý học liệu, dựng trình tự, kiểm tra quan hệ không tạo chu trình, giao việc theo lớp và duyệt câu hỏi.
- **Quản trị viên** kiểm soát tài khoản, lớp, chủ đề, bộ sách, nguồn dữ liệu và tình huống lỗi.

Nghiệm thu theo [danh mục màn hình](screen-list.md) và [biên bản QA](qa-report.md). Một bài thực hành điển hình kết thúc khi giáo viên đã chấm bài của học sinh và học sinh đọc được đúng điểm, nhận xét vừa lưu.

## Kiến trúc

1. `index.html` và 22 tệp trong `pages/` cung cấp khung HTML có vùng chính, đầu trang, chân trang và liên kết bỏ qua điều hướng. `js/theme.js` đọc giao diện trước khi dựng màn hình.
2. `js/main.js` tải dữ liệu, kiểm tra vai trò bằng `js/auth.js`, gọi `js/ui.js` tạo điều hướng rồi nạp mô-đun theo `data-module`. Đường dẫn tương đối cho phép chạy dưới thư mục con trên Pages.
3. `js/modules/` tách nghiệp vụ. `graph.js` duyệt đồ thị và bố trí SVG, `scoring.js` tính điểm, `ai-assistant.js` điều khiển quy trình duyệt gợi ý. Biểu đồ và mũi tên dựng trực tiếp từ dữ liệu.
4. `js/api.js` ưu tiên API khi có cấu hình. Mặc định, ứng dụng lấy bản mẫu một lần rồi lưu thay đổi vào `localStorage`. `sessionStorage` giữ người dùng của từng thẻ trình duyệt. Bản nháp, cờ đánh dấu và ghi chú gắn theo tài khoản.

## Mô hình dữ liệu

| Thực thể | Trường và quan hệ chính | Quy tắc |
|---|---|---|
| `users` | `id, name, email, role, className, learned, readIds` | Email duy nhất. Vô hiệu hóa giữ lại bài làm |
| `periods` | `id, title, start, end, books, image` | Sáu chủ đề ban đầu. Mỗi chủ đề có ít nhất một bộ sách |
| `events` | `periodId, date, year, figures, summary, detail, meaning, image, textbookRefs` | Ngày có độ chính xác theo năm, tháng hoặc ngày. Ảnh trỏ tới danh mục ảnh cục bộ |
| `timelines` | `periodId, eventIds` | Mảng ID có thứ tự. Một mốc dùng được trên nhiều trục |
| `causalityLinks` | `fromEventId, toEventId, label, explanation` | Cạnh có hướng. Khi nối kiểm tra vòng lặp và thứ tự thời gian |
| `quizQuestions` | `type, options, answer, examYear, examCode, number, sourceUrl, relatedEventId, textbookRefs` | Lựa chọn dùng chỉ số 0–3, đúng/sai dùng bốn giá trị logic |
| `quizResults` | `userId, mode, questionIds, answers, score, createdAt` | Một lần nộp tạo một kết quả. Mã lượt làm giúp tránh ghi lặp |
| `assignments` | `teacherId, className, due, relatedEventId, instructions` | Hiện theo lớp. Khóa lớp nhận khi đã có bài nộp |
| `submissions` | `assignmentId, userId, text, submittedAt, score, feedback, status` | Bài đã nộp chuyển từ `submitted` sang `graded` khi chấm |

## Quy tắc học tập

Đề 0801 chấm 0,25 điểm cho mỗi câu phần I. Ở phần II, từng nhóm có 0, 1, 2, 3 hoặc 4 ý đúng nhận 0, 0,1, 0,25, 0,5 hoặc 1 điểm. Lượt luyện rút gọn quy đổi theo tổng điểm tối đa thực tế. Phân tích chỉ hiện chủ đề có câu trong lượt làm. Từ 75% số điểm của chủ đề được xếp vào nhóm điểm mạnh. Danh sách ôn sai lấy lần trả lời gần nhất của từng câu, tính cả câu bỏ trống.

Dữ liệu lịch sử, số bài và đề thi được mô tả trong [hồ sơ học liệu](learning-sources.md). Các câu do giáo viên duyệt mang mã `GV` và chỉ đi vào phần luyện. Bản mẫu không cung cấp dịch vụ xác thực phía máy chủ, gửi thư thật hoặc giám sát kỳ thi.
