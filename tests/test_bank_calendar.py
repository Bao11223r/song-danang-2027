"""Mở app ngân hàng điền sẵn (VietQR deeplink) và nút Google Lịch cho Android."""
from urllib.parse import urlparse, parse_qs


def test_bank_deeplink(onboarded):
    c = onboarded
    c.js("""() => { const box = document.createElement('div'); box.id = 'bk';
      box.innerHTML = BankLink.html({bin:'970436', account:'0123456789', holder:'HOANG VAN BAO'}, 1452000, 'Hung gop quy Da Nang');
      document.body.appendChild(box); }""")
    assert c.js("document.querySelector('#bk .bank-go').classList.contains('off')")
    c.p.select_option("#bk .bank-app", "tcb")
    href = c.js("document.querySelector('#bk .bank-go').href")
    u = urlparse(href); q = parse_qs(u.query)
    assert u.netloc == "dl.vietqr.io" and u.path == "/pay"
    assert q["app"] == ["tcb"] and q["ba"] == ["0123456789@vcb"] and q["am"] == ["1452000"]
    assert q["tn"][0].startswith("Hung gop quy") and q["bn"] == ["HOANG VAN BAO"]
    assert c.js("localStorage.getItem('song.bankApp')") == "tcb"            # nhớ app cho lần sau


def test_google_calendar_link(onboarded):
    c = onboarded; d = c.js("vietnamDay.format(new Date(Date.now()+160*864e5))")
    c.js(f"P().departDate='{d}';SongActions.commit()")                          # chưa chọn ngày đi thì không có kỳ góp nào
    links = c.js("""() => { const u = U(); const ev = calendarPending(u, {time:'20:00', early:true, money:true}).fresh;
      return [ev.length, googleCalendarLinks(ev, {time:'20:00', early:true, money:true}, freqOf(u)).map(l => [l.href, l.count])]; }""")
    total, links = links
    assert sum(n for _, n in links) == total and len(links) <= 2       # kỳ lệch nhịp tách riêng, phần còn lại gộp lặp lại
    href = max(links, key=lambda x: x[1])[0]
    q = parse_qs(urlparse(href).query)
    assert href.startswith("https://calendar.google.com/calendar/render?")
    assert q["action"] == ["TEMPLATE"] and q["recur"][0].startswith("RRULE:FREQ=MONTHLY;COUNT=")
    assert "Góp quỹ" in q["text"][0] and q["dates"][0].count("T200000") == 1
