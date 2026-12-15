/* Giờ mở cửa các điểm chính, tra từ nguồn công khai (tháng 12/2026). Giá và giờ có thể đổi: Sóng luôn ghi ngày tra
   và nhắc kiểm tra lại khi dữ liệu đã cũ. Cập nhật: sửa HOURS và DATA_CHECKED rồi bump ?v= trong index.html. */
const DATA_CHECKED = "2026-12-15"; // ngày tra giá vé, giá phòng, giờ mở cửa gần nhất
const HOURS = {
  bana: { text: "Cáp treo hoạt động khoảng 8:00–22:00; chương trình Ba Na By Night 15:00–22:00. Giờ từng tuyến cáp có thể khác, xem giờ cáp xuống cuối khi lên núi.", src: "Sun Paradise Land (Sun World), 10/2026" },
  dragon: { text: "Phun lửa, phun nước lúc 21:00 tối thứ Sáu, thứ Bảy, Chủ nhật và ngày lễ lớn, kéo dài khoảng 15 phút. Xe qua cầu bị chặn từ khoảng 20:45. Mưa to, gió mạnh có thể hủy.", src: "UBND TP Đà Nẵng qua báo chí; Sun Paradise Land 2026" },
  marble: { text: "Mở cửa hằng ngày khoảng 7:00–17:30. Nên đi sáng sớm cho đỡ nắng.", src: "Vietnam Booking 2026" },
  cham: { text: "Mở cửa hằng ngày 7:00–17:00 (có nguồn ghi nghỉ trưa 11:00–13:00).", src: "Vietnam Airlines, VinWonders" },
  chohan: { text: "Khoảng 6:00–19:00. Tầng trệt đặc sản khô, tầng 2 quần áo.", src: "Toplist, VinWonders" },
  chocon: { text: "Khoảng 6:00/7:00 đến 19:30–22:00 tùy quầy. Đông vui nhất sáng sớm hoặc sau 17:00.", src: "Vietnam Tourism 11/2026" },
  helio: { text: "17:00–22:30 tất cả các ngày.", src: "Vietnam Booking, Vinpearl" },
  chodemst: { text: "18:00–24:00 hằng ngày, vào cửa miễn phí.", src: "VinWonders, mia.vn" },
  art3d: { text: "9:00–20:00 hằng ngày, nhận khách cuối lúc 19:00.", src: "Vietnam Airlines" },
  finearts: { text: "Khoảng 8:00–17:00.", src: "VinWonders" },
  mikazuki: { text: "Thứ 2–thứ 6: 9:00–22:00; thứ 7, Chủ nhật: 8:00–22:00. Khu trong nhà có mái che, đi được cả khi mưa.", src: "mia.vn 2026" },
  haivan: { text: "Hải Vân Quan mở cả ngày, vé 70.000đ (thu từ 2/6/2026).", src: "Tuổi Trẻ, Dân Trí 2026" },
  hoaphuthanh: { text: "Mở cửa hằng ngày khoảng 7:00–17:30.", src: "Sun Paradise Land" },
};
// Dữ liệu đã cũ chưa (quá 120 ngày) và câu ghi chú ngày tra cho câu trả lời
const DataAge = {
  days: () => Math.floor((Date.now() - new Date(DATA_CHECKED)) / 864e5),
  stale: () => DataAge.days() > 120,
  note() {
    const d = new Date(DATA_CHECKED), m = `tháng ${d.getMonth() + 1}/${d.getFullYear()}`;
    return DataAge.stale() ? `⚠️ Số liệu Sóng tra từ ${m}, đã hơn 4 tháng nên có thể đã đổi. Bạn kiểm tra lại trước khi đặt nha.` : `Số liệu tra ${m}.`;
  },
};
