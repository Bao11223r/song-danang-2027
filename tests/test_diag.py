"""Chạy thật: không tin nhắn nào bị bỏ lửng, và báo lỗi chỉ gửi khi người dùng bật, không kèm nội dung chat."""
from harness import WORKER

QUEUE = "(() => Object.keys(localStorage).filter(k => k.startsWith('song.diag.q.')).map(k => localStorage.getItem(k)).join(''))()"


def test_no_message_left_unanswered(app):
    c = app.new_user("diag1", WORKER)
    c.js("void (window.__route0 = route, route = () => {})")
    n = len([b for b in c.bubbles() if not b["u"]])
    c.p.fill("#input", "câu này không ai xử lý"); c.p.press("#input", "Enter"); c.p.wait_for_timeout(1800)
    c.js("void (route = window.__route0)")
    assert len([b for b in c.bubbles() if not b["u"]]) > n


def test_reports_are_opt_in_and_never_contain_chat(app):
    c = app.new_user("diag2", WORKER)
    count = "JSON.parse(localStorage.getItem('song.diag.day') || '{}').n || 0"
    c.js("SongDiag.record('auto-error', 'mặc định tắt')")
    assert c.js(count) == 0 and c.js(QUEUE) == ""
    c.js("""void (P().diagOn = true, window.__sent = [], Cloud.db.add = async (_, d) => { __sent.push(d) })""")
    c.js("SongDiag.record('auto-error', 'Lỗi \"lương 12 triệu\" 5000000 @ app.js:10:2', { q: 'bí mật của tôi' })")
    c.p.wait_for_timeout(300)
    sent = c.js("JSON.stringify(__sent)")
    assert "app.js:10:2" in sent
    for secret in ("bí mật", "12 triệu", "5000000"): assert secret not in sent
    # Tắt: xóa luôn hàng đợi chưa gửi
    c.js("void (Cloud.db.add = async () => { throw 1 })")
    c.js("SongDiag.record('auto-error', 'chưa gửi được')"); c.p.wait_for_timeout(200)
    assert c.js(QUEUE) != ""
    c.js("P().diagOn = false; SongDiag.changed()")
    assert c.js(QUEUE) == ""
