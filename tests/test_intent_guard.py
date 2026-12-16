"""Regression cases observed in the 10k synthetic offline questions."""
import re
from harness import WORKER

def test_mixed_topics_no_fund_mutation(onboarded):
    c=onboarded
    before=c.js("JSON.stringify(U().contributions)")
    r=c.say("nhân tiện 559 + 7 bằng bn? đi")
    assert "566" in r and "đã góp" not in r
    r=c.say("cho mình hỏi giờ mở cửa Trượt thác Hòa Phú Thành với")
    assert "7:00" in r and "17:30" in r
    r=c.say("giúp mình Ốc hút & ốc các loại tốn bn tiền ạ")
    assert "60.000đ" in r and "không cần bỏ" not in r
    r=c.say("À MÀ KHÁCH SẠN SALA DANANG BEACH HOTEL Ở ĐÂU")
    assert "Sala" in r and "San San" not in r
    r=c.say("a ma gop 630k roi a")
    assert "630.000đ" in r and "ghi" in r
    assert c.js("JSON.stringify(U().contributions)")==before
    c.say("không")
    assert c.js("JSON.stringify(U().contributions)")==before

def test_outside_domain_goes_to_ai_not_ledger(app):
    app.ai_calls.clear()
    c=app.new_user("intentguardai", WORKER, ai=lambda b:"1 kilogram bằng 1000 gram.")
    r=c.say("NHÂN TIỆN 1 KILOGRAM CÓ BAO NHIÊU GRAM???")
    assert "1000 gram" in r and app.ai_calls
    assert "đã góp" not in r
    assert "kilogram" in app.ai_calls[-1]["body"]["question"].lower()
