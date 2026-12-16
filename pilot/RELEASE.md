# Product pilot – cổng phát hành
## Định vị
Nhóm bạn trẻ Việt Nam chuẩn bị ngân sách cho chuyến du lịch. Không mở thu phí trong đợt thử nghiệm.
## Trước khi mời người dùng
- [ ] CI sau merge xanh và mở được các trang app/song-v2.html, upgrade-v2/travel.html và pilot/.
- [ ] Kiểm tra trên iPhone Safari/PWA và Android Chrome: đăng nhập, tài khoản khác, góp quỹ cũ, đọc bộ nhớ, đồng bộ, xóa, mất mạng, lỗi API, giọng nói.
- [ ] Kiểm tra Firestore thực tế và phân quyền nhóm; test giả lập không thay audit bảo mật.
- [ ] Xác minh chính sách quyền riêng tư, kênh hỗ trợ, xóa tài khoản, sao lưu/khôi phục, nghĩa vụ pháp lý trước khi mở công khai.
- [ ] Xác định hạn mức AI và chi phí thực; thiết lập giám sát, cảnh báo, quy trình sự cố.
- [ ] Kiểm tra giấy phép và độ mới dữ liệu du lịch. Không quảng cáo giá/phòng trống theo thời gian thực.
## Pilot
Mời 5 nhóm đầu tiên rồi tăng tới 20 nhóm nếu không có lỗi nghiêm trọng. Dùng phản hồi JSON tự nguyện hoặc phỏng vấn; không thu dữ liệu cá nhân hoặc chi tiết quỹ. Chỉ tổng hợp phản hồi đã được chia sẻ.
## Mục tiêu (chưa phải kết quả)
- Hoàn tất thiết lập kế hoạch: >=70% số người thử được mời.
- Hoàn thành nhiệm vụ: >=80% số lần thử có ghi nhận.
- Hài lòng: >=4/5, ghi số mẫu.
- Quay lại trong 30 ngày: >=30% cohort, chỉ đo khi có phương pháp đồng thuận.
- Không có lỗi nghiêm trọng đã biết; tài chính chính xác trên toàn bộ ca kiểm thử định lượng.
## Khi lỗi
Dừng mời người mới, ghi nhận bước tái hiện đã ẩn danh. Trang gốc vẫn là đường lui; không sửa dữ liệu quỹ hoặc xóa cache người dùng để chữa lỗi. Không rollback nhánh main bằng force push.
## Giới hạn
Không có thanh toán, tự động theo dõi người dùng, gửi form lên server, số liệu thị trường đã xác nhận, hay cam kết SLA. Cần người vận hành thật và kiểm chứng thực tế trước khi thương mại hóa.
