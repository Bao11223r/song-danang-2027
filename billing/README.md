# Sóng AI — phần tích hợp payOS đang thử nghiệm
Tích hợp Worker và ứng dụng ở chế độ setup: chỉ xác thực webhook mẫu và cấu trúc D1. Không tạo QR thật, không khóa Beta, không cấp quyền trả phí. Chỉ chuyển live sau khi kiểm thử cổng thực tế.

## Giá được chốt
- Personal: 49.000 VND mỗi kỳ tháng.
- Group: 200.000 VND mỗi kỳ tháng, tối đa 4 tài khoản/thành viên kể cả trưởng nhóm.
- QR theo từng kỳ do khách xác nhận; không tự trích tiền khi đến hạn.

## Adapter
`payos.mjs` chạy được trong Worker hỗ trợ Web Crypto. Tạo payload từ mã gói tại server; chữ ký HMAC-SHA256 theo payment-requests; xác nhận webhook rồi đối soát bằng GET merchant API. Không dựa vào query params từ trình duyệt. Chỉ xuất mã đơn, số tiền, gói và link checkout hợp lệ. Khóa xác thực chỉ được lưu ở Secret của backend, không nhúng vào JS trên trình duyệt, commit hay log.

```sh
node --test billing/*.test.mjs
```

`ledger.sql` là schema D1 dự kiến; kiểm thử bằng SQLite (Node 22.13+). Kiểm tra giá, ràng buộc nhóm, khóa chống tạo đơn lặp, liên kết thanh toán duy nhất và settlement nguyên tử. Chưa có cấp quyền thuê bao.

## Các điều kiện bắt buộc trước khi mở bán thực tế
1. Xác thực kênh payOS và ngân hàng nhận tiền. Chủ tài khoản giữ khóa bí mật, nhập trực tiếp vào Cloudflare Secrets (không qua chat).
2. Xác định quyền lợi và hạn mức AI, thời hạn từ ngày thanh toán, cách gia hạn, hoàn tiền, hủy và điều kiện người dùng cũ. Không thu phí khi quyền lợi chưa được công bố và thực thi.
3. Tạo bảng đơn hàng bền vững, có UID xác thực Firebase, trường gói/nhóm được kiểm tra quyền, số tiền từ server, orderCode unique, paymentLinkId unique, trạng thái và thời điểm. Tạo đơn mới không đè đơn cũ; khóa idempotency và giới hạn tốc độ. Không lưu số tài khoản người thanh toán.
4. Chỉ backend được tạo đơn, ký request và gọi merchant API. Kiểm tra UID khi tra cứu, không lấy UID, số tiền hoặc thời hạn trực tiếp từ request của khách. Với nhóm, đối chiếu membership/role bằng dữ liệu xác thực.
Chính sách nhóm: `group-policy.mjs` kiểm tra nhóm thực tế trong Firestore với ID token đã xác minh, chỉ chủ nhóm được tạo checkout, tối đa 4 thành viên kể cả chủ nhóm. Cần kết nối kiểm tra ở luồng checkout và quyền lợi trả phí khi triển khai; không khóa nhóm Beta nếu vượt 4 người.
5. Webhook phải xác minh chữ ký, đối chiếu mã đơn đã lưu, rồi gọi GET để kiểm tra đúng số tiền và mã link. Cập nhật giao dịch và quyền thuê bao trong một giao dịch nguyên tử, bảo đảm một mã đơn chỉ cấp quyền một lần ngay cả khi webhook bị gửi lặp. Kiểm tra partial payment/overpayment, webhook mẫu, hết hạn, nghe lại và race condition.
6. Xây dựng trang điều khoản và thông báo dữ liệu, quy trình hỗ trợ, kiểm tra nghĩa vụ kinh doanh/thuế với nguồn có thẩm quyền phù hợp.
7. Kiểm thử end-to-end bằng môi trường thử nghiệm hoặc giao dịch thử do chủ tài khoản chấp thuận. Chỉ bật billing khi tất cả điều kiện trên đạt; giữ nguyên bản Beta hiện tại trước thời điểm mở bán.

Tài liệu tích hợp chính thức:
- https://payos.vn/docs/api/
- https://payos.vn/docs/tich-hop-webhook/kiem-tra-du-lieu-voi-signature/
- https://payos.vn/docs/du-lieu-tra-ve/return-url/

## Cấu hình triển khai
D1 binding `BILLING_DB`: `song-ai-billing`; thực thi `billing/ledger.sql` rồi `billing/entitlements.sql`. Ba Secrets `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` do chủ kênh nhập trực tiếp. Địa chỉ webhook `https://song-ai.hoangvanbao0811.workers.dev/billing/webhook`. Chế độ `setup` chỉ trả thành công khi chữ ký hợp lệ và đủ bốn bảng, năm trigger. Không dùng chế độ này để nhận tiền. AI kiểm hạn ở backend khi live; trình duyệt khóa tab thông thường, nhưng dữ liệu đã lưu cục bộ vẫn đọc được. Kiểm soát Firestore rộng hơn chưa được triển khai. Điều kiện hoàn tiền/hỗ trợ phải công bố trước khi mở bán.
