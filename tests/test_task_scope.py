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
