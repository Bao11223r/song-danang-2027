"""Sóng biết app có gì (tra cứu, lọc, giới thiệu tính năng) và sửa được quỹ, ngày đi, kế hoạch qua chat, có xác nhận."""
from harness import WORKER


def test_knows_app_data(app):
    app.ai_calls.clear()
    c = app.new_user("kn1", WORKER, ai=lambda b: "AI")
    assert "Món ăn" in c.say("có những món đặc sản nào")
    assert "miễn phí" in c.say("chỗ check-in miễn phí nào đẹp")
    assert "Bảo tàng" in c.say("trời mưa thì đi đâu")
    assert "Cẩm nang Đà Nẵng" in c.say("Sóng làm được những gì?")
    assert "My Khe Hotel" in c.say("My Khe Hotel giá bao nhiêu") 
    assert not app.ai_calls
    c.say("nên mặc gì khi đi Bà Nà")                          # câu cần lời khuyên: AI trả lời, có dữ liệu Bà Nà kèm theo
    facts = app.ai_calls[-1]["body"]["context"].get("trong_app", [])
    assert any("Bà Nà" in f for f in facts), facts


def test_edit_fund_dates_plan_by_chat(app):
    c = app.new_user("kn2", WORKER)
    c.say("góp 3 triệu"); c.tap("✅ Đúng, ghi lại")
    r = c.say("Mình có việc gấp nên rút 2 triệu ra khỏi quỹ để sửa xe")
    assert "rút 2.000.000đ" in r and c.js("paid(U())") == 3000000         # chưa đổi khi chưa xác nhận
    c.tap("✅ Đồng ý")
    assert c.js("paid(U())") == 1000000
    c.say("reset quỹ"); c.tap("✅ Đồng ý")
    assert c.js("paid(U())") == 0
    c.say("khôi phục quỹ"); c.tap("✅ Đồng ý")
    assert c.js("paid(U())") == 1000000
    c.say("thực ra tổng đã góp của mình chỉ còn 500k"); c.tap("✅ Đồng ý")
    assert c.js("paid(U())") == 500000
    c.say("đổi ngày đi sang 20/6/2027"); c.tap("✅ Đồng ý")
    assert c.js("P().departDate") == "2027-06-20"
    c.say("ăn mì Quảng 4 lần"); c.tap("✅ Đồng ý")
    assert c.js("U().plan.miquang") == 4
    c.say("bỏ mì Quảng khỏi kế hoạch"); c.tap("✅ Đồng ý")
    assert not c.js("U().plan.miquang")
