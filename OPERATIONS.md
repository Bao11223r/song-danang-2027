# Vận hành Sóng

## Việc cần làm một lần
1. **Thông báo đẩy:** GitHub repo → Settings → Secrets and variables → Actions → New secret `VAPID_PRIVATE_KEY` (khóa đã gửi riêng). Workflow `remind.yml` chạy mỗi sáng.
2. **Quy tắc Firestore (có mục góp ý):** Firebase Console → Firestore Database → Rules → dán toàn bộ `firestore.rules` → Publish.
   Góp ý của người dùng xem ở Firestore → `feedback` (ẩn danh, chỉ có mã người dùng).
3. **AI (đang bật, miễn phí):** Cloudflare Worker `song-ai` (tài khoản hoangvanbao0811) dùng Workers AI, mô hình `@cf/meta/llama-3.3-70b-instruct-fp8-fast` (lỗi thì tự thử Mistral Small, Llama 3.1 8B, Gemma 3).
   Miễn phí 10.000 neuron mỗi ngày (khoảng vài trăm câu hỏi ngắn), hết thì Sóng tự quay về trả lời bằng quy tắc tới 7 giờ sáng hôm sau.
   **Cập nhật code tự động:** thêm 2 secret trong GitHub → Settings → Secrets and variables → Actions:
   `CLOUDFLARE_API_TOKEN` (dash.cloudflare.com → My Profile → API Tokens → Create Token → mẫu "Edit Cloudflare Workers")
   và `CLOUDFLARE_ACCOUNT_ID` = `c4dd6ed084b24e9f0e79af9f952bc7e8`. Từ đó mỗi lần đẩy thay đổi trong `worker/` lên `main`,
   workflow **Deploy máy chủ AI** tự test rồi deploy; có secret `VAPID_PRIVATE_KEY` thì tự cài luôn khoá thông báo nhóm.
   Chạy tay: Actions → Deploy máy chủ AI → Run workflow. Không có secret thì vẫn dán tay được: `node scripts/worker-build.mjs`
   rồi dán `worker/.build/song-ai.js` vào Cloudflare → Workers → song-ai → Edit code → Deploy. Muốn dùng Claude thay Llama: đổi biến MODEL thành `claude-haiku-5-5` và thêm secret `ANTHROPIC_API_KEY` (tính tiền).
   Tắt AI: để `SONG_AI_URL` trong `app/ai.js` thành chuỗi rỗng.

## Kiểm tra
- **Báo lỗi từ người dùng thật:** chỉ có từ người đã bật báo lỗi trong Cài đặt, không kèm nội dung chat. Firestore → `feedback`, lọc theo `kind`:
  `auto-error` (lỗi JavaScript, kèm tệp:dòng), `unanswered` (tin nhắn Sóng không trả lời, đã tự trả lời bù), `unclear` (Sóng không hiểu, lúc không có AI),
  `ai-fail` (gọi AI lỗi), `auto-image` (ảnh không tải được). Mỗi máy gửi tối đa 25 bản/ngày; người dùng tắt được trong Cài đặt → Báo lỗi.
  Mỗi tuần xem một lần: câu nào lặp lại nhiều thì thêm luật hoặc sửa dữ liệu.
- **Kiểm tra sức khoẻ:** workflow **Kiểm tra sức khoẻ** chạy mỗi 6 tiếng (app và máy chủ AI). Lỗi thì GitHub gửi email.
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
