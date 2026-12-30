# Biên bản kiểm thử Sử Ký Số

Ngày 28/12/2026 theo giờ máy kiểm thử (UTC+7). Chrome 160.0.8195.44 trên Windows. Playwright dùng hồ sơ tạm và ngôn ngữ tiếng Việt. Ma trận bố cục bật giảm chuyển động để chụp ảnh ổn định. Lượt cuộn và kiểm tra tương tác bật hiệu ứng.

## Phạm vi kiểm thử

Các số đo hiệu năng và bảng bên dưới ghi nhận bản thiết kế tại `8ecdf4c`. Khi kiểm tra bản chia theo vai trò, nhóm có thể chạy lại trên máy chủ Python phục vụ đúng thư mục đã ghép. Trong cửa sổ PowerShell thứ hai, đứng tại thư mục này và chạy các lệnh sau.

```powershell
npm ci
$env:BTL09_PORT = '8000'
npm test
npm run qa:scroll
npm run qa:interaction
Remove-Item Env:BTL09_PORT
```

Mỗi trang có một mô-đun chính, một stylesheet theo vai trò cùng các tệp dùng chung. Bộ thử kiểm tra thêm nhãn liên kết với trường nhập và thứ tự nạp CSS. `test-results/qa.json` lưu địa chỉ thực đã kiểm tra.

## Kiểm tra bản chia theo vai trò

Trước khi đóng gói, Chrome chạy đủ 138 trường hợp của 23 trang và 11 hành trình. Cả 74 liên kết nội bộ đều có đích, bao gồm hai liên kết đến kho ảnh và câu hỏi trên trang khám phá. So ảnh toàn trang với bản trước khi tách, 138 cặp có cùng kích thước. Sai khác trung bình tuyệt đối lớn nhất trên mỗi ảnh JPEG là 0,3322 trên thang 255. Phép so này không khẳng định từng pixel giống nhau.

Phân tích cây cú pháp CSS của dự án ghi nhận 799 quy tắc ngoài keyframes, 0 bộ chọn lặp trong cùng điều kiện và 21 biến gốc đều được dùng. Khi duyệt các trang, luồng nghiệp vụ và trạng thái bổ sung như đồng hồ dưới 5 phút, cả 799 quy tắc đều có phần tử tương ứng. Phép dò xét phần tử đích của hiệu ứng rê chuột và phần tử giả, không đo từng thuộc tính ở mọi trạng thái trình duyệt. Không tính CSS bên thứ ba.

Bảng tổng quan đi kèm ba ZIP lưu kết quả kiểm thử sau khi giải nén và ghép nhánh. Các lệnh kiểm tra toàn dự án cần đủ ba phần.

## Kết quả bản thiết kế trước khi chia

| Hạng mục | Kết quả quan sát |
|---|---|
| Ma trận 23 trang × 3 khổ × 2 giao diện | 138/138 ca đạt |
| Lỗi JavaScript, Console mức lỗi và HTTP ≥ 400 | 0 trong ma trận |
| Tải tài nguyên bị ngắt | 0 trong ma trận |
| Liên kết nội bộ duy nhất ở trạng thái mở trang | 74 địa chỉ, 24 tệp được kiểm tra qua HTTP, 0 đích hoặc điểm neo thiếu |
| Ảnh JPEG trong danh mục | 20/20 ảnh giải mã thành công, chiều rộng và chiều cao khớp thông tin ảnh |
| Ảnh bìa, dải tư liệu, họa tiết và vân giấy | 21/21 tệp WebP, SVG và PNG giải mã được trong Chrome |
| Tràn ngang toàn trang | 0 trường hợp. Trục và sơ đồ có vùng cuộn riêng |
| Biến gốc trong `css/tokens.css` | 21/21 có nơi sử dụng |
| Kịch bản nghiệp vụ | 11 hành trình đạt |
| Cuộn đến chân trang với hiệu ứng | 138/138 lượt, 433/433 phần tử đã kích hoạt, 0 lỗi và 0 cảnh báo |
| Ảnh bìa và dải năm | 24/24 lựa chọn ở 6 kích thước. Đúng ảnh, liên kết và năm. Căn giữa nút năm không tạo vùng cuộn riêng trong ảnh bìa |
| Bàn phím, đổi nhanh, giảm chuyển động, đồng hồ thi | 7/7 trường hợp trong bộ tương tác |
| Ảnh chụp để thuyết trình | [Bộ 38 ảnh](../design/mockups/README.md) |

## Điều kiện chạy

- Địa chỉ trong Chrome là `http://127.0.0.1:8080/`. Cổng 8080 trên máy đã có dịch vụ khác. Bộ thử giữ nguyên dịch vụ đó và chuyển yêu cầu trong hồ sơ Chrome tạm sang máy chủ loopback riêng. Khi cổng trống, bộ thử lắng nghe trực tiếp trên 8080.
- Khổ kiểm tra là 1440 × 960, 768 × 1024 và 390 × 844 pixel CSS. Tình huống tương tác chạy ở khổ phù hợp cho từng hành trình. Đây là mô phỏng độ rộng trên Chrome máy tính.
- Mỗi ca chờ tiêu đề, phông, giải mã các ảnh kể cả ảnh tải chậm và hai khung vẽ. Kiểm tra đường dẫn, giao diện, màu nền, vùng nội dung, chân trang hiển thị, một h1, ID duy nhất, nhãn biểu mẫu, nút, thuộc tính ảnh, vị trí mốc giữa trục và biên màn hình.
- Các bản gốc ảnh Genève 742 × 570, Cách mạng tháng Tám 640 × 384 và Berlin 661 × 498 nhỏ hơn 800 px. Giữ nguyên độ phân giải, không nội suy để tăng kích thước tệp. Thông tin chi tiết ở [hồ sơ ảnh](image-attributions.md).
- Liên kết trong các tệp Markdown được kiểm tra đường dẫn cục bộ. Các trang nguồn bên ngoài được mở riêng khi đối chiếu [học liệu](learning-sources.md). Đã dùng phiên đăng nhập học phần trên Chrome để đối chiếu [phân công](team-assignment.md) và yêu cầu video.

## Độ tương phản

Tỉ lệ tương phản giữa các màu đặc theo độ chói tương đối sRGB. Các giá trị này áp dụng cho từng cặp màu, chưa tính các nền ảnh có lớp phủ.

| Cặp màu | Sáng | Tối |
|---|---|---|
| Chữ chính trên nền trang | 13,28:1 | 16,03:1 |
| Liên kết trên nền thẻ | 7,55:1 | 9,69:1 |
| Chữ trắng trên nút xanh | 7,25:1 | 5,65:1 |
| Chữ xanh đậm trên nút vàng | 10,10:1 | 10,10:1 |

## Tương tác và hiệu năng

Bộ [kiểm tra cuộn](../tests/scroll.mjs) đi qua tất cả 23 trang ở sáu cặp kích thước và giao diện. Khổ 320 × 740, 768 × 1024, 1440 × 960 dùng giao diện sáng. Khổ 390 × 844, 691 × 917 và 1024 × 768 dùng giao diện tối. Kiểm tra từng bước cuộn, vị trí chân trang, ảnh, phần chữ bị cắt, trạng thái xuất hiện và thanh tiến độ. Kiểm tra bổ sung trang chủ ở 33 chiều rộng từ 320 đến 2560 px với bốn vai trò cho 132 trường hợp, không phát hiện chồng lấn trong các nhóm điều khiển đã đo.

Bộ [kiểm tra tương tác](../tests/interaction.mjs) giữ phản hồi ảnh năm 1945, chọn ngay 1973 rồi trả ảnh cũ về. Năm, ảnh và liên kết vẫn khớp lựa chọn cuối. Thử phóng ảnh khi rê chuột, bật giảm chuyển động ngay trên trang, xác minh không còn hiệu ứng đang chạy. Đồng hồ thi vẫn ở mép trên khi cuộn Phần II ở 320, 390, 768, 1024 và 1440 px.

| Khổ trang chủ | Đứng yên | Ba lượt cuộn | Trung vị khoảng cách giữa các khung |
|---|---|---|---|
| 1440 × 960 sáng | 60 fps | 60, 60, 60 fps | 16,7 ms |
| 390 × 844 tối | 60 fps | 60, 60, 60 fps | 16,7 ms |

Bảng ghi lần đo sau khi sửa vùng cuộn riêng của ảnh bìa. Trước đó, lượt đầu trên khổ 1440 px đạt 54 fps. Mỗi lượt ghi 128 lần gọi `requestAnimationFrame` sau khi đã tải ảnh và phông. Tính tốc độ trung bình trên 120 khoảng thời gian cuối. Đây là phép đo lịch vẽ của Chrome trên máy thử. Kết quả thay đổi theo thiết bị, tải của máy và lần cuộn. Khổ di động được mô phỏng trên máy tính.

## Ma trận từng màn hình

| Màn hình | 1440 sáng | 1440 tối | 768 sáng | 768 tối | 390 sáng | 390 tối |
|---|---|---|---|---|---|---|
| [Trang chủ](../index.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Khám phá](../pages/visitor-preview.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Đăng ký](../pages/register.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Đăng nhập](../pages/login.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Quên mật khẩu](../pages/forgot-password.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Hồ sơ](../pages/profile.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Cài đặt](../pages/settings.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Thông báo](../pages/notifications.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Sai vai trò](../pages/403.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Không tìm thấy trang](../pages/404.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Tổng quan học sinh](../pages/student-dashboard.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Trục thời gian](../pages/student-timeline.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Sơ đồ nhân quả](../pages/student-causality.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Ôn thi THPT](../pages/student-quiz.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Bài tập của tôi](../pages/student-submission.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Tổng quan giáo viên](../pages/teacher-dashboard.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Quản lý sự kiện](../pages/teacher-event-manage.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Dựng trục](../pages/teacher-timeline-build.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Dựng sơ đồ](../pages/teacher-causality-build.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Giao và chấm bài](../pages/teacher-assignment.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Tổng quan quản trị](../pages/admin-dashboard.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Tài khoản](../pages/admin-user-management.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |
| [Cấu hình](../pages/admin-config.html) | Đạt | Đạt | Đạt | Đạt | Đạt | Đạt |

## Hành trình nghiệp vụ

| Nhóm kiểm thử | Kiểm chứng |
|---|---|
| Khách trên di động | Chuyển ảnh, mở điều hướng, đổi giao diện, xem 20 ảnh, phóng ảnh về kích thước gốc, thử một câu và đăng nhập về mốc yêu cầu |
| Tài khoản | Chặn mật khẩu nhập lại sai, đăng ký, sửa hồ sơ, đánh dấu đã đọc, đặt lại mật khẩu và đăng nhập bằng email |
| Trục học sinh | Lọc không dấu và ba bộ sách, trục dọc, zoom giữ mốc, xem ảnh, thử lại AI-1 và ghi tiến độ |
| Sơ đồ | Chọn nút, đổi phạm vi, truy vết, phóng to, chỉnh gợi ý chưa chắc chắn rồi lưu AI-2 |
| Thi và ôn | Chọn đáp án thực tế trên từng điều khiển của 28 câu, kiểm tra 10/10, tải lại giữ cờ, thử hết giờ ở màn hình lưu tạm, kiểm tra lời giải và liên kết đề tham khảo, ôn sai |
| Bài tự luận | Nhập nháp, tải lại, nộp, đổi sang giáo viên, chấm 9,25 và đọc đúng phản hồi ở tài khoản học sinh |
| Biên tập | Sửa mốc, lưu trữ và khôi phục, lưu trục đổi thứ tự, từ chối cạnh vòng lặp và thêm cạnh hợp lệ |
| Giao bài và ngân hàng | Tạo bài theo lớp. Kiểm tra số câu không tăng trước khi xác nhận, sau đó thêm đúng một câu mã GV |
| Trợ lý | Cả ba có đường xử lý lỗi, thử lại, chỉnh sửa, chưa chắc chắn, nhập thủ công và bỏ qua giữ nguyên dữ liệu |
| Quản trị | Tạo người dùng, đổi vai trò, khóa và mở, tắt một bộ sách trong một chủ đề, kiểm tra 403, mô phỏng tải/rỗng/lỗi và phục hồi bản mẫu |
| API | Đọc và ghi JSON Server chạy trong bộ nhớ, xác thực qua GET, đổi phản hồi thành dữ liệu sai cấu trúc để thử dự phòng |

Bài thử hết giờ rút ngắn hạn của lượt thứ hai trong bộ nhớ thử. Thời lượng mặc định của ứng dụng là 50 phút. Kiểm thử điểm riêng bao phủ bài trắng, bài đúng toàn bộ, từng mức điểm nhóm đúng/sai và sáu kết quả mẫu.

## Chạy lại

```powershell
npm ci
npm test
npm run qa:scroll
npm run qa:interaction
```

Chi tiết mã nguồn ở [kiểm tra tĩnh](../tests/check.mjs), [chấm điểm](../tests/scoring.mjs), [ma trận trình duyệt](../tests/browser.mjs) và [hành trình](../tests/journeys.mjs). Báo cáo nằm trong `test-results/qa.json`, `test-results/scroll/report.json` và `test-results/interaction/report.json`. Thư mục `test-results/` được loại khỏi Git. Xem hướng dẫn tạo lại ảnh trong [README](../README.md).
