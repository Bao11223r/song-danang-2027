"""Màn hình đăng nhập: sóng quét để chuyển cảnh, sáu nhân vật mỗi người một việc, không cản việc đăng nhập."""
import pytest

def until(p, js, timeout=9000):  # CSP chặn wait_for_function
    for _ in range(timeout // 50):
        if p.evaluate(js): return
        p.wait_for_timeout(50)
    raise AssertionError("hết giờ chờ: " + js)

OPEN = []
@pytest.fixture(autouse=True)
def dong_trang():  # cảnh động để mở sẽ chiếm CPU của các bài sau
    yield
    while OPEN: OPEN.pop().context.close()

def page(app, w=390, h=844, **k):
    p = app.browser.new_context(viewport={"width": w, "height": h}, locale="vi-VN", **k).new_page(); p.errs = []
    OPEN.append(p); p.on("pageerror", lambda e: p.errs.append(str(e))); p.goto(app.url); until(p, "typeof LoginScenes!=='undefined'"); return p
scene = lambda p: p.evaluate("LoginScenes.now")

def test_tu_chuyen_canh_bang_con_song(app):
    p = page(app); assert scene(p) == "song" and p.locator(".login-dots [data-scene]").count() == 6
    p.wait_for_selector(".login-wave.is-on", timeout=9000); until(p, "LoginScenes.now==='may'", timeout=4000)
    until(p, "!document.querySelector('.login-wave').classList.contains('is-on')"); assert p.is_visible(".login-stage svg") and not p.is_visible("#authMascot")
    p.wait_for_timeout(600); assert "thổi mây" in p.inner_text("#loginAgentSpeech"); assert p.errs == []

@pytest.mark.parametrize("w,h", [(320, 640), (390, 844), (820, 1180), (1366, 800)])
def test_moi_nhan_vat_mot_viec_va_nam_trong_khung(app, w, h):
    p = page(app, w, h); work = {"may": ".ls-mist", "pho": ".ls-wheel", "den": ".ls-glow", "sen": ".ls-oar", "la": ".ls-cone"}
    for s, sel in work.items():
        p.click(f'.login-dots [data-scene="{s}"]'); until(p, f"LoginScenes.now==='{s}' && !document.querySelector('.login-wave').classList.contains('is-on')")
        assert p.evaluate("s=>getComputedStyle(document.querySelector(s)).animationName", sel) != "none", s
        p.wait_for_timeout(1100)
        box = p.evaluate("""()=>{const c=document.querySelector('.postcard').getBoundingClientRect(),a=document.querySelector('.login-stage .vn-art').getBoundingClientRect(),b=document.querySelector('#loginAgentSpeech').getBoundingClientRect(),h=document.querySelector('.postcard .headline').getBoundingClientRect();
          return {fit:a.left>=c.left&&a.right<=c.right+2&&a.bottom<=Math.min(c.bottom,innerHeight)+2,say:b.left>=c.left&&b.right<=c.right&&b.bottom<=a.top+a.height*.3,page:document.documentElement.scrollWidth<=innerWidth}}""")
        assert all(box.values()), (w, s, box)
    assert p.evaluate("document.querySelectorAll('.login-stage svg.vn-art').length") == 1 and p.errs == []  # cảnh cũ được gỡ, không chạy ngầm

def test_dung_duoc_va_khong_can_dang_nhap(app):
    p = page(app); p.click(".login-dots [data-pause]"); p.wait_for_timeout(7000); assert scene(p) == "song"
    p.click(".login-dots [data-pause]"); p.fill("#alias", "lan2027"); p.wait_for_timeout(7000); assert scene(p) == "song"  # đang gõ thì giữ yên
    r = page(app, reduced_motion="reduce"); r.wait_for_timeout(7000); assert scene(r) == "song"
    r.click('.login-dots [data-scene="den"]'); assert scene(r) == "den" and r.evaluate("getComputedStyle(document.querySelector('.ls-swing')).animationName") == "none"
    c = app.new_user("loginsc1", danang=False); assert c.js("document.querySelector('.login-stage').childElementCount") == 0 and app.errors == []
