# Web Learning English & TOEIC Preparation

Đồ án Website Luyện Thi Tiếng Anh & TOEIC Trực Tuyến Tích Hợp AI (Google Gemini) và Giao Tiếp Thời Gian Thực (Socket.IO).

## Technologies Stack
- Node.js & TypeScript
- Express.js
- MongoDB Atlas & Mongoose
- Socket.IO
- Google Generative AI (Gemini Flash)
- VNPay Payment Gateway

## Thông tin Tác giả
- Tác giả: **Nguyễn Thái Sơn**
- Ngày sinh: **24/08/2005**
- GitHub: [https://github.com/nguyenthaison2408](https://github.com/nguyenthaison2408)
- Email: [nguyenthaison2408@gmail.com](mailto:nguyenthaison2408@gmail.com)

## Hướng dẫn Khởi chạy
```bash
npm install
npm run build
npm run server
```
## Cấu hình sau bản sửa phân quyền và thanh toán

- Dùng Node.js 22.12 trở lên trong nhánh 22, hoặc Node.js 24/26. Chạy `npm test` để kiểm tra hồi quy và `npm run build` để biên dịch.
- Đối chiếu `.env.example` rồi bổ sung các biến còn thiếu vào `.env` hiện có; giữ nguyên cấu hình MongoDB/JWT của bạn.
- Cấu hình `FRONTEND_URL`, `CORS_ORIGINS` và `VNPAY_RETURN_URL` theo môi trường triển khai.
- VNPay bắt buộc có `VNPAY_TMN_CODE` và **khóa mới** `VNPAY_HASH_SECRET`. Khóa sandbox từng nằm trong source cần được thay tại VNPay; bản sửa không tiếp tục dùng khóa đó.
- Cấu hình IPN URL trên VNPay về `/api/vnpay/ipn` của backend công khai. Callback trình duyệt vẫn dùng `/api/vnpay/callback`.
- Thanh toán và ghi nhận từ đã học dùng MongoDB transactions: MongoDB Atlas hoặc replica set được yêu cầu.
- Tài khoản admin mới chỉ được tạo bởi admin đã đăng nhập. Người dùng thường không còn được gọi API tự cộng XP.
- Tiến độ học mới dùng `userId`. Dữ liệu cũ chỉ lưu tên không được tự nhận là tiến độ của một tài khoản vì có thể trùng tên.
- Kết quả thi mới lưu snapshot đề. Kết quả cũ được lưu snapshot khi đề được sửa/xóa từ bản này; nội dung đã mất trước đó không thể tự khôi phục.
- Các đơn thanh toán tạo trước bản sửa không có bản ghi `payment_orders`; cần khởi tạo lại thanh toán. Lịch sử giao dịch và quyền mua đề đã lưu được giữ nguyên.

Các kiểm tra tự động dùng dữ liệu giả lập và socket/HTTP cục bộ, không truy cập database hay gửi giao dịch VNPay thật.

## Cập nhật dependency (01/12/2026)

- Cài bằng npm ci với package-lock.json; lockfile npm là nguồn dependency được kiểm chứng.
- npm run server dùng chế độ watch tích hợp của Node.js qua ts-node.
- npm start chạy backend đã build từ dist/server.js.
- Đã gỡ các gói type stub và react-dotenv không dùng; không còn cần nodemon.
- Khi nâng Express/types, tham số route được kiểm tra là chuỗi trước khi truyền vào service.


## Chức năng học tập và demo

Xem [chức năng học tập bổ sung](docs/LEARNING_FEATURES.md) và [triển khai Render](docs/RENDER.md). Bộ luyện tập minh họa có 7 Part/48 câu gốc; chạy `npm run content:audit` để kiểm định và `npm run demo:seed` để nạp vào database demo riêng.


### Ví minh họa và tiến trình học tập

Ví hiện là **mô phỏng**, chỉ bật tự động trong database demo `doan4_demo_render`, hoặc khi đặt `DEMO_WALLET_ENABLED=true` trong môi trường kiểm thử riêng. Không bật cờ này để nhận tiền thật. Số dư và sổ ví tách khỏi giao dịch VNPay; ví demo chỉ mở đề có `demoPayment=true`. Seeder insert-only thêm ba đề giá 10.000đ / 25.000đ / 50.000đ, giữ nguyên đề miễn phí và QR minh họa cũ. Ba đề mới yêu cầu mua bằng ví.

- `GET /api/wallet`: số dư và 30 giao dịch gần nhất của chính người đăng nhập.
- `POST /api/wallet/deposits`: amount nguyên 1.000–5.000.000, requestKey 12–80 ký tự. Mã nạp hết hạn sau 15 phút.
- `POST /api/wallet/deposits/:id/confirm`: xác nhận **mô phỏng**, dùng transaction và ledger duy nhất để không cộng lặp.
- `POST /api/wallet/purchases`: quizId và requestKey; giá đọc từ DB, trừ ví và mở đề trong cùng transaction. Cần MongoDB replica set/Atlas.

100 XP/cấp, cấp 1 ở 0 XP, cấp 200 ở 19.900 XP, chặn XP tại 19.900. Huy hiệu mới ở cấp 20, 40…200. Từ vựng đúng lần đầu +1 XP; lần nộp đề có câu đúng đầu tiên +5 XP/câu đúng, tối đa 100 XP/đề. Nộp lại/reset từ không đặt lại quyền thưởng. Bài toàn sai không tiêu quyền nhận thưởng. Marker thưởng không trả về qua API người dùng. Socket công khai chỉ phát userId và level; XP chi tiết chỉ phát riêng tài khoản.

Hỗ trợ trang chủ: `POST /api/gemini/support`, dùng GEMINI_API_KEY hiện có ở server, giới hạn 5 yêu cầu/IP/phút và 8 tin nhắn. Dashboard admin hỗ trợ `?days=7|14|30`, nhóm ngày theo múi giờ Việt Nam và ghi rõ số liệu ví không phải doanh thu VNPay.

Kiểm chứng: unit test XP/ngưỡng huy hiệu, lịch sử AI, quyền truy cập và hồi quy; kiểm thử tích hợp riêng với MongoDB replica xác nhận nạp/mua đồng thời chỉ ghi tiền một lần, ledger khớp số dư, từ chối truy cập chéo chủ sở hữu, không thưởng XP lặp và chặn cấp 200.
