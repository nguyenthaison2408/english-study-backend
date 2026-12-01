# Các chức năng học tập bổ sung

## Gemini và VNPay

Backend dùng Gemini REST `generateContent`, model mặc định `gemini-2.5-flash`, timeout 20 giây và giới hạn đầu ra 1500 token. Chat và giải thích đều cần đăng nhập, có rate limit riêng; lỗi cấu hình, quota và timeout trả thông báo có thể xử lý trên giao diện. Khóa chỉ ở backend. Có thể chọn model khác bằng `GEMINI_MODEL` sau khi xác minh model đó hỗ trợ cấu hình tương ứng.

Trợ lý tại `/chatpage` dùng API thật, có trạng thái đang trả lời, thử lại không nhân đôi câu hỏi và nút hội thoại mới. Hội thoại chưa lưu qua lần rời trang. Lời giải/chat AI có thể sai nên cần đối chiếu khi học.

Chưa có khóa sandbox VNPay. Đã kiểm thử thanh toán với chữ ký giả lập trên MongoDB local riêng, gồm giá do server xác định, IPN lặp chỉ ghi một giao dịch, mở quyền VIP và phân quyền lịch sử thanh toán. Không bật cơ chế giả lập thanh toán cho người dùng trên bản online. Cần nghiệm thu lại trên sandbox merchant khi có khóa.

## Lưu bài

Cả Part 1–7 và Full Test dùng nháp theo tài khoản + ID đề + phiên bản nội dung. Nháp chứa lựa chọn, mã lượt làm và hạn giờ tuyệt đối, lưu ở localStorage của thiết bị hiện tại. Reload không cấp lại thời gian. Khi hết giờ ngoại tuyến, lựa chọn bị khóa; kết nối lại sẽ nộp bài. Nếu nộp lỗi, người học có thể nhấn nộp lại. Unique index `(userId, attemptKey)` bảo vệ khi gửi lại cùng lượt hoặc mất phản hồi sau khi server đã lưu.

Nháp được xóa khi nhận được ID kết quả. Nội dung đề thay đổi sẽ tạo lượt mới để tránh trộn đáp án cũ. Chưa đồng bộ nháp sang thiết bị khác, chưa có service worker để tải trang/đề mới hoàn toàn ngoại tuyến. Đồng hồ phía trình duyệt phục vụ khôi phục phiên học, chưa phải cơ chế chống gian lận cho kỳ thi có giám sát. Xóa dữ liệu trình duyệt sẽ xóa nháp; nếu storage bị chặn, giao diện có cảnh báo.

## Góp ý

Form trang chủ gọi `POST /api/contact`; chỉ báo thành công sau khi MongoDB lưu. Gửi lỗi vẫn giữ nội dung trong form. Giới hạn 5 yêu cầu/15 phút/IP. Admin xem `/admin/manage-contacts`, lọc và phân trang, đánh dấu đã đọc/đã xử lý. Backend giới hạn tên/email/nội dung và whitelist trường ghi. Chức năng lưu hộp thư trong hệ thống, chưa gửi SMTP/email tự động.

## Bộ luyện tập và kiểm định

`data/demo-content.json`: 7 bộ Part, 48 câu gốc, đáp án/lời giải; `data/audio-scripts.json`: 4 kịch bản; `public/demo-assets`: audio WAV tổng hợp + 6 SVG gốc. Nhãn **[MINH HỌA]** và mô tả phân biệt với đề chính thức. Không tạo đề Full Test 200 câu từ câu hỏi lặp.

`npm run content:audit` kiểm tra bộ minh họa và file media local. `npm run content:audit:database` chỉ đọc các trường giáo dục trong collection `quizzes`, báo số câu/đáp án/nhóm/media thiếu; không sửa dữ liệu. Lượt kiểm định database hiện có ngày 01/12/2026 bị lỗi DNS Atlas `ENOTFOUND`, nên chưa kết luận chất lượng dữ liệu cũ. Bộ minh họa mới đã kiểm định local thành công.

`npm run demo:seed` chỉ dùng `DEMO_MONGODB_URI`, chặn tên DB ngoài `doan4_demo[_suffix]`, không xóa dữ liệu, giữ ID ổn định và không tự tạo giao dịch. Xem [triển khai Render](RENDER.md) để nạp bộ đề và tạo admin demo riêng.
