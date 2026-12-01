# Triển khai bản demo THS English bằng Render

Cấu hình này chuẩn bị một Node web service và một static site từ hai repository hiện có. Chưa tạo dịch vụ hoặc phát sinh chi phí trong tài khoản Render. Tham khảo: [Render Blueprint](https://render.com/docs/blueprint-spec), [Express](https://render.com/docs/deploy-node-express-app), [WebSocket](https://render.com/docs/websocket).

## 1. Database demo

Tạo database MongoDB **riêng** tên `doan4_demo` hoặc `doan4_demo_<suffix>`; không dùng database chứa học viên/giao dịch thật. Tài khoản MongoDB chỉ cần quyền đọc/ghi database này. Cấu hình Atlas Network Access cho kết nối từ service Render theo hướng dẫn Atlas/Render của tài khoản. Luồng thanh toán đã dùng MongoDB transaction nên cần Atlas hoặc replica set.

## 2. Backend

Trong Render chọn **New → Blueprint**, kết nối `nguyenthaison2408/english-study-backend`, dùng `render.yaml`. Blueprint chọn gói free; xem giá và giới hạn hiện trên Render trước khi tạo dịch vụ.

Điền `MONGODB_URI` của database demo. `JWT_TOKEN_SECRET` được Render sinh riêng. Tạm đặt `FRONTEND_URL` và `CORS_ORIGINS` thành `http://localhost:3000` trong lần triển khai đầu, rồi thay bằng URL frontend thực ở bước 3. Chỉ thêm `GEMINI_API_KEY` trong Dashboard → Environment của backend nếu muốn AI hoạt động; không ghi khóa vào Git hoặc frontend.

Sau deploy, mở `https://<backend-host>/healthz`: cần nhận HTTP 200 và `{"status":"ok"}`. `/healthz` trả 503 khi mất kết nối MongoDB. Backend dùng `PORT` Render cấp, trust proxy một tầng và giới hạn body 256 KB. Dùng URL **HTTPS công khai**, không dùng hostname mạng nội bộ cho trình duyệt.

## 3. Frontend

Tạo Blueprint thứ hai từ `nguyenthaison2408/english-study`, dùng `render.yaml` trong repo frontend. Điền:

| Biến | Giá trị |
| --- | --- |
| `VITE_API_URL` | `https://<backend-host>/api` |
| `VITE_SOCKET_URL` | `https://<backend-host>` |

Khi frontend có URL thật, cập nhật backend `FRONTEND_URL=https://<frontend-host>` và `CORS_ORIGINS=https://<frontend-host>` rồi redeploy backend. Nếu có nhiều frontend được phép, `CORS_ORIGINS` nhận danh sách origin phân cách dấu phẩy. Không thêm đường dẫn hoặc dấu `/` cuối vào origin. Frontend có SPA rewrite nên tải lại `/homepage`, `/chatpage` và link bài thi sẽ hoạt động. Biến Vite được nhúng khi build; đổi URL cần build lại frontend.

## 4. Nạp bộ luyện tập minh họa

Trên máy local, trong repo backend cấu hình `.env` riêng hoặc biến môi trường:

```dotenv
DEMO_MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/doan4_demo
DEMO_ASSET_BASE_URL=https://<backend-host>/demo-assets
DEMO_ADMIN_EMAIL=<email-quan-tri-demo>
DEMO_ADMIN_PASSWORD=<mat-khau-rieng-it-nhat-12-ky-tu>
```

```sh
npm ci --include=dev
npm run content:audit
npm run demo:seed
```

Script không đọc `MONGODB_URI`, chặn tên DB ngoài mẫu demo, không xóa dữ liệu và dùng ID cố định cho 7 bộ đề/48 câu. Chạy lại cập nhật bộ minh họa đó; không tạo thêm bản trùng. Tài khoản admin chỉ tạo nếu chưa tồn tại, không tự đổi mật khẩu của tài khoản cũ. Nếu không cần admin, bỏ cả hai biến `DEMO_ADMIN_*`. Người học có thể đăng ký tài khoản qua giao diện. Giữ mật khẩu admin riêng, không dùng tài khoản admin cho người xem demo.

Audio WAV đã có trong Git; deploy Linux không cần Windows Speech. `scripts/generate-audio.ps1` chỉ để tái tạo khi sửa kịch bản, cần Windows và voice tiếng Anh. Dữ liệu này không tạo Full Test 200 câu và không thể hiện điểm thi chính thức.

## 5. VNPay và nghiệm thu

Khi chưa có `VNPAY_TMN_CODE`/`VNPAY_HASH_SECRET`, chức năng tạo thanh toán trả thông báo chưa cấu hình. Không có đường dẫn giả lập công khai để tự mở khóa VIP. Bộ đề minh họa miễn phí để xem bản demo; kiểm thử thanh toán giả lập chỉ chạy trên database local cô lập.

Khi VNPay cấp sandbox, thêm khóa vào backend, đặt `VNPAY_TEST_MODE=true`, `VNPAY_RETURN_URL=https://<backend-host>/api/vnpay/callback`, và đăng ký IPN `https://<backend-host>/api/vnpay/ipn` theo cấu hình merchant. Kiểm tra chữ ký sai, số tiền sai, IPN lặp, trạng thái thất bại và callback trước/sau IPN trước khi dùng thật. Lượt chạy local không chứng minh tích hợp sandbox VNPay đã thành công.

Nghiệm thu trên hai origin thật: đăng ký/đăng nhập; mở đề; chọn đáp án và reload; hết giờ ngoại tuyến rồi kết nối lại; nộp và xem lịch sử; gửi góp ý rồi xử lý trong admin; AI giải thích/chat; kết bạn và chat Socket.IO; tải ảnh/audio. Gói free có thể khởi động chậm sau khi ngủ; không đánh giá độ trễ sản phẩm từ lần khởi động đầu.

CI chạy trên push/PR: cài từ lockfile, audit toàn bộ và production, build, test; frontend có ESLint; backend kiểm định nội dung. Blueprint dùng `checksPass` để chỉ tự deploy sau khi CI thành công. Lần tạo Blueprint đầu vẫn cần đăng nhập và xác nhận trực tiếp trong tài khoản Render của chủ dự án.
