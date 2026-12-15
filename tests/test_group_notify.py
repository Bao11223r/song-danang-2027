"""Tin nhắn nhóm: người gửi báo máy chủ gửi thông báo đẩy; người nhận đang không xem tab Nhóm thì thấy thông báo trên máy."""
# Giả lập điện thoại đã cho phép thông báo, ghi lại thông báo hiện ra
NOTIFY = """
Object.defineProperty(Notification, 'permission', { get: () => 'granted' });
window.__notes = [];
ServiceWorkerRegistration.prototype.showNotification = function (t, o) { window.__notes.push([t, o && o.body, o && o.tag]); return Promise.resolve(); };
"""

def test_group_message_notifies_members(app):
    from harness import WORKER
    app.ai_calls.clear()
    L = app.new_user("gleader1", WORKER, ai=lambda b: "ok")
    L.p.click('.tab[data-tab="admin"]'); L.p.wait_for_timeout(1500)
    L.p.fill("#groupName", "Đà Nẵng hè"); L.p.fill("#groupSize", "4"); L.p.click("#createForm button")
    L.p.wait_for_selector(".code-box b", timeout=15000)
    code = L.p.inner_text(".code-box b").strip()
    M = app.new_user("gmember1", WORKER, ai=lambda b: "ok", init=NOTIFY)
    M.say("vào nhóm " + code); M.p.wait_for_timeout(3000)
    M.js("Team.load()"); M.p.wait_for_timeout(2000)
    M.p.click('.tab[data-tab="chat"]')                     # đang ở tab Trò chuyện, không xem Nhóm
    L.js("Team.load()"); L.p.wait_for_timeout(1500)
    L.p.fill("#tinput", "Mai đi Bà Nà không cả nhà?"); L.p.press("#tinput", "Enter"); L.p.wait_for_timeout(2500)
    calls = [c for c in app.ai_calls if c["body"].get("action") == "notify-group"]
    assert calls and calls[-1]["body"]["group"] == code and calls[-1]["body"]["id"], "người gửi chưa báo máy chủ"
    M.js("Team.load()"); M.p.wait_for_timeout(2500)
    notes = M.js("window.__notes")
    assert any("Mai đi Bà Nà không cả nhà?" in (n[1] or "") and n[2] == "group-" + code for n in notes), notes
    # Tắt thông báo tin nhắn nhóm thì không hiện nữa
    M.js("P().groupNotify = false")
    L.p.fill("#tinput", "Ok chốt nhé"); L.p.press("#tinput", "Enter"); L.p.wait_for_timeout(2000)
    M.js("Team.load()"); M.p.wait_for_timeout(2500)
    assert not any("Ok chốt" in (n[1] or "") for n in M.js("window.__notes"))
