"""Bố cục trang Tổng quan: đúng thứ tự, không cắt thẻ, không lặp số tiền."""
import pytest
from harness import WORKER

BOX = """() => { const o = document.querySelector('#overview'), r = s => { const e = o.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { t: b.top + o.scrollTop, l: b.left, b: b.bottom + o.scrollTop, r: b.right, cut: e.scrollHeight - e.clientHeight } };
  return { trip: r('.trip-card'), hero: r('.ov-hero'), stats: r('.ov-stats'), dates: r('.trip-dates'), fund: r('.ov-row'), wx: r('.wx-card'), friends: r('.friends-card'), season: r('.season-card'), ledger: r('.fund-ledger'), wide: o.scrollWidth - o.clientWidth } }"""


@pytest.fixture(scope="module")
def ov(app):
    c = app.new_user("overview9", WORKER)
    c.js("document.querySelector('.tab[data-tab=overview]').click()")
    return c


def boxes(c, w, h=900):
    c.p.set_viewport_size({"width": w, "height": h}); c.p.wait_for_timeout(500)
    b = c.p.evaluate(BOX)
    assert b["wide"] <= 1, (w, b["wide"])
    assert b["ledger"]["t"] >= b["fund"]["b"] - 1 and b["stats"]["t"] < b["hero"]["b"] < b["stats"]["b"] <= b["fund"]["t"]  # thẻ số liệu đè mép ảnh bìa, dưới là việc tiếp theo và thẻ nhắc
    assert c.p.evaluate("(()=>{const r=(s)=>document.querySelector('#overview '+s).getBoundingClientRect(),t=r('.ov-name strong'),h=r('.ov-hero'),s=r('.ov-stats');return t.left>=h.left&&t.right<=h.right&&r('.ov-name').bottom<=s.top+2})()"), (w, "tên nơi tràn ảnh bìa")
    items = {k: v for k, v in b.items() if isinstance(v, dict) and k not in ("ledger", "stats")}
    for a in items:
        for z in items:
            if a < z:
                p, q = items[a], items[z]
                assert not (p["l"] < q["r"] - 1 and q["l"] < p["r"] - 1 and p["t"] < q["b"] - 1 and q["t"] < p["b"] - 1), (w, a, z, "đè lên nhau")
    return b


def test_order_and_no_overlap(ov):
    for w in (320, 360, 390, 820, 1024, 1366, 1920):
        b = boxes(ov, w)
        assert b["hero"]["t"] < b["fund"]["t"] < b["dates"]["t"] <= b["wx"]["t"] <= b["friends"]["t"] < b["season"]["t"], w


def test_dates_collapse_and_amount_is_shown_once(ov):
    ov.p.set_viewport_size({"width": 390, "height": 844})
    ov.p.fill("#tripDatesForm [name=departDate]", "2027-06-18"); ov.p.fill("#tripDatesForm [name=returnDate]", "2027-06-21")
    ov.p.click("#tripDatesForm button[type=submit]"); ov.p.wait_for_timeout(600)
    for w in (390, 1366):
        boxes(ov, w)
        assert not ov.p.is_visible("#tripDatesForm")
        text = ov.p.inner_text(".trip-dates")
        assert "18/06/2027" in text and "4 ngày" in text and "đ" not in text.replace("đêm", "").replace("đi", "").replace("đến", "")
    for w in (1000, 1100, 1200, 1366):   # thu gọn: thẻ ngày vừa khít, không tràn chữ, không thừa chỗ
        b = boxes(ov, w)
        assert b["dates"]["cut"] <= 2, (w, b["dates"])
    b = boxes(ov, 390)
    assert b["dates"]["b"] - b["dates"]["t"] < 170
    ov.p.click("[data-toggle-trip-dates]"); assert ov.p.is_visible("#tripDatesForm")
    ov.p.click("[data-toggle-trip-dates]"); assert not ov.p.is_visible("#tripDatesForm")


def test_trip_day_card_comes_first(ov):
    ov.js("void (sessionStorage.setItem('song.tripPreview', '1'), refreshPanels('overview'))")
    for w in (390, 820, 1366):
        b = boxes(ov, w)
        assert b["trip"]["b"] <= b["hero"]["t"]
