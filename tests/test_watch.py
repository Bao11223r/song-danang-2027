"""SongWatch: Sóng tự thấy thông tin lệch giữa hồ sơ và nhóm, hỏi lại; không lặp tin nhắn khi sửa dở."""
from harness import WORKER


def test_couple_group_vs_profile_people_and_no_spam(app):
    app.ai_calls.clear()
    c = app.new_user("watch1", WORKER, ai=lambda b: "AI")
    c.say("6 nam 1 phòng và 6 nữ 1 phòng")                      # hồ sơ: 12 người
    assert c.js("P().lodging.groups") == [6, 6]
    c.p.click('.tab[data-tab="admin"]'); c.p.wait_for_timeout(1200)
    c.js("Team.create('Hai đứa mình', 2, 'couple')"); c.p.wait_for_timeout(1500)
    c.js("Team.load()"); c.p.wait_for_timeout(1500)
    c.p.click('.tab[data-tab="chat"]')
    r = c.say("Sóng biết nhóm tôi bao nhiêu người không?")
    assert "cặp đôi" in r and "12 người" in r, r                    # nói đúng dữ liệu thật, không khẳng định bừa
    c.p.wait_for_timeout(1200)
    last = c.bubbles()[-1]["t"]
    assert "chưa khớp" in last or "nên tính" in last, last           # tự hỏi lại vì 12 ≠ 2
    n = len(c.bubbles())
    r = c.say("Nhóm tôi là cặp đôi mà chỉ 2 người thôi Sóng")
    texts = [b["t"] for b in c.bubbles()[n:]]
    assert sum("giữ nguyên thông tin cũ" in t for t in texts) <= 1, texts   # không spam
    assert "2 người" in r and any("Đồng ý" in x for x in c.chips()), r
    c.tap("✅ Đồng ý")
    assert c.js("P().lodging.groups") == [2]
    c.p.wait_for_timeout(2000)
    assert "chưa khớp" not in c.bubbles()[-1]["t"] and "nên tính" not in c.bubbles()[-1]["t"]


def test_fund_schedule_and_history_stay_in_sync(app):
    c = app.new_user("sync1", WORKER); c.js("P().departDate=vietnamDay.format(new Date(Date.now()+160*864e5));SongActions.commit()")
    led = lambda: c.js("ledgerHtml(U()).body")
    assert "Đã góp đủ" not in led() and "Chưa có khoản góp" in led()       # quỹ 0đ: không kỳ nào "đã góp"
    c.say("góp 500k"); c.tap("✅ Đúng, ghi lại")
    assert "Đã góp một phần" in led() and "+500.000đ" in led()
    c.say("reset quỹ"); c.tap("✅ Đồng ý")
    assert "Đã góp một phần" not in led() and "Chưa có khoản góp" in led()  # đổi quỹ thì lịch đổi theo
    c.p.click('.tab[data-tab="overview"]'); c.p.wait_for_timeout(600)
    assert "0 khoản đã ghi" in c.js("document.querySelector('.fund-ledger summary').textContent")
