# Sử Ký Số · Hệ thống thiết kế

Ảnh mở đầu cho thấy lá cờ trên nóc hầm chỉ huy tại Điện Biên Phủ. Người đọc có thể chọn ngay một năm hoặc theo thứ tự trưng bày bằng hai nút mũi tên. Ở sáu thẻ chủ đề, độ rộng luân phiên giúp phân biệt từng cụm ảnh. Màn hình học và quản lý dành nhiều chỗ cho dữ liệu, với một dải tư liệu gọn phía trên.

[Ảnh chụp](mockups/README.md) · [Mã màu và phông](../css/tokens.css) · [Bố cục](../css/style.css) · [Trang chủ](../css/sv1-visitor-student.css) · [Chuyển động](../js/motion.js)

## Cấu trúc CSS

Các trang nạp Bootstrap, `tokens.css`, `style.css`, phần dùng chung khi cần, một tệp theo vai trò và cuối cùng là [responsive.css](../css/responsive.css). [Biểu mẫu tài khoản](../css/common.css), [bảng điều khiển](../css/workspace.css) và [đồ thị SVG](../css/graph.css) dùng chung để giữ cách hiển thị nhất quán. Ba tệp riêng gồm [khách và học sinh](../css/sv1-visitor-student.css), [giáo viên](../css/sv2-teacher.css) và [quản trị cùng các trang chung](../css/sv3-admin.css).

## Màu và kiểu chữ

| Vai trò | Biến CSS | Sáng | Tối |
|---|---|---|---|
| Nền | `--paper` | `#F5F7F3` | `#081C1C` |
| Nền phụ | `--muted` | `#E7EFEB` | `#193936` |
| Thẻ | `--card` | `#FFF` | `#102A29` |
| Chữ chính | `--ink` | `#112F2C` | `#EFF6F1` |
| Chữ phụ | `--sub` | `#4B625E` | `#B0C9C3` |
| Viền | `--line` | `#D6E2DD` | `#2B4946` |
| Xanh ngọc chủ đạo | `--jade` | `#086258` | `#107468` |
| Nhấn trên ảnh | `--gold` | `#FFD27C` | `#FFD27C` |
| Nền ảnh | `--night` | `#092D2B` | `#092D2B` |
| Liên kết | `--accent` | `#075F56` | `#87DFC8` |
| Chữ đồng và viền bàn phím | `--bronze` | `#93601B` | `#FFD27C` |
| Thành công | `--success` | `#176A4E` | `#176A4E` |
| Cảnh báo | `--warning` | `#965415` | `#965415` |
| Lỗi | `--error` | `#AD353B` | `#A3333B` |

Chữ trắng hoặc vàng đồng đặt trên ảnh có lớp phủ chuyển sắc. Các điều khiển đang chọn kết hợp màu, biểu tượng, độ đậm hoặc đường viền. Trạng thái bài tập luôn có nhãn chữ.

- [Playfair Display](../assets/fonts/playfairdisplay-OFL.txt) tạo tiêu đề trưng bày. Trên máy tính, đầu trang chủ dùng cỡ 54–94 px, độ đậm 600 và khoảng cách chữ −0,037 em. Tiêu đề trang trong thường từ 32 đến 51 px.
- [Be Vietnam Pro](../assets/fonts/bevietnampro-OFL.txt) dùng cho văn bản, số, nút và bảng. Chữ cơ sở 15 px, chiều cao dòng 1,68. Ô nhập trên màn hình nhỏ dùng 16 px. Hai họ chữ được lưu tại chỗ ở định dạng WOFF2, có tập ký tự tiếng Việt.
- Khổ nội dung tối đa 1.344 px, lề chuẩn 6,25 vw. Lề điện thoại nhỏ nhất 14 px. Thẻ có bán kính 20 px trên máy tính và 17 px trên điện thoại.
- Các biểu tượng điều khiển là [Lucide](../assets/icons/LICENSE-lucide.txt). Biểu trưng và họa tiết lấy cảm hứng từ trống đồng Đông Sơn được vẽ riêng bằng SVG. [Tư liệu ảnh và giấy phép](../docs/image-attributions.md).

## Chuyển động và bàn phím

Khi phần tử đi vào vùng nhìn, `IntersectionObserver` kích hoạt hiệu ứng hiện dần và dịch lên 16 px. Các thẻ cùng hàng cách nhau 55 ms. Thanh đọc và lớp ảnh đầu trang dùng một lần cập nhật qua `requestAnimationFrame` cho mỗi khung hình. Ảnh chỉ di chuyển trên khổ trên 760 px và dịch tối đa 40 px. Khi đổi năm, ảnh cũ và chú thích giữ nguyên cho đến khi ảnh mới giải mã xong. Chỉ lựa chọn sau cùng được hiển thị.

Trên thiết bị có chuột, thẻ nổi nhẹ, ảnh phóng gần và nút chính có vệt sáng. Với `prefers-reduced-motion: reduce`, nội dung hiện ngay, bỏ chuyển động và ẩn thanh tiến độ. Khi mở menu di động, tiêu điểm chuyển vào liên kết đầu. Escape đưa tiêu điểm về nút mở. Người làm bài luôn thấy đồng hồ khi cuộn bài thi.

## Bố cục và tương tác

- **1440 px** hiển thị điều hướng ngang, lưới chủ đề 12 cột với ba ảnh mỗi hàng, vùng thông tin hai cột và bốn chỉ số khi đủ chỗ. Màn thi giữ lưới câu hỏi bên phải.
- **768 px** dùng điều hướng thu gọn. Từ 1020 px trở xuống, nhiều bố cục chính chuyển sang một cột, thẻ chủ đề còn hai cột đến khi khổ màn hình xuống 620 px. Sơ đồ và trục giữ vùng điều hướng riêng.
- **390 px** hiển thị biểu mẫu theo chiều dọc. Từ 680 px trở xuống, hàng trong bảng chuyển thành khối có nhãn từng ô. Nút chức năng tự xuống dòng. Các mốc vẫn giữ trật tự khi đổi hướng trục.
- **Ảnh** dùng `aspect-ratio` với `object-fit: cover` ở thẻ. Ảnh mở rộng hiển thị trọn khung, có lựa chọn kích thước gốc, thông tin tác giả, giấy phép và đường dẫn nguồn. Dùng phím trái/phải để chuyển ảnh, Escape để đóng. Ảnh chụp di tích về sau ghi đúng tên và niên đại trong chú thích.
- **Trục thời gian** dùng dấu tròn, năm và viền ảnh để thể hiện mốc được chọn. Thu phóng từ 75% đến 175%. Nút trước/sau thay thế cho thao tác kéo. Có thể tìm kiếm không dấu.
- **Sơ đồ** đặt các mốc theo lớp, nối bằng đường Bézier và nhãn quan hệ. Có thể chọn nút bằng Enter hoặc Space, đọc danh sách giải thích bằng văn bản và thu phóng từ 50% đến 175%.
- **Biểu mẫu** có nhãn rõ, lỗi gần nơi nhập, xác nhận thao tác làm thay đổi dữ liệu và trạng thái chờ khi lưu. Hộp thoại dùng phần tử `dialog`. Viền focus 3 px và tùy chọn giảm chuyển động hỗ trợ thao tác bằng bàn phím.

## Giao diện tham khảo

- [History Timeline Design for Museum Website](https://dribbble.com/shots/26092348-History-Timeline-Design-for-Museum-Website) của Saqib Ali Zafar. Giữ ảnh làm trọng tâm và cho phép chọn niên đại ngay trên nền ảnh.
- [Intro VietNam Military History Museum](https://dribbble.com/shots/26080400-Intro-VietNam-Military-History-Museum) của Nam Danh. Nhịp ảnh tư liệu, nền xanh và chữ Việt có kích thước lớn.
- [Museum Sepuluh Nopember](https://dribbble.com/shots/26810214-Museum-Sepuluh-Nopember-UI-UX-Website-Design) của Wavee. Dẫn trực tiếp từ ảnh bìa đến khu trưng bày và tài liệu học.

## Hồ sơ bàn giao

[Mockup](mockups/README.md) là ảnh chụp trực tiếp từ Chrome. Có thể nhập vào Figma ở kích thước 1× để đối chiếu khi xây dựng frame mới. Màu, typography và hành vi tham chiếu từ các tệp CSS của bản chạy. [Tình trạng tệp Figma](figma-link.txt).
