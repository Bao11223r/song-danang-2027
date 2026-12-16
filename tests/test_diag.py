"""Chạy thật: lỗi được ghi lại để sửa, và không tin nhắn nào bị bỏ lửng."""
from harness import WORKER


def test_errors_are_recorded_and_no_message_left_unanswered(app):
    c = app.new_user("diag1", WORKER)
    c.js("void setTimeout(() => { throw new Error('thử lỗi') }, 0)"); c.p.wait_for_timeout(300)
    app.errors.clear()                                            # lỗi cố ý tạo ra để thử
    # Lỗi được xếp hàng hoặc đã gửi lên máy chủ (hàng đợi rỗng khi gửi xong)
    assert c.js("(() => { const d = JSON.parse(localStorage.getItem('song.diag.day') || '{}'); return d.n || 0 })()") >= 1
    # Một nhánh xử lý im lặng (lỗi luật): Sóng vẫn phải trả lời
    c.js("void (window.__route0 = route, route = () => {})")
    n = len([b for b in c.bubbles() if not b["u"]])
    c.p.fill("#input", "câu này không ai xử lý"); c.p.press("#input", "Enter"); c.p.wait_for_timeout(1800)
    c.js("void (route = window.__route0)")
    assert len([b for b in c.bubbles() if not b["u"]]) > n
    # Tắt báo lỗi trong Cài đặt thì không ghi nữa
    c.js("P().diagOff = true")
    before = c.js("JSON.parse(localStorage.getItem('song.diag.day')).n")
    c.js("SongDiag.record('auto-error', 'không được ghi')")
    assert c.js("JSON.parse(localStorage.getItem('song.diag.day')).n") == before
