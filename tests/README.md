# Bộ kiểm tra Sóng

- `unit.test.mjs`: hàm tính toán thuần (mã VietQR, lịch nhắc góp, đọc số tiền). Chạy: `node --test tests/unit.test.mjs`
- `test_chat.py`: trò chuyện thật với Sóng trong trình duyệt, máy chủ Firebase giả (`mock_firebase.py`), không chạm dữ liệu thật.
  Chạy: `pip install pytest playwright && python -m playwright install chromium && python -m pytest tests -q`

Mỗi lần sửa Sóng trả lời sai, thêm một bài vào `test_chat.py` để lỗi không quay lại.
Viết bài mới: `c = app.new_user("ten", WORKER)` rồi `c.say("câu nhắn")`, `c.tap("chữ trên nút")`, `c.js("P().name")`.
GitHub Actions tự chạy cả hai mỗi lần đẩy lên `main` (xem tab Actions).
