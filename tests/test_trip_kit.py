"""Chuẩn bị, sổ tay, chỉ đường và gợi ý giờ trống trong tab Kế hoạch."""
import json
import pytest
from harness import WORKER

FX = {"result": "success", "time_last_update_unix": 1798761751, "rates": {"VND": 25000, "USD": 1, "EUR": 0.5, "JPY": 160}}


@pytest.fixture(scope="module")
def kit(app):
    c = app.new_user("kit1", WORKER)
    c.js("void (P().departDate='2027-06-18', P().returnDate='2027-06-23', saveDb(), refreshAll(), switchTab('explore'))")
    c.p.wait_for_timeout(500)
    return c


def wide(c): return c.js("(() => { const e = document.querySelector('#explore'); return e.scrollWidth - e.clientWidth })()")


def test_directions_and_dragon_note(kit):
    links = kit.js("[...document.querySelectorAll('.day-route a')].map(a => a.href)")
    assert links and all(l.startswith("https://www.google.com/maps/dir/?api=1") and "destination=" in l for l in links)
    assert all(l.count("%7C") <= 2 for l in links)
    assert "21:00" in kit.p.inner_text(".slot-note")


def test_free_time_suggestion_adds_a_place(kit):
    b = kit.p.locator("[data-kit-add]").first
    pid = b.get_attribute("data-kit-add")
    assert not kit.js(f"U().plan['{pid}']")
    b.click(); kit.p.wait_for_timeout(300)
    assert kit.js(f"U().plan['{pid}']") == 1
    assert kit.js(f"buildItinerary(U()).days.flat().some(x => x.img === '{pid}')")


def test_packing_list_is_saved_and_safe(kit):
    kit.p.click("[data-kit-view=prep]")
    assert "máy bay" in kit.p.inner_text("#kitBody") and wide(kit) <= 1
    kit.p.check("[data-kit-check='docs.id']")
    kit.p.fill(".kit-add input", "<img src=x onerror=alert(1)>"); kit.p.press(".kit-add input", "Enter")
    assert kit.p.locator("#kitBody img").count() == 0 and "<img" in kit.p.inner_text("#kitBody")
    done = kit.js("SongKit.progress().done"); assert done == 1
    kit.p.click("[data-kit-view=days]"); kit.p.click("[data-kit-view=prep]")
    assert kit.p.is_checked("[data-kit-check='docs.id']")
    kit.p.click("[data-kit-del]"); assert kit.p.locator("[data-kit-del]").count() == 0
    assert kit.js("JSON.parse(JSON.stringify(P().kit))") == {"done": {"docs.id": 1}, "own": []}


def test_list_follows_the_plan(kit):
    has = lambda k: kit.js(f"SongKit.prepGroups().some(g => g.list.some(x => x.k === '{k}'))")
    kit.js("void (U().plan.bana = 1)"); assert has("todo.bana")
    kit.js("void (delete U().plan.bana)"); assert not has("todo.bana")


def test_english_handbook_works_offline(kit):
    kit.p.route("https://open.er-api.com/**", lambda r: r.fulfill(json=FX))
    kit.js("SongI18n.set('en')"); kit.p.wait_for_timeout(800)
    kit.p.click("[data-kit-view=book]"); kit.p.wait_for_selector("#fxVnd")
    for w in (360, 390, 1366):
        kit.p.set_viewport_size({"width": w, "height": 844}); kit.p.wait_for_timeout(150); assert wide(kit) <= 1, w
    kit.p.fill("#fxForeign", "20"); assert kit.p.input_value("#fxVnd") == "500,000"
    kit.p.fill("#fxVnd", "1,000,000"); assert kit.p.input_value("#fxForeign") == "40"
    kit.p.select_option("#fxCur", "EUR"); assert kit.p.input_value("#fxVnd") == "500,000"
    assert "Tôi bị dị ứng đậu phộng" in kit.p.text_content("#kitBody")
    kit.p.unroute("https://open.er-api.com/**"); kit.p.route("https://open.er-api.com/**", lambda r: r.abort())
    kit.p.click("[data-kit-view=days]"); kit.p.click("[data-kit-view=book]")
    assert kit.p.input_value("#fxVnd") == "500,000"
    kit.js("SongI18n.set('vi')"); kit.p.wait_for_timeout(300)
    assert "Khẩn cấp" in kit.p.inner_text("#kitBody") and kit.p.locator("#kitMoney").count() == 0


def test_overview_reminder_only_when_near(kit):
    assert kit.p.locator("#overview .kit-card").count() == 0
    kit.js("""void (() => { const d = n => new Date(Date.now() + n * 864e5 + 7 * 36e5).toISOString().slice(0, 10);
      P().departDate = d(20); P().returnDate = d(23); saveDb(); refreshAll(); switchTab('overview'); })()""")
    kit.p.wait_for_timeout(400)
    kit.p.click("#overview .ov-next [data-kit-open=prep] >> nth=0"); kit.p.wait_for_timeout(300)
    assert kit.p.is_visible(".kit-progress")
