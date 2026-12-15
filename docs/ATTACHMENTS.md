# Tệp đính kèm

Tệp được lưu trong MongoDB Atlas, không lưu trên ổ đĩa tạm của Render. Không cần thêm khóa dịch vụ lưu trữ.

- `POST /api/attachments?scope=post` hoặc `scope=chat&recipient=<userId>`: tải binary, `x-file-name` là tên tệp được URL-encode, bắt buộc JWT `x-auth-token`.
- Tối đa 5 MiB/tệp, 3 tệp/bài hoặc tin nhắn, 50 MiB/tài khoản. Hỗ trợ PNG/JPEG/WebP/GIF, PDF/TXT, DOCX/XLSX/PPTX, MP3/WAV. Kiểm tra phần mở rộng và chữ ký nội dung; SVG/HTML/tệp thực thi không được tải lên.
- Post/chat nhận `attachments: [id]`. Metadata do server tra cứu, client không được tự quyết định đường dẫn, loại hoặc chủ sở hữu.
- Tệp bài viết chỉ công khai khi được gắn vào bài đã lưu. Tệp chat chỉ người gửi và người nhận đọc được; người nhận chỉ đọc sau khi tin đã gửi. Tệp riêng trả `Cache-Control: private, no-store`.
- Upload chưa được gắn vào nội dung sẽ tự hết hạn sau 24 giờ. Tệp đã gắn được giữ lại.

QR mô phỏng chỉ áp dụng cho quiz có `demoPayment: true`, không dùng để xác nhận đơn VNPay hoặc mở đề VIP thông thường. Không có giao dịch tiền thật trong chế độ này.

Database doan4_demo_render tự nạp 3 bài cộng đồng và 1 đề QR minh họa theo ID cố định khi khởi động. Dùng setOnInsert để không ghi đè bài hoặc lượt mở khóa đã có. Các database khác không chạy bước này; đặt SEED_COMMUNITY_DEMO=false để tắt.

