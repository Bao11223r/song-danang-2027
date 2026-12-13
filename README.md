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

**Trưởng nhóm** được cấp custom claim admin qua Firebase Admin SDK. Tab trưởng nhóm hiển thị tiến độ đã nhập,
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
- Hồ sơ lưu theo UID trong Firestore. Đăng nhập lại sau khi tải lại trang. Khi có xung đột, ghi lại thay đổi chưa lưu trước khi đăng nhập lại.
- Sóng hiểu câu bằng luật (rule-based). Đăng nhập và lưu cần mạng. Có thể nối thêm LLM qua backend; không đặt API key trong code chạy ở trình duyệt.
- Muốn tự nhắn nhắc qua Zalo/Telegram/email khi không mở app thì cần server chạy lịch.

## Cập nhật mới
- Chỉ đi Đà Nẵng (đã bỏ Hội An).
- Mỗi thành viên tự chọn cách đi: ✈️ máy bay (~2,1tr khứ hồi), 🚌 xe khách giường nằm (~800k), 🛏️ limousine (~1tr). Tiền vé được tính vào quỹ và hiện trong thời khóa biểu.
- Bắt buộc thuê xe máy: đi chung 2 người 1 xe (~230k) hoặc đi riêng (~450k).
- Ảnh thật từ Wikimedia Commons cho từng địa điểm/món ăn. Mục nào chưa có ảnh riêng thì hiện thẻ TikTok để bấm vào xem video. Mỗi ảnh đều có nút 🎬 TikTok.

## Chuyển sang Firebase Auth

1. Kiểm tra các collection khác trước khi triển khai. Bộ rules này chỉ cho phép thao tác riêng trên members/{uid}, chặn cả accounts cũ. Sao lưu riêng dữ liệu cũ và rules, tạm ngừng ghi khi chuyển. Không đưa bản sao vào Git.
2. Bật Authentication → Email/Password. Kiểm thử trên dự án thử nghiệm với hai UID. Chạy node tests/session.cjs để kiểm tra logic mô phỏng. Kiểm tra riêng bằng Rules Playground rằng khách, UID khác, truy vấn danh sách và bản ghi sai revision bị từ chối.
3. Xác minh chủ sở hữu từng tài khoản cũ ngoài ứng dụng. Chỉ chuyển sau khi xác nhận UID mới và email đã xác minh. Dùng Admin SDK trong môi trường tin cậy để tạo tài liệu mới chưa tồn tại với revision bằng 1 và rec là chuỗi JSON chứa member gồm profile, plan, contributions và createdAt đã kiểm tra. Không chuyển pass, role hoặc dữ liệu tài khoản khác. Đối chiếu số tiền với thành viên. Cấp claim admin=true riêng cho trưởng nhóm đã xác thực.
4. Triển khai rules cùng đợt phát hành web. Bản web cũ sẽ mất quyền truy cập. Xoá khóa dnTrip.v2 trên từng trình duyệt sau khi xác nhận sao lưu và chuyển dữ liệu. Yêu cầu đổi mật khẩu cũ nếu đã dùng lại ở nơi khác.
5. Trưởng nhóm chỉ xem file tiến độ được chia sẻ thủ công. File có thể chứa thu nhập và thông tin cá nhân.
