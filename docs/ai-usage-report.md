# Báo cáo sử dụng AI

## Trong quá trình thực hiện

Trợ lý lập trình đã hỗ trợ thiết kế, triển khai HTML/CSS/JavaScript, chuẩn hóa dữ liệu, đối chiếu nguồn công khai, tạo bộ kiểm thử, viết tài liệu và vận hành Git. Phần ảnh chính sử dụng JPEG có tác giả và giấy phép trên Wikimedia Commons. Từng ảnh được lưu cùng kích thước, chú thích và liên kết nguồn trong [hồ sơ ảnh](image-attributions.md).

Các đề thi, đáp án và số bài được gắn nguồn riêng. Đoạn dẫn và bảng ở một số câu được lược thuật để đọc trên màn hình. Câu thực hành do giáo viên tạo được tách khỏi bộ đề gốc. Việc đối chiếu nguồn trực tuyến và kiểm thử phần mềm chưa thay thế thẩm định chuyên môn của giáo viên Lịch sử.

### Đợt chuẩn hóa và chia gói

- Công cụ sử dụng là ChatGPT Codex. Yêu cầu chính gồm đối chiếu mục 15 và 16, tách tệp theo vai trò, giữ nguyên dữ liệu và bố cục, kiểm chứng ba gói trên máy.
- Trợ lý hỗ trợ phân tách mô-đun, sửa CSS và HTML, biên soạn hướng dẫn quay, tạo gói và chạy thử. Khi so với nhánh `dev`, việc chỉ chép tệp mới sẽ để lại các đường dẫn cũ. Hướng dẫn commit ghi rõ từng tệp cần loại bỏ.
- Kiểm chứng bằng đối chiếu ảnh chụp, kiểm tra liên kết, chạy thử 23 màn hình, luồng nghiệp vụ và ghép các nhánh trong bản sao. Xem [báo cáo](qa-report.md).
- Khi thực hành, từng thành viên ghi phần tự chỉnh sửa, lỗi gặp phải, cách thử, điều học được và đường dẫn commit thật trong PR. Phân công tệp và kịch bản quay thể hiện kế hoạch của nhóm. Lịch sử Git và bản ghi OBS là bằng chứng cá nhân.

## Ba trợ lý trong ứng dụng

Mã [ai-assistant.js](../js/modules/ai-assistant.js) vận hành tại máy bằng quy tắc xác định. Không có khóa dịch vụ AI hay yêu cầu gửi nội dung đến mô hình bên ngoài. Dữ liệu được người dùng chấp nhận có thể ghi vào API thực hành nếu đã cấu hình.

| Trợ lý | Dữ liệu và cách tạo gợi ý | Điều kiện ghi |
|---|---|---|
| AI-1 · Tóm tắt sự kiện | Ghép tóm tắt, diễn biến, ý nghĩa. Chọn câu mở và câu kết khác nhau của đầu vào | Học sinh lưu ghi chú cá nhân. Giáo viên nhận bản tóm tắt vào biểu mẫu rồi lưu sự kiện |
| AI-2 · Truy vết nhân quả | Lấy các cạnh của chuỗi, sắp theo thời điểm kết quả rồi đánh số lời giải thích | Học sinh lưu ghi chú. Giáo viên nhận diễn giải trước khi kiểm tra và lưu liên kết |
| AI-3 · Soạn câu hỏi | Dùng năm của mốc đã chọn, một đáp án đúng và ba mốc khác năm gần đó làm phương án nhiễu | Giáo viên xem lại bốn phương án, đáp án và căn cứ, đánh dấu xác nhận rồi duyệt lưu. Câu có mã `GV` |

## Quy trình và giới hạn

1. Người dùng chọn một mốc hoặc chuỗi. Nội dung đầu vào có thể chỉnh sửa. Mẫu yêu cầu ít nhất 12 ký tự sau khi bỏ khoảng trắng đầu cuối.
2. Giao diện báo đang xử lý, sau đó hiện bản đề xuất và căn cứ. Kết quả ban đầu chỉ đọc. **Chỉnh sửa** mở trường nhập.
3. Ở trạng thái **Chưa chắc chắn**, nút chấp nhận bị khóa cho đến khi nội dung thay đổi. Kết quả lưu cần có ít nhất 8 ký tự. **Bỏ qua** đóng hộp thoại và giữ dữ liệu hiện tại.
4. Ở trạng thái **Lỗi xử lý**, người dùng có thể thử lại với đầu vào trước đó hoặc chủ động chuyển sang nhập thủ công. Khi thử lại, chế độ chuyển về gợi ý thông thường.
5. Ghi chú lưu theo mã người dùng, trợ lý và mốc. Gợi ý cho giáo viên đi qua biểu mẫu nghiệp vụ để kiểm tra thêm. Việc tạo gợi ý chưa làm thay đổi ngân hàng đề.

Tóm tắt trích xuất có thể bỏ ý ở giữa. Truy vết dùng các liên kết đã có nên không tự phát hiện nguyên nhân lịch sử. Phương án nhiễu gần năm chưa bảo đảm chất lượng sư phạm. Người duyệt cần đối chiếu [nguồn học liệu](learning-sources.md), nhất là khi sửa năm hoặc đổi thứ tự đáp án.

## Tái hiện

Chạy `npm run journeys`. Bộ thử mở ba trợ lý, lần lượt kích hoạt lỗi và thử lại, chỉnh kết quả chưa chắc chắn, nhập thủ công, bỏ qua và kiểm tra dữ liệu không đổi. Các luồng riêng xác nhận ghi chú AI-1 và AI-2 được lưu, câu AI-3 chỉ xuất hiện sau khi duyệt.
