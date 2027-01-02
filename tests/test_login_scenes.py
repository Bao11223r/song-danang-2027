"""Màn hình đăng nhập: sóng quét để tự chuyển cảnh, sáu nhân vật trên video thật, không cản việc đăng nhập."""
import pathlib, pytest

CLIP = (pathlib.Path(__file__).parent.parent / "app/media/da-nang-beach.webm").read_bytes()  # đứng thay clip Pixabay, bài kiểm tra không ra mạng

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

def page(app, w=390, h=844, video="ok", **k):
    c = app.browser.new_context(viewport={"width": w, "height": h}, locale="vi-VN", service_workers="block", **k); p = c.new_page(); p.errs, p.asked = [], []
    def clip(r):
        p.asked.append(r.request.url)
        r.fulfill(body=CLIP, content_type="video/webm") if video == "ok" or video in r.request.url else r.abort()
    c.route("https://cdn.pixabay.com/**", clip)
    OPEN.append(p); p.on("pageerror", lambda e: p.errs.append(str(e))); p.goto(app.url); until(p, "typeof LoginScenes!=='undefined'"); return p
scene = lambda p: p.evaluate("LoginScenes.now")
settled = "!document.querySelector('.login-wave').classList.contains('is-on')"

def test_tu_chuyen_canh_khong_co_nut(app):
    p = page(app); assert scene(p) == "song" and p.locator(".login-dots, .postcard [data-pause]").count() == 0
    p.wait_for_selector(".login-wave.is-on", timeout=10000); until(p, "LoginScenes.now==='may'", timeout=4000)
    until(p, settled); assert p.is_visible(".login-stage .ls-front") and not p.is_visible("#authMascot")
    p.wait_for_timeout(600); assert "thổi mây" in p.inner_text("#loginAgentSpeech")
    until(p, "LoginScenes.now==='pho'", timeout=12000); assert p.errs == []  # đi tiếp, không cần bấm gì

def test_da_co_chuyen_thi_chi_mot_nhan_vat(app):
    p = page(app); p.evaluate("localStorage.setItem('song.guide','den')"); p.reload(); until(p, "typeof LoginScenes!=='undefined'")
    assert scene(p) == "den" and p.evaluate("LoginScenes.order") == ["den"]; p.wait_for_timeout(8000); assert scene(p) == "den" and p.errs == []

@pytest.mark.parametrize("w,h", [(320, 640), (390, 844), (820, 1180), (1366, 800)])
def test_moi_nhan_vat_mot_viec_va_nam_trong_khung(app, w, h):
    p = page(app, w, h); work = {"may": ".lc-gust", "pho": ".ls-wheel", "den": ".lc-lit", "sen": ".ls-oar", "la": ".lc-hike"}
    for s, sel in work.items():
        p.evaluate(f"LoginScenes.go('{s}')"); until(p, f"LoginScenes.now==='{s}' && {settled}")
        assert p.evaluate("s=>getComputedStyle(document.querySelector(s)).animationName", sel) != "none", s
        until(p, "'video' in document.querySelector('.postcard').dataset"); p.wait_for_timeout(900)
        box = p.evaluate("""()=>{document.querySelector('#loginAgentSpeech').textContent ||= VN_GUIDES[LoginScenes.now].login[0];const q=s=>document.querySelector(s).getBoundingClientRect(),c=q('.postcard'),a=q('.login-stage .lc-blink'),b=q('#loginAgentSpeech'),h=q('.postcard .headline em:last-of-type');
          return {fit:a.left>=c.left&&a.right<=c.right&&a.bottom<=Math.min(c.bottom,innerHeight),say:b.left>=c.left&&b.right<=c.right&&b.bottom<=a.top,face:a.left>h.right||a.top>h.bottom,page:document.documentElement.scrollWidth<=innerWidth}}""")
        assert all(box.values()), (w, s, box)
        assert p.evaluate("document.querySelectorAll('.login-stage .ls-front').length") == 1 and p.locator(".login-stage .ls-back").count() == 0  # video che kín thì thôi vẽ cảnh sau
    assert p.errs == []

def test_video_that_dung_vung_va_chi_tai_khi_can(app):
    p = page(app); p.evaluate("LoginScenes.go('may')"); until(p, "'video' in document.querySelector('.postcard').dataset")
    v = p.evaluate("(()=>{const v=document.querySelector('.login-clip');return [v.muted,v.loop,v.playsInline,v.paused,v.src]})()"); assert v[:4] == [True, True, True, False] and "328363" in v[4]
    assert p.inner_text(".login-credit") == "Biển mây Sa Pa" and "pixabay.com/videos/sa-pa" in p.get_attribute(".login-credit", "href")
    p.wait_for_timeout(1500); names = {u.split("/")[-1].split("_")[0].split("-")[0] for u in p.asked}; assert names == {"328363", "14385"}  # cảnh đang xem và cảnh kế tiếp
    data = p.evaluate("Object.values(LoginCast).filter(c=>c.clip).map(c=>[c.clip.src.split('/').pop().split('-')[0],c.clip.page.split('-').pop()])"); assert len(data) == 5 and all(a == b for a, b in data)

def test_video_hong_thi_con_canh_ve(app):
    p = page(app, video="khong"); p.evaluate("LoginScenes.go('den')"); until(p, f"LoginScenes.now==='den' && {settled}"); p.wait_for_timeout(1500)
    assert p.is_visible(".login-stage .ls-back") and p.is_visible(".login-stage .ls-front") and not p.is_visible(".login-credit") and p.locator(".login-clip").count() == 0 and p.errs == []
    q = page(app, video="_small"); q.evaluate("LoginScenes.go('la')"); until(q, "'video' in document.querySelector('.postcard').dataset"); assert "_small.mp4" in q.evaluate("document.querySelector('.login-clip').src")  # cỡ này hỏng thì thử cỡ khác

def test_khong_can_dang_nhap(app):
    p = page(app); p.fill("#alias", "lan2027"); p.wait_for_timeout(8500); assert scene(p) == "song"  # đang gõ thì giữ yên
    r = page(app, reduced_motion="reduce"); r.wait_for_timeout(8500); assert scene(r) == "song"
    r.evaluate("LoginScenes.go('den')"); assert scene(r) == "den" and r.evaluate("getComputedStyle(document.querySelector('.lc-tiptoe')).animationName") == "none" and r.asked == []
    c = app.new_user("loginsc1", danang=False); assert c.js("document.querySelector('.login-stage').childElementCount") == 0 and app.errors == []
