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
