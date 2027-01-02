"""Màn hình máy tính: trang đăng nhập, cảnh đầu trang, thanh bên, cột cạnh trò chuyện, phím tắt; và đếm ngược chỉ theo chuyến của người dùng."""
import json, pytest
from harness import WORKER
from test_login_scenes import page, until, settled, dong_trang  # noqa: F401

PILL = "(()=>{const e=document.querySelector('#authCountdown');return getComputedStyle(e).display==='none'?'':e.textContent})()"
DAY = "(n)=>new Date(Date.now()+n*864e5).toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'})"

@pytest.mark.parametrize("w", [390, 1440])
def test_dang_nhap_khong_tu_dem_ngay(app, w):
    p = page(app, w, 860); assert p.evaluate(PILL) == "" and "biển" not in p.inner_text(".headline")
    for bad in ('{"id":"sapa","date":"2020-01-01"}', '{"id":"khong-co","date":"2099-01-01"}', "hong"):  # đã qua, nơi lạ, dữ liệu hỏng
        p.evaluate("v=>localStorage.setItem('song.nexttrip',v)", bad); p.reload(); until(p, "typeof LoginScenes!=='undefined'"); assert p.evaluate(PILL) == "", bad
    assert p.errs == []

def test_dem_dung_noi_dung_ngay_cua_nguoi_dung(app):
    p = page(app, 1440, 860); p.evaluate("v=>localStorage.setItem('song.nexttrip',v)", json.dumps({"id": "sapa", "date": p.evaluate(DAY, 43)})); p.reload(); until(p, "typeof LoginScenes!=='undefined'")
    assert p.evaluate(PILL) == "⏳ Còn 43 ngày nữa tới Sa Pa"
    for s in ("may", "den", "la"):  # cảnh nào cũng nhìn thấy, không bị che
        p.evaluate(f"LoginScenes.go('{s}')"); until(p, f"LoginScenes.now==='{s}' && {settled}")
        assert p.evaluate("(()=>{const e=document.querySelector('#authCountdown');return getComputedStyle(e).position+getComputedStyle(e).zIndex+getComputedStyle(e).visibility})()") == "relative2visible", s

def test_chuyen_gan_nhat_duoc_nho_va_xoa_dung_luc(app):
    u = app.new_user("desk1", WORKER); day = u.js("vietnamDay.format(new Date(Date.now()+20*864e5))")
    u.js("SongVN.choose('dalat')"); assert u.js("localStorage.getItem('song.nexttrip')") is None  # chưa chọn ngày
    u.js(f"(()=>{{P().departDate='{day}';remembered=true;refreshHeader()}})()"); assert json.loads(u.js("localStorage.getItem('song.nexttrip')")) == {"id": "dalat", "date": day}
    with u.p.expect_navigation(wait_until="load"): u.js("void setTimeout(logout)")
    until(u.p, "document.querySelector('#auth')?.hidden===false && typeof LoginScenes!=='undefined'"); u.p.wait_for_timeout(1500); assert json.loads(u.p.evaluate("localStorage.getItem('song.nexttrip')"))["id"] == "dalat" and "Đà Lạt" in u.p.text_content("#authCountdown")  # đăng xuất thường: vẫn đếm đúng chuyến
    u.js("void forget()"); assert u.p.evaluate("localStorage.getItem('song.nexttrip')") is None
    u = app.new_user("desk1b", WORKER); u.js(f"(()=>{{SongVN.choose('dalat');P().departDate='{day}';remembered=true;refreshHeader()}})()"); assert u.js("localStorage.getItem('song.nexttrip')")
    u.js("(()=>{remembered=false;refreshHeader()})()"); assert u.js("localStorage.getItem('song.nexttrip')") is None
    assert app.errors == []

@pytest.mark.parametrize("w,h", [(1024, 700), (1280, 720), (1440, 860), (1920, 1080)])
def test_dang_nhap_may_tinh_khong_cat_chu(app, w, h):
    p = page(app, w, h); p.click('.auth-tab[data-mode="create"]')
    for sel in ("#authTitle", "#openProfile", ".auth-credit"):
        p.evaluate("s=>document.querySelector(s).scrollIntoView({block:'nearest'})", sel)
        assert p.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect(),c=document.querySelector('.auth-card').getBoundingClientRect();return r.top>=c.top-1&&r.bottom<=c.bottom+1}", sel), sel
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")

def desk(app, name, w=1440, h=860):
    u = app.new_user(name, WORKER); u.p.set_viewport_size({"width": w, "height": h}); u.js("SongVN.choose('hoian')"); u.p.wait_for_timeout(300); return u

@pytest.mark.parametrize("w", [1024, 1280, 1920])
def test_bo_cuc_may_tinh(app, w):
    u = desk(app, f"desk{w}", w, 760); p = u.p
    for t in ("journey", "overview", "chat", "menu", "explore", "profile", "admin"):
        p.click(f'.tab[data-tab="{t}"]'); p.wait_for_timeout(120); assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), t
        foot, last = p.locator("#deskFoot").bounding_box(), p.locator('.tab[data-tab="admin"]').bounding_box(); assert foot["y"] >= last["y"] + last["height"] and foot["y"] + foot["height"] <= 760, t
    p.click('.tab[data-tab="chat"]'); assert p.is_visible("#deskRail") == (w >= 1240); assert app.errors == []

def test_so_lieu_cot_ben_khop_va_doi_theo_chuyen(app):
    u = desk(app, "desk2"); p = u.p; p.click('.tab[data-tab="chat"]'); p.wait_for_timeout(200)
    fund = u.js("fmt(computePlan(U()).fund)"); assert fund in p.inner_text("#deskRail") and not p.is_visible("#deskFoot .dk-trip") and "Hội An" in p.inner_text("#deskRail")
    u.js("SongVN.choose('sapa')"); p.wait_for_timeout(300); assert "Sa Pa" in p.inner_text("#deskRail") and "Hội An" not in p.inner_text("#deskRail") 
    p.click('.tab[data-tab="menu"]'); p.wait_for_timeout(200); assert u.js("fmt(computePlan(U()).fund)") in p.inner_text("#deskFoot")
    assert "http" not in p.inner_html("#deskRail"); assert app.errors == []

def test_phim_tat(app):
    u = desk(app, "desk3"); p = u.p; p.keyboard.press("Alt+4"); assert u.js("document.querySelector('.tab.active').dataset.tab") == p.locator(".tab:visible").nth(3).get_attribute("data-tab")
    p.click('.tab[data-tab="profile"]'); p.keyboard.press("/"); assert u.js("document.activeElement.id") == "input" and p.input_value("#input") == ""
    p.keyboard.type("a/b"); assert p.input_value("#input") == "a/b"; assert app.errors == []

def test_dien_thoai_khong_doi(app):
    u = app.new_user("desk4", WORKER); u.js("SongVN.choose('hoian')"); u.p.wait_for_timeout(200)
    for s in ("#deskFoot", "#deskRail"): assert not u.p.is_visible(s) and u.p.inner_html(s) == ""
    assert app.errors == []

def test_moi_cau_dem_ngay_theo_noi_va_ngay_da_chon(app):
    u = app.new_user("desk5", WORKER); u.js("SongVN.choose('sapa')"); day = u.js("vietnamDay.format(new Date(Date.now()+9*864e5))")
    assert u.js("countdownText()") == "Chưa chọn ngày đi"
    u.js(f"(()=>{{P().departDate='{day}';refreshHeader()}})()"); assert u.js("countdownText()") == "Còn 9 ngày nữa tới Sa Pa"
    u.js("SongI18n.set('en')"); u.p.wait_for_timeout(400); u.js("refreshHeader()"); u.p.wait_for_timeout(300); assert u.p.text_content("#countdown") == "9 days until Sa Pa"
    assert app.errors == []
