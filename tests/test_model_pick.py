"""Nút chọn phiên bản Bảo 1.1–1.4 và mức nỗ lực trên thanh chat."""
from harness import WORKER


def test_model_pick_sends_choice(app):
    app.ai_calls.clear()
    c = app.new_user("mp1", WORKER, ai=lambda b: "Trả lời thử")
    p = c.p
    pill = p.locator("#modelPick")
    assert "Bảo 1.3 · Vừa" in pill.inner_text()                 # mặc định
    pill.click()
    sheet = p.locator("#modelSheet")
    assert sheet.is_visible()
    assert sheet.locator(".ms-model").count() == 4
    sheet.locator('[data-model="bao-1.4"]').click()
    sheet.locator('[data-effort="high"]').click()
    p.screenshot(path="/tmp/model-pick.png")
    assert "Bảo 1.4 · Cao" in pill.inner_text()
    p.mouse.click(200, 120)                                       # bấm ra ngoài để đóng
    assert sheet.is_hidden()
    r = c.say("trên xe khách đêm nhóm mình nên chơi trò gì cho đỡ chán")
    assert "Trả lời thử" in r
    body = app.ai_calls[-1]["body"]
    assert body["model"] == "bao-1.4" and body["effort"] == "high"
    p.reload(); p.wait_for_selector("#modelPick", state="attached")
    assert "Bảo 1.4 · Cao" in p.locator("#modelPick").inner_text()   # nhớ lựa chọn trên máy này
