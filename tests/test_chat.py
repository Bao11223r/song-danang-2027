"""Kịch bản trò chuyện thật với Sóng. Mỗi lỗi từng gặp đều có một bài ở đây để không quay lại."""
from harness import WORKER


def test_onboarding_worker(app):
    c = app.new_user("onb1")
    assert "tên gì" in c.say("chào Sóng")                      # chào hỏi lúc hỏi tên: chào lại, không báo lỗi
    assert "tuổi" in c.say("tên mình là Hùng nha")
    for a in WORKER[1:]:
        last = c.say(a)
    assert "Chọn ngày đi" in last and "Kỳ cuối" not in last     # chưa có ngày đi thì chưa chia kỳ góp
    assert c.js("P().name") == "Hùng" and c.js("P().onboarded")


def test_onboarding_student_let_song_choose(app):
    c = app.new_user("onb2")
    for a in ["Lan", "20", "sinh viên", "bố mẹ cho", "3 triệu", "hằng tuần", "nữ", "chụp ảnh"]:
        r = c.say(a)
    assert "Sóng gợi ý 2 sao" in r and "vì bạn còn đi học" in r
    assert any("· gợi ý" in x for x in c.chips())
    r = c.tap("Để Sóng chọn giúp")
    assert "Sóng chọn giúp: 2 sao" in r
    c.say("cùng giới"); c.say("4")
    r = c.say("tùy")
    assert "Sóng chọn ra 3 phòng" in r
    first = c.chips()[0]
    assert "San San" in first, "Sinh viên phải được gợi ý phòng rẻ trước: " + first


def test_typed_hotel_words(app):
    c = app.new_user("onb3", WORKER[:8])
    assert "gần biển" in c.say("tiết kiệm thôi").lower()       # "tiết kiệm" hiểu là hạng sao thấp


def test_contribution_flow(onboarded):
    c = onboarded
    assert "1.500.000đ" in c.say("góp 1tr5 rồi nha")
    r = c.say("còn thiếu bao nhiêu")
    assert "chưa ghi" in r                                     # nhắc khoản đang chờ xác nhận
    assert "Sóng đã ghi 1.500.000đ" in c.say("đúng")
    assert "Xóa khoản góp gần nhất" in c.say("hủy góp vừa rồi")
    assert "Đã hoàn tác" in c.say("đồng ý")


def test_mixed_message_pay_then_question(onboarded):
    c = onboarded
    r = c.say("góp 200k rồi, mà bà nà mấy giờ mở")
    assert "200.000đ" in r and "trả lời ngay sau" in r
    r = c.say("ok")
    assert "Sóng đã ghi 200.000đ" in r and "Bà Nà" in r


def test_amount_question_does_not_trap(onboarded):
    c = onboarded
    c.say("ghi khoản góp")
    r = c.say("tạm biệt")
    assert "chính xác bao nhiêu" not in r


def test_item_questions_and_followups(onboarded):
    c = onboarded
    assert "1.000.000đ" in c.say("bà nà bn tiền z")
    assert "Bà Nà" in c.say("thế giá vé bao nhiêu")           # hỏi tiếp, không nhắc lại tên
    assert "Cầu Rồng" in c.say("còn cầu rồng thì sao")
    r = c.say("chè sầu với kem bơ cái nào rẻ hơn")
    assert "Tiết kiệm hơn" in r and "Kem bơ" in r


def test_what_if_and_plan_changes(onboarded):
    c = onboarded
    assert "tiết kiệm" in c.say("nếu đi xe khách thì tiết kiệm bao nhiêu")
    if not c.js("P().departDate"): assert "Bạn chọn ngày đi" in c.say("nếu mỗi tháng góp 3tr thì bao lâu đủ")
    c.js("void(P().departDate='2027-12-20')"); assert "Kịp trước ngày đi" in c.say("nếu mỗi tháng góp 3tr thì bao lâu đủ"); c.js("void(delete P().departDate)")
    assert "Quỹ giảm" in c.say("bỏ bà nà")
    assert "Đã bỏ" in c.say("ok")


def test_general_trip_questions(onboarded):
    c = onboarded
    assert "nên mang" in c.say("ko bít nên mang gì")
    assert "tháng 3 đến tháng 8" in c.say("nên đi tháng mấy")


def test_point_edits(onboarded):
    c = onboarded
    assert "Tuổi: 23 → 24" in c.say("đổi tuổi thành 24")
    assert "Tên: Hùng → Hưng" in c.say("mình tên Hưng chứ không phải Hùng")
    assert "Hằng tuần" in c.say("đổi sang góp hàng tuần")
    assert "Bamboo" in c.say("đổi hãng sang bamboo")
    assert "Xe máy" in c.say("thuê xe riêng nhé, sửa lại")
    assert "Quà: 300.000đ → 500.000đ" in c.say("đổi tiền quà thành 500k")


def test_travel_edit_needs_kind_of_train(onboarded):
    c = onboarded
    assert "ghế mềm" in c.say("đổi sang tàu")
    c.say("giường nằm")
    assert c.js("P().travel") == "train_berth"


def test_edit_flow_escape(onboarded):
    c = onboarded
    c.say("đổi phương tiện")
    r = c.say("cầu rồng phun lửa lúc nào")
    assert "giữ nguyên thông tin cũ" in r and "Cầu Rồng" in r


def test_feedback(onboarded):
    c = onboarded
    c.say("bà nà mấy giờ mở")
    r = c.say("sóng trả lời sai rồi")
    assert "bà nà mấy giờ mở" in r
    c.say("mình muốn biết giờ mở cửa cụ thể")
    fb = c.js("U().feedback")
    assert fb and fb[-1]["want"] == "mình muốn biết giờ mở cửa cụ thể"
    r = c.say("nên thêm chế độ tối")
    assert "Ý hay" in r and "Hoàng Văn Bảo" in r


def test_hotel_advice_from_profile(onboarded):
    c = onboarded
    r = c.say("tư vấn khách sạn")
    assert "Theo hồ sơ của bạn" in r and "4 người" in r
    r = c.tap("Rẻ hơn")
    assert "rẻ nhất trước" in r


def test_talk_and_small_talk(onboarded):
    c = onboarded
    assert "Sóng" in c.say("dạo này mình buồn quá")
    assert c.say("kể chuyện cười đi")
    assert "Hùng" in c.say("tạm biệt") or "Tạm biệt" in c.say("bye")
    assert "096 306 1414" in c.say("mình không muốn sống nữa")  # khủng hoảng: luôn đưa số đường dây nóng


def test_opening_hours_answer(onboarded):
    c = onboarded
    r = c.say("bà nà mấy giờ mở")
    assert "8:00" in r and "Nguồn" in r
    assert "21:00" in c.say("cầu rồng phun lửa lúc nào")


def test_ai_fallback_only_when_rules_fail(app):
    app.ai_calls.clear()
    c = app.new_user("ai1", WORKER, ai=lambda b: "Sóng nghĩ bạn nên mang ô gấp nha!")
    assert "1.000.000đ" in c.say("bà nà bn tiền")             # quy tắc hiểu: không gọi AI
    assert not app.ai_calls
    r = c.say("trên xe khách đêm nhóm mình nên chơi trò gì cho đỡ chán")
    assert "Sóng nghĩ bạn nên mang ô gấp" in r and "AI" in r
    call = app.ai_calls[-1]
    assert call["auth"].startswith("Bearer tok-")              # gửi kèm token đăng nhập
    assert "income" not in call["body"]["context"]             # không gửi thu nhập
    assert "name" not in call["body"]["context"]             # hỏi du lịch thì không gửi tên


def test_ai_error_falls_back(app):
    c = app.new_user("ai2", WORKER, ai=lambda b: None)
    assert "chưa bắt được ý" in c.say("trên xe khách đêm nhóm mình nên chơi trò gì cho đỡ chán")


def test_ai_answers_side_question_during_onboarding(app):
    c = app.new_user("aionb1", ai=lambda b: "x = -1 hoặc x = -2")
    c.say("Lan")
    r = c.say("giải phương trình bậc 2 x^2+3x+2=0")
    assert "x = -1 hoặc x = -2" in r and "Quay lại câu lúc nãy" in r
    assert c.js("P().age") in (None, 0) or not c.js("P().age")      # con số trong câu hỏi không bị ghi thành tuổi
    c.say("20")
    assert c.js("P().age") == 20


def test_who_made_song(onboarded):
    c = onboarded
    r = c.say("Ai là người code ra mày")
    assert "Hoàng Văn Bảo" in r
    r = c.say("Có phải Hoàng Văn Bảo không?")
    assert "Đúng rồi" in r and "căng" not in r                   # "Hoàng" từng bị hiểu nhầm là "hoảng"
    assert "Hoàng Văn Bảo" in c.say("Sóng do ai làm vậy")
    assert "thả lỏng" in c.say("mình đang hoảng quá") or "lo" in c.say("mình đang lo lắng")


def test_onboarding_unclear_answer_goes_to_ai_then_resumes(app):
    app.ai_calls.clear()
    c = app.new_user("detour1", ai=lambda b: "Đà Nẵng tháng 6 nắng nóng, nhớ mang kem chống nắng nha!")
    assert "tuổi" in c.say("Lan")
    r = c.say("ủa mà tháng sáu đi Đà Nẵng có nóng lắm không bạn")
    assert "kem chống nắng" in r and app.ai_calls                         # trả lời thắc mắc trước
    assert any("Sẵn sàng" in x for x in c.chips())
    assert "tuổi" in c.tap("Sẵn sàng")                                     # rồi quay lại đúng câu đang dở
    assert c.js("P().name") == "Lan" and not c.js("P().age")


def test_talk_mode_uses_ai_for_real_requests(app):
    app.ai_calls.clear()
    c = app.new_user("talkai", WORKER, ai=lambda b: "Ngày xưa có một con sóng nhỏ yêu bờ cát…")
    c.say("tâm sự")
    r = c.say("Tôi muốn được bạn kể câu chuyện tình yêu sâu sắc")
    assert "con sóng nhỏ" in r and app.ai_calls


def test_long_requests_go_to_ai_short_feelings_stay_canned(app):
    app.ai_calls.clear()
    c = app.new_user("route1", WORKER, ai=lambda b: "AI trả lời thật")
    r = c.say("hôm nay mình mệt quá, bạn kể cho mình một câu chuyện tình yêu thật sâu sắc được không?")
    assert "AI trả lời thật" in r
    n = len(app.ai_calls)
    c.say("mình mệt quá")                                       # cảm xúc ngắn: câu soạn sẵn, không tốn lượt AI
    assert len(app.ai_calls) == n
