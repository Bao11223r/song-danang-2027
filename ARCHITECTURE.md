# Kiến trúc Sóng

Trang tĩnh (GitHub Pages), JavaScript thuần, không build. Firebase Auth + Firestore gọi bằng REST, không SDK.

## Thứ tự tải (app/index.html)
Các file là script thường, **dùng chung biến toàn cục**, nên thứ tự `<script>` quan trọng:

| Nhóm | File | Việc |
|---|---|---|
| Nền | `store.js` `cloudsync.js` `vault.js` | Lưu trữ trên máy (IndexedDB), đồng bộ mã hóa lên Firestore, mở khóa hồ sơ |
| Dữ liệu | `data.js` `hotel-data.js` `hours.js` `season.js` | Danh mục địa điểm, món, giá; khách sạn; giờ mở cửa + ngày tra (`DATA_CHECKED`); mùa |
| Hiểu câu | `assistant.js` `numbers.js` `hotel-chat.js` `hotel-advice.js` | Chuẩn hóa chữ, đọc số tiền, hỏi khách sạn, tư vấn phòng |
| Lõi app | `app-core.js` → `app-media.js` → `app-chat.js` → `app-survey.js` → `app-plan.js` → `app-tabs.js` → `app.js` | Tách từ app.js cũ theo đúng thứ tự. `app-chat.js` có `route()` – nơi mọi câu nhắn đi qua |
| Mở rộng | `hotel-hint.js` `account.js` `dashboard.js` `teamcloud.js` `extras.js` `talk.js` `ai.js` `feedback.js` `agent.js` | Bọc thêm hàm của lõi (ví dụ `greet = function(){…}`) |

## Đường đi của một câu nhắn
`handle()` → `reply()` (tách câu gộp "góp… mà…") → `route()`:
khủng hoảng (`Talk.crisis`) → câu khảo sát → góp ý / sửa nhanh (`Feedback`, `QuickEdit`) → tư vấn khách sạn →
tiền góp → `Talk.early` → `understand()` → `Agent.handle` (địa điểm, món, tính thử) → các quy tắc khác →
`Talk.fallback` (nếu bật AI: `SongAI` hỏi máy chủ AI trước).

Quy tắc luôn xử lý tiền (ghi, xóa khoản góp). AI chỉ trả lời câu quy tắc không hiểu, không đụng vào sổ quỹ.

## Lịch trình và đồ dùng chuyến đi
- `functions/budget.js`: `scheduleTripVisits` xếp điểm vào khung giờ. `TRIP_AREAS` gom điểm cùng khu, `TRIP_OPEN` tránh giờ đóng cửa (khớp với `hours.js`), Cầu Rồng ưu tiên tối thứ Sáu–Chủ nhật. Thêm địa điểm mới phải khai báo khu, `tests/schedule.test.mjs` sẽ báo nếu quên.
- **`system.js` là nguồn khai báo duy nhất** của nhân vật (tên, tính cách, màu, đồ cần mang, lưu ý), sáu mục, trường dữ liệu chung/riêng và việc AI làm được. Trình duyệt và `worker/song-ai.js` cùng đọc tệp này; lời dặn mô tả hệ thống cho AI được sinh từ đây (`SONG_SYSTEM.describe`). Thêm nhân vật: thêm một mục ở `VN_GUIDES`, một hình ở `vnGuideArt`, một dòng `[data-g]` trong `vn.css`. `tests/system.test.mjs` báo lỗi nếu có chỗ lệch.
- **`actions.js` (`SongActions`) là đường duy nhất để sửa chuyến đi bằng lời**, cho cả câu người dùng nhắn và thẻ `[[do:…]]` AI đề xuất (AI chỉ đề xuất, người dùng bấm mới sửa). Sửa xong gọi `commit()`: chia lại lịch góp, lưu, vẽ lại đủ sáu mục, nhóm nhận số mới. Không trang nào tự giữ bản sao số liệu: tất cả tính từ `computePlan(U())`.
- `login-cast.js`: dàn nhân vật toàn thân ở màn hình đăng nhập. Mỗi nhân vật có `clip` (video thật đúng vùng, nhúng từ Pixabay), `back()` (cảnh vẽ thay thế) và `front()` (nhân vật, đạo cụ). Thêm nhân vật vào `VN_GUIDES` thì thêm một mục ở đây.
- `login-scenes.js`, `login-scenes.css`: con sóng quét ngang để tự chuyển cảnh, không có nút điều khiển. Lời thoại ở `login` trong `system.js`. Chỉ dựng cảnh đang xem, chỉ tải video cảnh đang xem và cảnh kế tiếp; không tải khi người dùng bật tiết kiệm dữ liệu, giảm chuyển động hoặc mạng 2G. Video hỏng thì thử cỡ khác, hết cỡ thì giữ cảnh vẽ. Nguồn video mới phải thêm vào `media-src` trong CSP.
- Video đăng nhập (giấy phép Pixabay, không bắt buộc ghi nguồn, tên tác giả hiện khi rê chuột): Mây 328363 chảolở, Phố 14385 kieutruongphoto, Đèn 151766 Quankawa, Sen 93764 MingMedia, Lá 215450 Quankawa. Sóng dùng `media/da-nang-beach.*`.
- `guide.css`, `guide-dark.css` sinh bởi `scripts/build-guide-theme.py` (chạy sau `build-dark.py`): đổi màu chủ đạo cả app theo `hue` của nhân vật, giữ nguyên độ sáng nên độ tương phản không đổi.
- `vn-data.js`, `vn-engine.js`, `vn-trip.js`, `vn.js`, `vn.css`: đi đâu cũng được ở Việt Nam, nơi nào cũng có đủ sáu mục như Đà Nẵng. `vn-data.js` là danh mục nơi đến và sáu nhân vật; thêm nơi mới là thêm một dòng. `vn-engine.js` hiểu câu hỏi, chọn nơi (`VNEngine`) và tính ngày đi, dự toán, lịch (`VNPlan`, trả về đúng khuôn của `functions/budget.js`), không dùng DOM hay mạng. `vn-trip.js` (`SongTrip`) đổi chuyến: dữ liệu chuyến đang mở nằm ở chỗ cũ (`U().contributions`, `P().departDate`, `U().group`…), chuyến khác cất trong `U().tripBox`, danh sách trường ở `SONG_SYSTEM.keys`; thay nội dung `CATALOG`; đổi chữ "Đà Nẵng", "Sóng" trên màn hình. `vn.js` là màn hình "Đi đâu". Nhóm có trường `trip` để mã nhóm vào đúng chuyến. Nơi khác Đà Nẵng chưa có giá thật và danh sách khách sạn.
- `vn-load.js` (`VNInfo`): cửa duy nhất đọc mô tả, giá, ảnh của 68 nơi; dữ liệu ở `vn-info.js` và `vn-photos.js`, chỉ tải khi cần. Giá có url là đã tra, không có là ước tính. `vn-explore.js` vẽ mục Khám phá, `vn-know.js` trả lời khi AI tắt, `type.css` giữ thang chữ và khoảng cách (phải nạp sau cùng).
- `price-look.js` (`SongPrice`): tra giá trên web qua máy chủ AI (`findPrice` trong `worker/song-ai.js`, cần secret `TAVILY_API_KEY`). Máy chủ chỉ nhận số nằm nguyên văn trong trang nguồn; mở chuyến là tự tra mọi mục chưa có nguồn, giá đáng tin giữ 30 ngày trên máy và tự thay giá ước tính ở mọi mục, không hiện link. Tiền ăn tính theo giá món (`meals` trong `vn-engine.js`). Vé dùng chung nhiều điểm khai báo ở `SHARED` trong `vn-engine.js`.
- Sửa xong chạy theo thứ tự: `build-dark.py`, `build-guide-theme.py`, `bump-assets.py` (tự tăng `?v=` và `CACHE`), `sync-index.py`.
- `trip-kit.js`: ba thẻ con của tab Kế hoạch (Lịch, Chuẩn bị, Sổ tay). Danh sách lưu ở `P().kit`. Tỷ giá lấy từ open.er-api.com, giữ bản gần nhất trên máy để dùng khi mất mạng; phải giữ dòng ghi nguồn.
- **Bình chọn nơi và ngày đi:** `vote.js` (`SongVote`: dữ liệu `polls/…`, đếm phiếu, bảng bình chọn) dùng chung cho `vote-app.js` (`VoteApp`, trưởng nhóm, trong app) và `vote.html` + `vote-page.js` (khách vào bằng link, không cần tài khoản). Khách dùng phiên ẩn danh của Firebase: phải bật **Authentication → Sign-in method → Anonymous**, và `firestore.rules` coi ẩn danh là chưa đăng nhập ở mọi nơi trừ `polls`. Máy chủ AI cũng từ chối token ẩn danh. Lớp CSS bắt đầu bằng `bc-`. Chốt xong, app mở chuyến đúng ngày, tạo nhóm, rồi đưa khách vào bằng `?join=MÃ&trip=nơi`. Thêm loại bình chọn: `KINDS` trong `vote.js` và luật `options`.

## Ngôn ngữ và giao diện
- Tiếng Việt là bản gốc trong mã. `i18n.js` dịch chữ ngay trên DOM theo từ điển `i18n-en.js` (chỉ tải khi cần). Đổi một câu tiếng Việt thì sửa khóa tương ứng; câu chưa dịch xem bằng `SongI18n.missing()` trong Console.
- `lang-bridge.js` đổi lệnh tiếng Anh ("add 200k") thành câu tiếng Việt rồi chạy qua luật cũ. Không ghi tiền theo đường riêng.
- `dark.css` là file tự sinh: sửa màu ở CSS sáng xong chạy `python3 scripts/build-dark.py`.

## Quy ước khi sửa
- Hằng/biến cấp cao (`const Team = …`) không nằm trên `window`: kiểm tra bằng `typeof Team !== "undefined"`.
- Muốn mở rộng một hàm của lõi: bọc lại trong file mới (xem `hotel-hint.js`), file đó phải tải **sau** `app.js`.
- Sửa `app/index.html` xong: tăng `?v=` của file đã sửa, tăng `CACHE` trong `sw.js`, chạy `python3 scripts/sync-index.py`.
- Sửa Sóng trả lời sai: thêm một bài vào `tests/test_chat.py` (xem `tests/README.md`).

## Bảo mật
- Hồ sơ mã hóa trên máy (PBKDF2 600k + AES-GCM) trước khi lên Firestore; máy chủ không đọc được.
- Quy tắc Firestore nằm ở `firestore.rules` (bản trong repo là bản chuẩn; dán vào Console khi đổi).
- Khóa API AI chỉ nằm ở Cloudflare Worker (`worker/`), không bao giờ ở trang.

## Tên app và bản cài về máy

- Tên app là **Việt Nam**. "Sóng" chỉ còn là tên nhân vật AI biển. Khóa lưu trữ `song.*`, tên máy chủ và địa chỉ trang giữ nguyên để không mất dữ liệu cũ.
- `launch.js` chạy ngay sau `<body>`: nếu mở từ biểu tượng đã cài thì thêm `html.is-app`, hiện màn hình mở app và cung cấp `AppScene` (phong cảnh theo nhân vật, màu theo giờ). `native.js` dựng cảnh đầu trang và "việc hay làm". `native.css` chứa toàn bộ kiểu dáng, tự lo sáng, tối và màu nhân vật.
- Giao diện chung ở `look.css` và `look.js` (mọi cỡ màn hình): thanh bên tối, tiêu đề phông Anton (`fonts/anton-vi.woff2`), ảnh bìa là cảnh của nhân vật, thẻ số liệu, việc tiếp theo, đội AI, mục lục Nhóm. `desktop.*` chỉ còn phần riêng của máy tính: tài khoản ở thanh bên, cột cạnh trò chuyện, phím tắt.
- Cử chỉ ở `guide-act.js` (vẽ tay, đạo cụ, lời nói, đạo diễn) và `guide-act.css` (chuyển động). Mỗi nhân vật có 4 cử chỉ chung và 2 trò riêng (`OWN`). Khung ngoài mang `data-act`. Thêm cử chỉ: thêm hàm vào `ACT`, câu vào `SAY`, thời lượng vào `TIME`, dòng hiện và nét mặt ở CSS. Nhân vật đứng riêng: `GuideScene.actor(nhân vật, cử chỉ)`.
- Đếm ngày: `TRIP.departureDate` chỉ là mốc tạm để chia kỳ góp. Câu nào nói "còn N ngày" phải kiểm tra `P().departDate` trước. Trang đăng nhập đọc `nextTrip` (chỉ tên nơi và ngày).
- Biểu tượng vẽ bằng `scripts/build-icon.mjs` (bản chi tiết và bản gọn cho cỡ nhỏ), xuất ra `icons/vietnam-*.png`. Đổi hình lần sau thì ĐỔI TÊN TỆP, nếu không máy đã lưu hình cũ sẽ không tải lại. Các tên cũ `icon-192.png`… giữ lại cho máy còn mở trang cũ, nội dung là hình mới.
