# Vận hành Sóng

## Việc cần làm một lần
1. **Thông báo đẩy:** GitHub repo → Settings → Secrets and variables → Actions → New secret `VAPID_PRIVATE_KEY` (khóa đã gửi riêng). Workflow `remind.yml` chạy mỗi sáng.
2. **Quy tắc Firestore (có mục góp ý):** Firebase Console → Firestore Database → Rules → dán toàn bộ `firestore.rules` → Publish.
   Góp ý của người dùng xem ở Firestore → `feedback` (ẩn danh, chỉ có mã người dùng).
3. **AI (tùy chọn, có chi phí theo lượt):**
   ```
   cd worker
   npx wrangler login
   npx wrangler secret put ANTHROPIC_API_KEY
   npx wrangler deploy
   ```
   Lấy địa chỉ `https://song-ai.<tài-khoản>.workers.dev`, điền vào `SONG_AI_URL` ở `app/ai.js`, tăng `?v=` rồi đẩy lên.
   Mỗi người tối đa `DAILY_LIMIT` (mặc định 30) câu/ngày. Đặt hạn mức chi tiêu trong trang quản lý API để khỏi bị bất ngờ.

## Kiểm tra
- Mỗi lần đẩy lên `main`, tab **Actions → Kiểm tra Sóng** chạy toàn bộ bài kiểm tra (khoảng 4 phút). Đỏ thì đừng gửi link cho mọi người.
- Chạy trên máy: xem `tests/README.md`.

## Cập nhật dữ liệu
- Giá, giờ mở cửa: sửa `app/data.js`, `app/hotel-data.js`, `app/hours.js`, rồi đổi `DATA_CHECKED` trong `hours.js` thành ngày tra.
  Quá 120 ngày chưa tra lại, Sóng tự cảnh báo người dùng là số liệu có thể đã đổi.
- Ảnh địa điểm: `app/media/places/<id>.jpg` + mục MEDIA tương ứng. Không chèn chữ, không dùng ảnh đoán.

## Khi đông người dùng
Gói Firebase miễn phí (Spark): khoảng 50.000 lượt đọc và 20.000 lượt ghi mỗi ngày, đủ cho vài chục đến vài trăm người dùng nhóm nhỏ.
Khi vượt, Firestore trả lỗi tới hết ngày. Dấu hiệu: Firebase Console → Usage gần chạm trần.
- **Nâng gói Blaze** (trả theo dùng, vẫn có phần miễn phí như Spark) và đặt **Budget alert** trong Google Cloud Billing.
- **Bật App Check** (reCAPTCHA Enterprise) để chặn công cụ giả mạo gọi thẳng Firestore: Console → App Check → đăng ký web app → bật thực thi cho Firestore.
  Cần thêm đoạn lấy App Check token vào `cloudsync.js` (header `X-Firebase-AppCheck`) trước khi bật thực thi, nếu không app sẽ bị chặn.
- Nhóm lớn: giảm tần suất làm mới nhóm trong `teamcloud.js` (hiện 2 phút khi ẩn).
