# Sóng AI 2.0 — module độc lập
Không sửa file cũ, không thay đổi service worker, Firebase hay giao diện. Chưa được nạp vào website.
- tools.mjs: dự báo quỹ, tính số phòng và xếp hạng khách sạn theo ngân sách, vị trí, nguồn dữ liệu.
- memory.mjs: quản lý sở thích theo owner, yêu cầu xác nhận khi sửa/xóa. Chỉ là cấu trúc bộ nhớ, chưa kết nối lưu trữ.
- tools.test.mjs: chạy `node --test upgrade-v2/tools.test.mjs`.
## Tích hợp sau khi kiểm thử
Cần adapter mới đọc dữ liệu qua lớp xác thực hiện tại; không tin owner từ model hoặc client. Chỉ truyền dữ liệu được phép; dùng kho mã hóa hiện tại cho sở thích. Tool gọi qua allowlist, không cho model ghi quỹ hoặc tự đặt phòng. Giá chỉ là ước tính, cần kiểm tra nguồn, thời điểm và tình trạng phòng. Phân chia nam/nữ hoặc nhóm phòng cần xác nhận riêng, chưa được thực hiện bởi roomQuote.
Để bật trong website cần một điểm nạp module (thay đổi tích hợp được duyệt riêng). Không tự deploy.
