"""Bộ 40 câu hỏi kiểu người dùng thật: đo Sóng chọn đúng đường (luật / AI) và trả lời đúng.
Mỗi lần sửa luật hay thêm tính năng, bộ này phải giữ nguyên 40/40. Thêm câu mới khi gặp lỗi thật (xem báo lỗi trong Firestore "feedback")."""
from harness import WORKER

CASES = [
 # Quỹ & lịch góp
 ("còn thiếu bao nhiêu", "rule", ["thiếu","còn"]),
 ("lịch góp của mình thế nào", "rule", ["lịch góp"]),
 ("tháng này phải góp bao nhiêu", "rule", ["đ"]),
 ("góp 300k", "rule", ["300.000"]),
 ("mình có kịp đủ quỹ không", "rule", ["Kịp","kịp","thiếu"]),
 ("lịch sử góp", "rule", ["góp"]),
 ("rút 1 triệu khỏi quỹ vì có việc gấp", "rule", ["chưa có gì để rút"]),
 ("reset quỹ", "rule", ["0đ"]),
 # Sửa hồ sơ
 ("đổi tuổi thành 25", "rule", ["25","tuổi"]),
 ("đổi sang góp hàng tuần", "rule", ["tuần"]),
 ("đổi ngày đi sang 20/6/2027", "rule", ["20/06"]),
 ("bỏ Bà Nà khỏi kế hoạch", "rule", ["Bà Nà"]),
 ("nhóm mình 6 người", "rule", ["6 người"]),
 ("mình khai sai lương rồi, lương 15 triệu", "rule", ["15 triệu"]),
 # Chi phí, đi lại
 ("chi phí chuyến đi bao nhiêu", "rule", ["Đi lại","Mục tiêu"]),
 ("vé máy bay bao nhiêu", "rule", ["Vietnam Airlines","Vietjet","Bamboo"]),
 ("bà nà bn tiền", "rule", ["1.000.000"]),
 # Địa điểm, ăn uống
 ("Cầu Rồng phun lửa khi nào", "rule", ["21:00"]),
 ("Chợ Cồn ở đâu", "rule", ["Chợ Cồn"]),
 ("có những món đặc sản nào", "rule", ["Mì Quảng","món"]),
 ("trời mưa thì đi đâu", "rule", ["Bảo tàng"]),
 ("chỗ check-in miễn phí nào đẹp", "rule", ["miễn phí","Miễn phí"]),
 ("ăn gì", "rule", ["🍜","Mì","ăn"]),
 # Khách sạn
 ("gợi ý khách sạn 3 sao gần biển", "rule", ["★","sao"]),
 ("My Khe Hotel giá bao nhiêu", "rule", ["My Khe Hotel"]),
 ("khách sạn Valentine ở đâu", "rule", ["VALENTINE","Valentine"]),
 ("6 nam 1 phòng và 6 nữ 1 phòng", "rule", ["6"]),
 # Nhóm, ứng dụng
 ("nhóm tôi bao nhiêu người", "rule", ["nhóm","Nhóm"]),
 ("Sóng làm được những gì?", "rule", ["Cẩm nang"]),
 ("ai làm ra Sóng", "rule", ["Hoàng Văn Bảo"]),
 # Cảm xúc ngắn
 ("mình mệt quá", "rule", ["Mệt","mệt","nghỉ","vất vả"]),
 ("kể chuyện cười", "rule", []),
 # Ngoài lề, cần AI
 ("giải phương trình x^2 - 5x + 6 = 0", "ai", []),
 ("nên mặc gì khi đi Bà Nà", "ai", []),
 ("so sánh đi máy bay và tàu hỏa cái nào thoải mái hơn cho người say xe", "ai", []),
 ("hôm nay mình buồn, bạn kể cho mình một câu chuyện tình yêu thật sâu sắc được không?", "ai", []),
 ("viết giúp mình lời nhắn rủ cả nhóm góp quỹ đúng hạn", "ai", []),
 ("Đà Nẵng có lễ hội pháo hoa không, nên đi xem ở đâu", "any", ["pháo hoa","DIFF"]),
 ("dịch sang tiếng Anh: chúng tôi muốn đặt 2 phòng", "ai", []),
 ("tại sao biển Mỹ Khê được gọi là đẹp nhất hành tinh", "ai", []),
]


def test_eval_set_40_of_40(app):
    app.ai_calls.clear()
    c = app.new_user("evalset", WORKER, ai=lambda b: "«AI»")
    wrong = []
    for q, want, keys in CASES:
        n = len(app.ai_calls)
        r = c.say(q)
        used_ai = len(app.ai_calls) > n or "«AI»" in r
        chips = c.chips()
        if any("Thôi" in x for x in chips): c.tap("Thôi")
        elif any(x.strip() in ("✖️ Không", "Không") for x in chips): c.tap("Không")
        hit = any(k in r for k in keys) if keys else True
        ok = (not used_ai and hit) if want == "rule" else used_ai if want == "ai" else (used_ai or hit)
        if not ok: wrong.append((q, want, "AI" if used_ai else "luật", r[:120]))
    assert not wrong, f"{len(CASES) - len(wrong)}/{len(CASES)} đúng. Sai: " + " || ".join(map(str, wrong))
