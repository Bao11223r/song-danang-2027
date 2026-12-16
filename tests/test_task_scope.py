from pathlib import Path
import subprocess
from harness import WORKER

def test_task_scope_units():
    subprocess.run(["node","--test","tests/task-scope.test.mjs"],cwd=Path(__file__).resolve().parents[1],check=True)

def test_third_party_room_consultation(app):
    app.ai_calls.clear()
    c=app.new_user("thirdpartyhotel", WORKER, ai=lambda b:"Hãy tạo nhóm mới 6 người")
    before=c.js("JSON.stringify({lodging:P().lodging, contributions:U().contributions, expenses:U().expenses||[]})")
    for q in ["phòng 6 người giá bao nhiêu","Tôi tìm hộ người thân","Người thân tôi đang muốn tìm phòng nên tôi tìm giúp","không yêu cầu gì thêm"]:
        r=c.say(q)
        assert "một phòng chứa 6 người" in r, r
        assert "tạo nhóm mới" not in r and "Ghi chi tiêu" not in r, r
    assert not app.ai_calls
    assert c.js("JSON.stringify({lodging:P().lodging, contributions:U().contributions, expenses:U().expenses||[]})")==before
    assert not c.js("proposal")
    r=c.say("nhóm tôi bao nhiêu người")
    assert "nhóm" in r.lower()

def test_consultation_corrections_and_budget_are_read_only(app):
    c=app.new_user("thirdpartybudget", WORKER)
    before=c.js("JSON.stringify({lodging:P().lodging, contributions:U().contributions, expenses:U().expenses||[]})")
    r=c.say("phòng 6 người giá bao nhiêu")
    assert "một phòng chứa 6 người" in r
    r=c.say("8 người")
    assert "một phòng chứa 8 người" in r
    r=c.say("dưới 800k")
    assert "mỗi phòng mỗi đêm" in r, r
    r=c.say("mỗi phòng mỗi đêm")
    assert "một phòng chứa 8 người" in r and "800.000" in r, r
    assert c.js("SongRouter.lastBy") == "consultation"
    assert c.js("JSON.stringify({lodging:P().lodging, contributions:U().contributions, expenses:U().expenses||[]})")==before

def test_external_hotel_group_units():
    subprocess.run(["node","--test","tests/external-hotel.test.mjs"],cwd=Path(__file__).resolve().parents[1],check=True)

def test_external_hotel_group_chat(app):
    c=app.new_user("externalgroup", WORKER)
    before=c.js("JSON.stringify({lodging:P().lodging, contributions:U().contributions, expenses:U().expenses||[]})")
    r=c.say("tìm khách sạn cho người thân 6 người")
    assert "nam và nữ" in r, r
    r=c.tap("Tách nam nữ")
    assert "bao nhiêu nam" in r, r
    r=c.say("4 nam 3 nữ")
    assert "chưa bằng 6 người" in r, r
    r=c.say("3 nam 3 nữ")
    assert "bao nhiêu cho chỗ ở" in r, r
    r=c.say("2 triệu cả đoàn mỗi đêm")
    assert "gần biển" in r, r
    r=c.say("gần biển")
    assert "Tư vấn riêng cho 6 người" in r and "Nam: 3 khách" in r and "Nữ: 3 khách" in r, r
    assert not any("Chọn phương án" in chip for chip in c.chips())
    assert c.js("[...document.querySelectorAll('.hotel-advice-results a')].every(a=>!a.href.includes('checkin=')&&!a.href.includes('checkout='))")
    r=c.say("chọn phương án 1")
    assert "không đưa vào kế hoạch" in r, r
    assert c.js("JSON.stringify({lodging:P().lodging, contributions:U().contributions, expenses:U().expenses||[]})")==before
