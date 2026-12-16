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

def test_intent_guard_preserves_existing_actions(onboarded):
    c=onboarded
    r=c.say("nếu bỏ Bà Nà thì quỹ còn bao nhiêu")
    assert "Bà Nà" in r and ("quỹ" in r.lower() or "tiết kiệm" in r.lower())
    r=c.say("ê Sóng kem bơ với chè sầu cái nào rẻ hơn???")
    assert "Kem bơ" in r and "Chè sầu" in r
    before=c.js("JSON.stringify(U().contributions)")
    r=c.say("góp 200k rồi, mà bà nà mấy giờ mở")
    assert "200.000đ" in r and "trả lời ngay sau" in r
    c.say("không")
    assert c.js("JSON.stringify(U().contributions)")==before

def test_intent_guard_node():
    import subprocess
    from pathlib import Path
    subprocess.run(["node","--test","tests/intent-guard.test.mjs"],cwd=Path(__file__).resolve().parents[1],check=True)
