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
ai trễ hạn, tổng quỹ cả nhóm. Khi số hồ sơ khớp với số người đi do trưởng nhóm xác nhận và ai cũng đóng đủ, app báo "Nhóm đã đủ tiền, triển thôi!".
Khi nhóm chưa chốt số người, Sóng hỏi trưởng nhóm đã được gán nhóm sau khi đăng nhập. Chọn **Để sau** để trả lời vào lần đăng nhập tới hoặc vào **Nhóm → Nhập số người đi**. Số người tính cả trưởng nhóm nếu có đi. Thành viên bấm **Cập nhật** để lấy số mới.
Thành viên dùng máy khác bấm "Gửi tiến độ cho trưởng nhóm" (file .json) để trưởng nhóm nhập vào.

Tab **📖 Menu Đà Nẵng** là phụ lục: ảnh + giá từng món ăn, đồ uống, địa điểm, khách sạn.
Tab **🧮 Kế hoạch** có ảnh, mô tả và giá từng địa điểm, món ăn, đồ uống, khách sạn. Bấm + / − để thêm bớt, tổng tiền tự cập nhật.

## Chạy thử
Sau khi cấu hình Firebase, phục vụ thư mục web qua HTTPS hoặc localhost. Tài khoản mới trả lời khảo sát trước khi có số liệu. Lần đăng nhập sau mở Tổng quan.

### Kiểm thử với dự án demo

Dùng Node.js 22, Java 21 và Firebase CLI. Tại thư mục gốc chạy

```sh
npm ci --prefix functions
node -e "require('fs').copyFileSync('data.js','functions/data.js')"
node tests/session.cjs
node tests/ledger.cjs
firebase emulators:exec --project demo-song --only auth,firestore "node tests/emulator.cjs"
```

Bản web đọc firebase-config.js của dự án thật. Chạy các bài test ở trên độc lập với trang web. Khi đổi bảng giá, cần triển khai lại Functions và web cùng nhau.

### Thử hội thoại

- “Tháng này tôi chỉ đóng được 300k, tháng sau bù được không?” áp dụng cho lịch tháng. Sóng hỏi lại nếu chưa có số tiền. Đồng ý chỉ dời phần thiếu, không ghi nhận một khoản thanh toán.
- “Góp 300k”, “Sửa lần cuối 250k”, “Hoàn tác” đều yêu cầu xác nhận. “Chi 45k ăn sáng” và “Hoàn tác chi” dùng sổ chi riêng.
- “Tôi không thích ăn hải sản” đề xuất thay một số món trong danh mục. Đây là bộ lọc sở thích, không bảo đảm nguyên liệu cho người bị dị ứng. “Ăn lại hải sản” bỏ ghi nhớ.
- “Liệu mình có đạt mục tiêu?” dùng mức góp trung bình tối đa 30 ngày. Hồ sơ dưới 7 ngày chỉ hiển thị mức cần góp. Dự báo giả định tốc độ đóng quỹ không đổi.
- Mục Sóng ghi nhớ lưu tối đa 12 tin nhắn gần đây ngoài khảo sát, mỗi tin tối đa 240 ký tự. Có thể xóa ở Tổng quan. Nhập lại lịch .ics khi đổi kế hoạch, xóa lịch cũ để tránh nhắc trùng.


## Chỉnh số liệu
Mọi giá nằm trong `data.js` (mục `CATALOG`, `STAY_TIERS`, `FIXED_COSTS`...). Mỗi mục có ghi nguồn.
Giá tham khảo tra cứu 12/2026 từ: vnexpress.net (food tour), vietnambooking.com, foody.vn (review hải sản),
danangfantasticity.com (bảng giá vé tham quan 2026), sunparadiseland.com (Bà Nà, khách sạn), kayak.com, vinwonders.com.

## Giới hạn
- Hồ sơ lưu theo UID trong Firestore. Đăng nhập lại sau khi tải lại trang. Khi có xung đột, ghi lại thay đổi chưa lưu trước khi đăng nhập lại.
- Sóng kết hợp luật, trạng thái hội thoại và tìm câu mẫu gần nhất bằng bộ ba ký tự. Kết quả tìm gần đúng chỉ gọi chức năng đọc. Đăng nhập và lưu cần mạng. Có thể nối thêm LLM qua backend; không đặt API key trong code chạy ở trình duyệt.
- Muốn tự nhắn nhắc qua Zalo/Telegram/email khi không mở app thì cần server chạy lịch.

## Cập nhật mới
- Chỉ đi Đà Nẵng (đã bỏ Hội An).
- Mỗi thành viên tự chọn cách đi: ✈️ máy bay (~2,1tr khứ hồi), 🚌 xe khách giường nằm (~800k), 🛏️ limousine (~1tr). Tiền vé được tính vào quỹ và hiện trong thời khóa biểu.
- Bắt buộc thuê xe máy: đi chung 2 người 1 xe (~230k) hoặc đi riêng (~450k).
- Ảnh thật từ Wikimedia Commons cho từng địa điểm/món ăn. Mục nào chưa có ảnh riêng thì hiện thẻ TikTok để bấm vào xem video. Mỗi ảnh đều có nút 🎬 TikTok.

## Chuyển sang Firebase Auth

1. Kiểm tra các collection khác trước khi triển khai. Bộ rules này chỉ cho phép đọc trực tiếp hồ sơ của chính mình tại members/{uid}, chặn cả accounts cũ. Sao lưu riêng dữ liệu cũ và rules, tạm ngừng ghi khi chuyển. Không đưa bản sao vào Git.
2. Bật Authentication → Email/Password. Kiểm thử trên dự án thử nghiệm với hai UID. Chạy node tests/session.cjs để kiểm tra logic mô phỏng. Kiểm tra riêng bằng Rules Playground rằng khách, UID khác, truy vấn danh sách và bản ghi sai revision bị từ chối.
3. Xác minh chủ sở hữu từng tài khoản cũ ngoài ứng dụng. Chỉ chuyển sau khi xác nhận UID mới và email đã xác minh. Dùng Admin SDK trong môi trường tin cậy để tạo tài liệu mới chưa tồn tại với revision bằng 1 và rec là chuỗi JSON chứa member gồm profile, plan, contributions và createdAt đã kiểm tra. Không chuyển pass, role hoặc dữ liệu tài khoản khác. Đối chiếu số tiền với thành viên. Cấp claim admin=true riêng cho trưởng nhóm đã xác thực.
4. Triển khai ba callable saveMember, setGroupSize và groupProgress tại asia-southeast1 cùng rules và bản web. Xác minh gói thanh toán và đặt cảnh báo chi phí trước khi phát hành. Bản web cũ sẽ mất quyền truy cập. Xoá khóa dnTrip.v2 trên từng trình duyệt sau khi xác nhận sao lưu và chuyển dữ liệu. Yêu cầu đổi mật khẩu cũ nếu đã dùng lại ở nơi khác.
5. Gán custom claim group cho các UID đã xác minh trong cùng nhóm. Mỗi người chọn chia sẻ tại Tổng quan và có một phiếu. Chỉ tổng đã đóng, tổng mục tiêu, số người chia sẻ và số phiếu được trả về. Với nhóm nhỏ, người xem có thể suy ra dữ liệu cá nhân. Khi đổi nhóm hoặc thu hồi quyền cần xóa progress/{uid} cũ và làm mới token.
6. Bảng chi tiết của trưởng nhóm dùng file được gửi tự nguyện. File xuất chứa tên, kế hoạch và giao dịch. Không xuất thu nhập, nguồn thu, hội thoại và sổ chi. Nhật ký chỉnh sửa trong members/{uid}/audit chỉ dành cho quản trị máy chủ, vẫn còn sau khi xóa hồ sơ. Thống nhất chính sách lưu giữ trước khi sử dụng thật.
7. Mã cấu hình Firebase Web công khai đã có trong dự án. Không lưu khóa riêng Admin SDK hoặc khóa API mô hình trên GitHub. Cấu hình yêu cầu mật khẩu tối thiểu 8 ký tự trong Firebase Authentication trước khi mở đăng ký, vì kiểm tra trên giao diện chỉ áp dụng cho trình duyệt dùng giao diện này.

## Giao diện Sóng và Lịch iPhone

Các ảnh dưới đây dùng dữ liệu minh họa. Giao diện điện thoại được kiểm tra ở chiều rộng 320–430 px bằng Chromium với nhận diện iPhone mô phỏng.

[Đăng nhập](docs/dang-nhap.jpg) · [Tổng quan](docs/tong-quan.jpg) · [Điện thoại](docs/dien-thoai.jpg) · [Lịch iPhone](docs/lich-iphone.jpg)

1. Mở **Tổng quan → Thêm vào Lịch iPhone**, chọn giờ địa phương và tùy chọn báo trước ba ngày. Mặc định tiêu đề không có số tiền.
2. Tải tệp hoặc dùng Chia sẻ nếu máy hỗ trợ. Mở tệp và xác nhận thêm các sự kiện. Nếu Safari chỉ tải tệp, có thể gửi cho chính mình và mở tệp đính kèm trong [Mail trên iPhone](https://support.apple.com/en-ie/guide/iphone/ipha0d932e96/ios).
3. Kiểm tra cảnh báo và quyền thông báo của Lịch. File chỉ phản ánh thời điểm xuất. Khi đổi kế hoạch hoặc đã đóng tiền, chỉnh hoặc xóa sự kiện cũ trước khi nhập lại. Có thể dùng lịch riêng cho chuyến đi để dễ quản lý.

Lịch bỏ qua các kỳ đã đủ tiền. Kỳ quá hạn được gộp vào lần nhắc gần nhất còn ở tương lai. Tệp được tạo trên thiết bị, không đưa lên máy chủ. Kiểm tra tạo lịch bằng `node tests/calendar.cjs`.
