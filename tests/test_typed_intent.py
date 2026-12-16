"""Regression: typed quantities cannot become money, and room capacity is a hard constraint."""
import subprocess
from pathlib import Path
from harness import WORKER

def test_typed_intent_units():
    subprocess.run(["node","--test","tests/typed-intent.test.mjs"],cwd=Path(__file__).resolve().parents[1],check=True)

def test_exact_reported_hotel_sequence(app):
    app.ai_calls.clear()
    c=app.new_user("typedhotel", WORKER, ai=lambda b:"Unexpected AI routing")
    before=c.js("JSON.stringify({lodging:P().lodging, expenses:U().expenses||[], contributions:U().contributions})")
    for q in ["Phòng 6 người giá bao nhiêu","Tôi chỉ cần phòng 6 người và không yêu cầu gì thêm","toi chi can phong 6 nguoi","không yêu cầu gì thêm"]:
        r=c.say(q)
        assert "một phòng chứa 6 người" in r and "không tự chia" in r, r
        assert "Ghi chi tiêu" not in r and "6.000đ?" not in r, r
        assert not c.js("proposal")
    assert not app.ai_calls
    assert c.js("JSON.stringify({lodging:P().lodging, expenses:U().expenses||[], contributions:U().contributions})")==before

def test_payment_and_quantity_separation(onboarded):
    c=onboarded
    before=c.js("JSON.stringify(U().expenses||[])")
    c.say("tôi chỉ muốn 6 vé")
    assert not c.js("proposal")
    c.say("đã chi 200k tiền ăn")
    assert c.js("proposal") and c.js("JSON.stringify(U().expenses||[])")==before
    c.say("đồng ý")
    assert c.js("U().expenses.at(-1).amount")==200000
    c.say("góp 200k")
    r=c.say("phòng 6 người giá bao nhiêu")
    assert "Chưa ghi" in r and "một phòng chứa 6 người" in r
    assert c.js("flow")!="confirmPay"
    assert c.js("paid(U())")==0
