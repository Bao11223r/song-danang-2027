"""Bản cài về máy: màn hình mở app, cảnh đầu trang theo giờ và nhân vật, việc hay làm, tên app mới. Trình duyệt thường không bị đổi."""
import json, os
from harness import ROOT, WORKER
APP = "Object.defineProperty(navigator,'standalone',{get:()=>true});"

def test_ban_cai_ve_may(app):
    c = app.new_user("nat1", WORKER, init=APP); p = c.p
    assert c.js("document.documentElement.classList.contains('is-app')") and p.locator("#launch").count() == 0  # đã tự đóng
    for place, land in (("sapa", "may"), ("hanoi", "pho"), ("hoian", "den"), ("cantho", "sen"), ("phongnha", "la"), ("phuquoc", "song")):
        c.js(f"SongVN.choose('{place}')"); p.wait_for_timeout(150); assert c.js("document.querySelector('.app').dataset.g") == land and p.locator("#appScene .sc-l").count() > 3
    p.click('.tab[data-tab="overview"]'); p.wait_for_timeout(450); assert p.locator("#appQuick button:visible").count() == 4
    for w in (320, 390, 820):
        p.set_viewport_size({"width": w, "height": 780}); p.wait_for_timeout(450)
        for t in ("overview", "chat", "menu", "explore", "profile"):
            p.click(f'.tab[data-tab="{t}"]'); p.wait_for_timeout(60)
            assert c.js(f"document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#{t}').scrollWidth<=document.querySelector('#{t}').clientWidth+1"), (w, t)
            assert c.js("(r=>r.bottom<=innerHeight&&r.top>0)(document.querySelector('.app>.tabs').getBoundingClientRect())"), (w, t)
    p.set_viewport_size({"width": 390, "height": 844}); p.click('.tab[data-tab="overview"]'); p.click('[data-quick="plan"]'); assert c.js("document.querySelector('.tab.active').dataset.tab") == "explore"
    p.click('.tab[data-tab="overview"]'); p.click('[data-quick="price"]'); assert "bao nhiêu" in p.input_value("#input")
    for dark in (0, 1):
        c.js(f"document.documentElement.dataset.theme={'\'dark\'' if dark else '\'light\''}"); assert c.js("getComputedStyle(document.querySelector('.app>.tabs')).backgroundColor") != "rgba(0, 0, 0, 0)"
    assert app.errors == []

def test_man_hinh_mo_app_va_trinh_duyet_thuong(app):
    c = app.new_user("nat2", WORKER); p = c.p
    assert not c.js("document.documentElement.classList.contains('is-app')") and p.locator("#launch,#appScene,#appQuick").count() == 0
    assert "Việt Nam" in p.title() and p.text_content(".nav-brand span") == "Việt Nam"
    q = p.context.new_page(); q.add_init_script(APP + "Object.defineProperty(window,'__songFast',{get:()=>false,set(){}})"); p.evaluate("localStorage.removeItem('song.guide')"); q.goto(app.url, wait_until="commit")
    q.wait_for_selector("#launch .la-cast img", timeout=5000); assert q.text_content("#launch b") == "Việt Nam" and q.locator(".la-cast img").count() == 6
    q.wait_for_selector("#launch", state="detached", timeout=9000); q.evaluate("localStorage.setItem('song.guide','may')"); q.reload(wait_until="commit")
    q.wait_for_selector("#launch .la-cast img", timeout=5000); assert q.locator(".la-cast img").count() == 1 and "may.svg" in q.get_attribute(".la-cast img", "src")  # đã có chuyến: chỉ bạn đường của chuyến đó
    q.close(); assert app.errors == []

def test_ten_app_va_bieu_tuong():
    m = json.load(open(os.path.join(ROOT, "manifest.webmanifest"), encoding="utf8")); assert m["short_name"] == "Việt Nam" and "Sóng" not in json.dumps(m, ensure_ascii=False)
    for x in m["icons"] + m["screenshots"]: assert os.path.getsize(os.path.join(ROOT, x["src"])) > 1000
    for f in ("app/remind-core.js", "scripts/send-reminders.mjs", "sw.js"):
        s = open(os.path.join(ROOT, f), encoding="utf8").read(); assert "Việt Nam · " in s and "Mở Sóng" not in s and "Sóng nhắc" not in s

def test_hinh_app_moi_o_moi_noi(app):
    """Không chỗ nào còn dùng tên tệp hình cũ (máy đã lưu hình Sóng cũ dưới tên đó), và hình nào trang xin cũng có thật."""
    import re, glob
    for f in glob.glob(os.path.join(ROOT, "app/*.js")) + [os.path.join(ROOT, x) for x in ("app/index.html", "index.html", "sw.js", "manifest.webmanifest")]:
        s = open(f, encoding="utf8").read(); assert not re.search(r"icons/(icon-\d|icon-maskable|apple-touch-icon|favicon)", s), f
        for x in re.findall(r"icons/([\w.-]+\.(?:png|webp))", s): assert os.path.exists(os.path.join(ROOT, "icons", x)), (f, x)
    p = app.browser.new_page(); p.goto(app.url); p.wait_for_selector(".install-btn img", state="attached"); p.locator(".install-btn").scroll_into_view_if_needed(); p.wait_for_timeout(400)
    assert p.evaluate("(i=>i.naturalWidth)(document.querySelector('.install-btn img'))") == 64
    p.click(".install-btn"); p.wait_for_timeout(400); assert p.evaluate("(i=>[i.naturalWidth,i.src.endsWith('vietnam-192.png')])(document.querySelector('#installSheet img'))") == [192, True]; p.close()
