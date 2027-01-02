<div align="center">

# <img src="icons/vietnam-64.png" width="40" alt=""> Việt Nam

**Biến kế hoạch du lịch thành hiện thực.**

Trợ lý AI tiếng Việt đồng hành cùng nhóm bạn từ lúc lập mục tiêu,
tiết kiệm, góp quỹ đến khi chuẩn bị lên đường.

[![CI](https://github.com/Bao11223r/song-danang-2027/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/Bao11223r/song-danang-2027/actions/workflows/test.yml)
[![Product readiness](https://github.com/Bao11223r/song-danang-2027/actions/workflows/product-readiness.yml/badge.svg?branch=main)](https://github.com/Bao11223r/song-danang-2027/actions/workflows/product-readiness.yml)
![Stage](https://img.shields.io/badge/Stage-Product%20Beta-007C91)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=black)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?logo=firebase)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare)

[**Mở app Việt Nam**](https://bao11223r.github.io/song-danang-2027/) ·
[Gói thuê bao](https://bao11223r.github.io/song-danang-2027/pricing/) ·
[Travel Companion](https://bao11223r.github.io/song-danang-2027/app/song-v2.html) ·
[Trải nghiệm du lịch](https://bao11223r.github.io/song-danang-2027/upgrade-v2/travel.html) ·
[Chương trình dùng thử](https://bao11223r.github.io/song-danang-2027/pilot/)

</div>

---

## 01 — Tổng quan

**Đi đâu cũng được ở Việt Nam.** Người dùng nói nơi muốn đến hoặc kiểu đi mình thích; app chọn nơi hợp nhất và gọi đúng nhân vật ra tư vấn: Sóng (biển), Mây (núi), Phố (thành phố), Đèn (di sản), Sen (miền Tây), Lá (rừng, hang động). Nhân vật nào cũng có đủ sáu mục: Tổng quan, Trò chuyện, Khám phá, Kế hoạch, Hồ sơ, Nhóm; quỹ và nhóm của mỗi chuyến tách riêng. Đà Nẵng có thêm khách sạn và bảng giá.

App Việt Nam ra đời từ một vấn đề thực tế: nhóm bạn có mong muốn đi du lịch nhưng mỗi người có ngân sách, thu nhập và sở thích khác nhau. Việc thống nhất chi phí, góp tiền đúng hạn và chọn lịch trình thường mất nhiều thời gian.

Sóng kết hợp quản lý kế hoạch tiết kiệm, kiến thức du lịch Đà Nẵng và hội thoại AI trong một ứng dụng web có thể cài đặt dưới dạng PWA. Nhân vật Sóng tạo trải nghiệm đồng hành xuyên suốt hành trình, không chỉ là một chatbot hỏi đáp.

**Đối tượng ban đầu:** sinh viên, người trẻ đi làm, nhóm bạn và cặp đôi chuẩn bị du lịch.

> **Trạng thái: Product Beta.** Các tính năng được phát triển ở nhiều mức độ khác nhau; chưa có cam kết SLA, kiểm định bảo mật độc lập hoặc bằng chứng product–market fit. Đường dẫn trên là các đích phát hành; kiểm tra trạng thái triển khai trong Actions trước khi công bố.

## 02 — Tính năng

| Nhóm chức năng | Khả năng |
|---|---|
| Quỹ và tài chính | Dự toán theo cá nhân, lịch góp ngày/tuần/tháng, tiến độ, lịch sử, cảnh báo khả năng chi trả và dự báo thiếu quỹ |
| Quản lý nhóm | Vai trò thành viên/trưởng nhóm, chia sẻ tiến độ, trao đổi và thống nhất kế hoạch |
| Du lịch Đà Nẵng | Danh mục địa điểm, món ăn, giá tham khảo, giờ mở cửa, nguồn và gợi ý theo mùa |
| Khách sạn | Tư vấn hạng sao, khu vực, sức chứa, tiện ích, phân phòng và chi phí dự trù |
| Trợ lý AI | Điều phối giữa quy tắc nghiệp vụ, dữ liệu danh mục và LLM; chọn mô hình Bảo và mức nỗ lực |
| Cá nhân hóa | Hồ sơ mã hóa, sở thích, biểu cảm nhân vật, hội thoại tiếng Việt và giọng nói trên trình duyệt hỗ trợ |
| Ngôn ngữ và giao diện | Tiếng Việt và tiếng Anh, giao diện sáng/tối; AI được yêu cầu trả lời theo ngôn ngữ của câu hỏi |
| Nhắc lịch | Nhắc góp quỹ, xuất CSV và lịch iCalendar (.ics), thông báo khi thiết bị/cấu hình hỗ trợ |
| Travel Companion (Beta) | Công cụ lập lịch trình, dự báo thời tiết 7 ngày, bộ nhớ tùy chọn, đề xuất công cụ có xác nhận và chế độ du lịch offline |
| Product Pilot | Trang hướng dẫn, trải nghiệm không đăng nhập và xuất phản hồi tự nguyện để gửi cho người phụ trách |

Sóng chỉ hỗ trợ **lập kế hoạch và ghi nhận sổ quỹ**, không giữ tiền, chuyển tiền hoặc tự đặt phòng. Thao tác ghi quỹ phải tuân theo quy tắc và luồng xác nhận của ứng dụng.

## 03 — Kiến trúc hệ thống

```mermaid
flowchart TD
    U[Người dùng] --> UI[Web App / PWA]
    UI --> R[Bộ điều phối hội thoại]
    R --> B[Quy tắc nghiệp vụ và tính toán]
    R --> K[Danh mục kiến thức du lịch]
    R --> W[Cloudflare Worker]
    W --> L[LLM Bảo 1.1 - 1.4]
    UI --> V[Kho hồ sơ mã hóa trên thiết bị]
    V --> F[Firebase Auth / Firestore]
    UI --> T[Travel Companion Beta]
    T --> O[Open-Meteo / Công cụ cục bộ]
    T --> W
    CI[GitHub Actions] -. kiểm thử và giám sát .-> UI
    CI -. triển khai có cấu hình .-> W
```

| Tầng | Công nghệ |
|---|---|
| Frontend | HTML, CSS, JavaScript, PWA Service Worker |
| AI orchestration | Rule-based routing, catalog retrieval, LLM fallback/AI-first, read-only tools có xác nhận trong Beta |
| Backend | Cloudflare Workers và Workers AI |
| Authentication / database | Firebase Auth, Firestore REST |
| Local storage | IndexedDB, localStorage; Web Crypto cho hồ sơ mã hóa |
| External data | Open-Meteo, danh mục du lịch có nguồn, liên kết bản đồ và trang tra giá |
| Quality & deployment | GitHub Pages, GitHub Actions, Node.js tests, pytest, Playwright |

### Nguyên tắc thiết kế AI

- Phân biệt câu hỏi cần tính toán chính xác, tra cứu danh mục và câu hỏi cần LLM.
- Không dùng nội dung sinh bởi LLM để tự động ghi hoặc xóa khoản góp.
- Hiển thị nguồn và thời điểm tra cứu khi có; không khẳng định giá hoặc phòng trống theo thời gian thực.
- Khi không có mạng hoặc dữ liệu đáng tin cậy, sử dụng chức năng cục bộ hoặc thông báo giới hạn.
- Bảo vệ hồ sơ cá nhân và yêu cầu xác nhận đối với việc chia sẻ bộ nhớ trong Companion.

Xem [ARCHITECTURE.md](ARCHITECTURE.md) để hiểu cấu trúc script và quy ước phát triển.

## 04 — Cấu trúc repository

```text
song-danang-2027/
├── app/                   # Ứng dụng chính, giao diện và hội thoại
│   ├── app-chat.js        # Điều phối câu hỏi và luồng xác nhận
│   ├── agent.js           # Phân tích, tư vấn và tính thử
│   ├── ai.js              # Kết nối mô hình AI
│   ├── know.js            # Tra cứu kiến thức du lịch
│   ├── functions/         # Hàm nghiệp vụ tài chính
│   └── media/             # Ảnh, nhân vật và tài nguyên giao diện
├── worker/                # Cloudflare Worker, xác thực và AI
├── upgrade-v2/            # Travel Companion Beta và công cụ độc lập
├── pilot/                 # Onboarding và phản hồi thử nghiệm
├── tests/                 # Kiểm thử đơn vị và trình duyệt
├── scripts/               # Công cụ vận hành và kiểm tra phát hành
├── .github/workflows/     # CI, kiểm tra sức khỏe, triển khai, nhắc lịch
├── firestore.rules        # Quy tắc truy cập dữ liệu trong repository
├── sw.js                  # Service Worker ứng dụng chính
└── index.html             # Điểm truy cập GitHub Pages
```

## 05 — Chạy cục bộ

**Yêu cầu phát triển:** Git, Node.js 22, Python 3.12. Ứng dụng chính là web tĩnh, không yêu cầu bước build frontend.

```bash
git clone https://github.com/Bao11223r/song-danang-2027.git
cd song-danang-2027
python -m http.server 8000
```

Mở [http://localhost:8000/](http://localhost:8000/) hoặc `http://localhost:8000/upgrade-v2/travel.html` để thử công cụ du lịch độc lập.

Đăng nhập, đồng bộ dữ liệu và AI trực tuyến còn phụ thuộc cấu hình Firebase, origin được cấp quyền và Worker. Dùng môi trường thử nghiệm, không sử dụng dữ liệu tài khoản thật để chạy benchmark.

### Kiểm thử

```bash
node --test tests/unit.test.mjs tests/worker.test.mjs
node --test upgrade-v2/*.test.mjs pilot/feedback.test.mjs

python -m pip install pytest playwright
python -m playwright install chromium
python -m pytest tests -q -p no:cacheprovider
```

Kiểm tra chất lượng sản phẩm:

```bash
node scripts/product-load.mjs 10000
node scripts/product-smoke.mjs
```

- Benchmark cục bộ kiểm tra thuật toán trên dữ liệu tổng hợp; không đại diện cho 10.000 người dùng đồng thời.
- Smoke test kiểm tra endpoint công khai, không gọi AI có xác thực hoặc sửa dữ liệu.
- Playwright dùng Firebase/AI giả lập cho các kịch bản được thiết kế như vậy; không thay thế kiểm thử production hoặc chất lượng LLM thật.
- Trạng thái CI lấy từ badge và [GitHub Actions](https://github.com/Bao11223r/song-danang-2027/actions), không cố định số bài đạt trong README.

## 06 — Bảo mật và quyền riêng tư

Hồ sơ được thiết kế để mã hóa ở thiết bị bằng PBKDF2 và AES-GCM trước khi đồng bộ. Firebase Auth và quy tắc Firestore kiểm soát quyền truy cập; Worker xác thực token trước khi xử lý yêu cầu AI.

- Không commit API key, token, khóa thông báo hoặc dữ liệu người dùng thật.
- Thiết lập bí mật triển khai qua GitHub Actions Secrets và Cloudflare.
- Tính năng AI trực tuyến có thể gửi câu hỏi, lịch sử gần nhất và ngữ cảnh ứng dụng cần thiết tới Worker. Xem cấu hình và mã nguồn trước khi sử dụng dữ liệu nhạy cảm.
- Báo lỗi tắt sẵn; người dùng tự bật trong Cài đặt. Chỉ gửi thông tin kỹ thuật kèm mã người dùng, không gửi nội dung hội thoại.
- Kiểm định phân quyền, xóa/xuất dữ liệu, bảo mật hàng đợi chẩn đoán và quy tắc Firestore là điều kiện trước khi mở rộng công khai.

Chi tiết các rủi ro và tiêu chí phát hành: [PRODUCT.md](PRODUCT.md).

## 07 — Phát hành và vận hành

Frontend sử dụng GitHub Pages; Worker có workflow triển khai riêng khi đã cấu hình quyền và bí mật cần thiết. Việc merge vào `main` không tự chứng minh mọi dịch vụ đã hoạt động trên production.

| Tài liệu | Nội dung |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Cấu trúc hệ thống và quy ước sửa mã |
| [OPERATIONS.md](OPERATIONS.md) | Cấu hình và vận hành các dịch vụ hiện có |
| [PRODUCT.md](PRODUCT.md) | Release gates, bảo mật và tiêu chí sản phẩm |
| [tests/README.md](tests/README.md) | Hướng dẫn kiểm thử |
| [upgrade-v2/COMPANION.md](upgrade-v2/COMPANION.md) | Travel Companion Beta |
| [pilot/RELEASE.md](pilot/RELEASE.md) | Quy trình thử nghiệm với người dùng |

## 08 — Roadmap

| Giai đoạn | Mục tiêu | Trạng thái |
|---|---|---|
| Nền tảng | Quỹ, hồ sơ, nhóm, kiến thức du lịch và hội thoại | Đã có mã nguồn chính |
| Product Beta | Companion, giọng nói, công cụ AI, offline và phản hồi | Đã tích hợp mã nguồn |
| Reliability | Kiểm thử hồi quy, kiểm tra endpoint và chất lượng triển khai | Đang hoàn thiện |
| Market validation | Thử nghiệm nhóm du lịch, đo hài lòng và giữ chân | Chưa kiểm chứng |
| Production | Audit bảo mật, kiểm thử tải staging, chi phí, hỗ trợ và phục hồi | Chưa hoàn tất |
| Mở rộng | Dữ liệu phòng/giá trực tiếp, tuyến đường, tự động hóa có kiểm soát | Định hướng |

## 09 — Đóng góp và tác giả

Khi phát triển tính năng, tạo nhánh riêng, giữ các luồng tài chính và hiệu ứng cũ, bổ sung kiểm thử cho lỗi tái hiện được. Kiểm tra CI trước khi hợp nhất. Khi thay đổi script frontend, đồng bộ shell và phiên bản Service Worker theo tài liệu kiến trúc.

Góp ý kỹ thuật qua [GitHub Issues](https://github.com/Bao11223r/song-danang-2027/issues). Không đăng dữ liệu tài khoản, số tiền cá nhân hoặc thông tin nhạy cảm lên issue công khai.

**Hoàng Văn Bảo** — Trường Đại học Công nghệ, Đại học Quốc gia Hà Nội.

Dự án phát triển độc lập. Việc sử dụng lại mã nguồn, dữ liệu và tài nguyên bên thứ ba cần tuân thủ các quyền và giấy phép tương ứng.

---

<div align="center">

**Việt Nam — Cùng tiết kiệm · Cùng lên kế hoạch · Cùng khám phá.**

</div>
