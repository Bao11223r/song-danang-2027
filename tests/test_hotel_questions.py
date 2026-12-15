"""Câu hỏi khách sạn tự do: dùng dữ liệu có sẵn trong app, không đẩy sang AI trả lời "không biết"."""


def test_hotel_questions_use_app_data(onboarded, app):
    c = onboarded
    app.ai_calls.clear()
    r = c.say("Tôi muốn phòng ở 6 người nam và 6 nữ 1 phòng")
    lodging = c.js("P().lodging")
    assert lodging["groups"] == [6, 6] and lodging["limit"] == 6 and lodging["sharing"] == "separate", lodging
    assert "6" in r

    r = c.say("Bạn có biết khách sạn nào không hãy cho tôi vài cái tên")
    assert "voọc" not in r and "Thông tin phòng" in r, r

    r = c.say("Bạn có thông tin liên hệ nào của khách sạn không?")
    assert "📍" in r and "Bản đồ" in r, r

    r = c.say("Ở mục khám phá rất nhiều khách sạn bạn nêu ra hãy giới thiệu cho tôi vài tên khách sạn 3 sao được không ?")
    assert "gần biển, trung tâm hay khu nào" not in r and "Thông tin phòng" in r, r
    assert "My Khe Hotel" in r or "3 sao" in r

    r = c.say("Khách sạn nào phù hợp với nhóm tôi ?")
    assert "cặp đôi" not in r and "12 người" in r, r
    assert not app.ai_calls                                     # không câu nào phải nhờ AI


def test_room_limit_answer_in_wizard(app):
    from harness import WORKER
    c = app.new_user("hq2", WORKER)
    c.say("đổi cách chia phòng")
    for _ in range(8):
        last = c.bubbles()[-1]["t"]
        if "tối đa mấy người" in last: break
        if "nam và bao nhiêu nữ" in last: c.say("6 nam và 6 nữ"); continue
        if "chung hay chia" in last: c.say("Chia nam và nữ"); continue
        if "cả nam và nữ" in last: c.say("Có cả nam và nữ"); continue
        if "mấy sao" in last: c.say("3 sao"); continue
        if "tiện ích nào" in last: c.say("Không cần tiện ích cụ thể"); continue
        if "Bạn muốn lấy phòng nào" in last or "chọn một phòng" in last: break
        if "gần biển" in last: c.say("gần biển"); continue
        break
    assert "tối đa mấy người" in c.bubbles()[-1]["t"], c.bubbles()[-3:]
    r = c.say("6 nam 1 phòng và 6 nữ 1 phòng")
    assert "giữ nguyên thông tin cũ" not in r, r
