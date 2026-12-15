# Sóng – Trợ lý AI cá nhân để dành tiền đi Đà Nẵng 🌊

Mỗi người tự tạo tài khoản riêng. Sóng hỏi để hiểu bạn: tên, tuổi, giới tính, phong cách đi chơi,
mức chi tiêu, ở phòng mấy người, đi lại bằng gì, có đi Bà Nà không, đồ đi biển, mua sắm.
Sau đó Sóng:

1. Lập **kế hoạch chi phí riêng**: vé máy bay, khách sạn, đi lại, từng địa điểm, từng món ăn, từng ly nước.
2. Cộng **tổng tiền cần đóng quỹ** (thêm 5% dự phòng) và tách riêng phần tự chuẩn bị (đồ đi biển, quà).
3. **Chia lịch đóng quỹ theo tháng** đến ngày đi, rồi nhắc bạn mỗi tháng (trong app, thông báo trình duyệt, file lịch `.ics`).

Sóng hỏi **bạn là sinh viên hay đã đi làm**: sinh viên thì hỏi nguồn tiền (làm thêm, bố mẹ trợ cấp, học bổng…),
người đi làm thì hỏi lương và ngày nhận lương. Kế hoạch sinh viên bỏ bớt khoản đắt và gợi ý đóng theo tuần;
người đi làm gợi ý đóng theo tháng ngay sau ngày lương. Mỗi người tự chọn đóng **hằng ngày / tuần / tháng**,
Sóng tính xem mức đóng chiếm bao nhiêu % thu nhập và cảnh báo nếu quá nặng.

**Lịch đóng quỹ**: tải về máy dạng Excel (CSV) hoặc thêm vào lịch điện thoại (.ics). Đóng xong bấm **Đánh dấu đã đóng**,
kỳ đó chuyển sang ✅ Đã đóng.

**Trưởng nhóm**: khi tạo tài khoản tick "Tôi là trưởng nhóm" để có tab 👑 Trưởng nhóm: xem từng người đã đóng chưa,
ai trễ hạn, tổng quỹ cả nhóm. Khi đủ 12 người và ai cũng đóng đủ, app báo "Nhóm đã đủ tiền, triển thôi!".
Thành viên dùng máy khác bấm "Gửi tiến độ cho trưởng nhóm" (file .json) để trưởng nhóm nhập vào.

Tab **📖 Menu Đà Nẵng** là phụ lục: ảnh + giá từng món ăn, đồ uống, địa điểm, khách sạn.
Tab **🧮 Kế hoạch** có ảnh, mô tả và giá từng địa điểm, món ăn, đồ uống, khách sạn. Bấm + / − để thêm bớt, tổng tiền tự cập nhật.

## Chạy thử
Mở `index.html` bằng trình duyệt (hoặc Live Server trong VS Code). Ảnh lấy từ Wikipedia nên cần có mạng.

## Chỉnh số liệu
Mọi giá nằm trong `data.js` (mục `CATALOG`, `STAY_TIERS`, `FIXED_COSTS`...). Mỗi mục có ghi nguồn.
Giá tham khảo tra cứu 12/2026 từ: vnexpress.net (food tour), vietnambooking.com, foody.vn (review hải sản),
danangfantasticity.com (bảng giá vé tham quan 2026), sunparadiseland.com (Bà Nà, khách sạn), kayak.com, vinwonders.com.

## Giới hạn
- Tài khoản và dữ liệu lưu trên trình duyệt của máy đang dùng (localStorage). Muốn đăng nhập từ nhiều máy cần thêm backend (Firebase, Supabase...).
- Sóng hiểu câu bằng luật (rule-based), chạy offline miễn phí. Có thể nối thêm LLM qua backend; không đặt API key trong code chạy ở trình duyệt.
- Muốn tự nhắn nhắc qua Zalo/Telegram/email khi không mở app thì cần server chạy lịch.

## Cập nhật mới
- Chỉ đi Đà Nẵng (đã bỏ Hội An).
- Mỗi thành viên tự chọn cách đi: ✈️ máy bay (~2,1tr khứ hồi), 🚌 xe khách giường nằm (~800k), 🛏️ limousine (~1tr). Tiền vé được tính vào quỹ và hiện trong thời khóa biểu.
- Bắt buộc thuê xe máy: đi chung 2 người 1 xe (~230k) hoặc đi riêng (~450k).
- Ảnh thật từ Wikimedia Commons cho từng địa điểm/món ăn. Mục nào chưa có ảnh riêng thì hiện thẻ TikTok để bấm vào xem video. Mỗi ảnh đều có nút 🎬 TikTok.
- Mở `xem-menu.html` để vào thẳng tab Menu.


## Tài liệu
- [ARCHITECTURE.md](ARCHITECTURE.md): cấu trúc code, đường đi của câu nhắn, quy ước khi sửa
- [OPERATIONS.md](OPERATIONS.md): việc cần làm một lần, kiểm tra, cập nhật dữ liệu, khi đông người dùng
- [tests/README.md](tests/README.md): bộ kiểm tra tự động
