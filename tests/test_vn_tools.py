"""Muốn đi, Theo tháng, So sánh ở "Đi đâu" (vn-tools.js): lưu đúng hồ sơ, số liệu khớp bộ tính, dùng được khi không có mạng."""
from harness import WORKER

def user(app, alias, *onboard, locale="vi-VN", danang=True):
    app.drop_old(); return app.new_user(alias, *onboard, locale=locale, danang=danang)
def until(c, expr, ms=5000):
    for _ in range(ms // 100):
        if c.js(expr): return True
        c.p.wait_for_timeout(100)
    return False
names = lambda c, sel: c.js("s => [...document.querySelectorAll(s)].map(x=>x.textContent)", sel)
def heart(c, id): c.js("id => document.querySelector(`.vx-place [data-wish=${id}]`).click()", id)
def text(p, sel): return p.inner_text(sel).replace("\xa0", " ")

def test_muon_di_luu_ho_so_va_khong_lan_giua_cac_chuyen(app):
    c = user(app, "vt1", WORKER); p = c.p; c.js("SongVN.show()"); p.wait_for_timeout(300)
    assert p.locator(".vx-place .vt-heart").count() == c.js("VN_PLACES.length") and not p.is_visible(".vt-count")
    p.click("[data-tool=wish]"); assert "Chưa lưu nơi nào" in text(p, "#vnTools"); p.keyboard.press("Escape"); assert not p.is_visible("#vnTools")
    h = p.locator(".vx-place[data-at=halong] .vt-heart"); h.scroll_into_view_if_needed(); h.click()  # bấm thật: tim không được mở nơi đó
    assert h.get_attribute("aria-pressed") == "true" and c.js("SongVN.result") is None and c.js("P().wish") == ["halong"]
    heart(c, "sapa"); assert c.js("P().wish") == ["sapa", "halong"] and p.inner_text(".vt-count") == "2"
    c.js("SongVN.choose('hue')"); p.wait_for_timeout(300); assert c.js("SongTools.wishes()") == ["sapa", "halong"] and c.js("U().tripBox.danang.p.wish") is None
    c.js("SongVN.show()"); p.click("[data-tool=wish]"); assert names(c, "#vnTools .vt-name") == ["Sa Pa", "Hạ Long"]
    p.click("#vnTools [data-wish=sapa]"); assert names(c, "#vnTools .vt-name") == ["Hạ Long"] and "undo" in c.js("Object.keys(document.activeElement.dataset)")
    p.keyboard.press("Enter"); assert "sapa" in c.js("SongTools.wishes()")
    # lưu trong hồ sơ mã hóa: khóa rồi mở lại vẫn còn
    p.keyboard.press("Escape"); p.wait_for_timeout(1200); p.reload(); p.wait_for_timeout(1500)
    if c.js("!U()"): p.click('.auth-tab[data-mode="login"]'); p.wait_for_timeout(300); p.fill("#alias", "vt1"); p.fill("#password", "matkhau123"); p.click("#openProfile")
    assert until(c, "Boolean(U())", 45000) and sorted(c.js("SongTools.wishes()")) == ["halong", "sapa"] and app.errors == []

def test_theo_thang(app):
    c = user(app, "vt2", danang=False); p = c.p
    p.click("[data-tool=month]"); p.click('[data-month="9"]'); n = c.js("VN_PLACES.filter(x=>x.months.includes(9)).length")
    assert p.locator("#vnTools .vt-card").count() == n and f"{n} nơi đẹp vào tháng 9" in text(p, "#vnTools h3") and "chưa gồm tiền đi lại" in text(p, ".vt-basis")
    p.select_option("[data-set=from]", "hcm"); assert c.js("document.activeElement.dataset.set") in ("from", None) and "Xếp từ gần TP. Hồ Chí Minh" in text(p, ".vt-basis")
    road = c.js("SongTools.monthList().ok.filter(x=>!x.f.home).map(x=>x.f.t.road)"); assert road == sorted(road) and len(road) > 5
    p.select_option("[data-set=limit]", "4000000"); ok, over = c.js("(m=>[m.ok.map(x=>x.f.c.total),m.over.map(x=>x.f.c.total)])(SongTools.monthList())")
    assert ok and over and max(ok) <= 4e6 < min(over) and len(ok) + len(over) == n and p.locator("#vnTools .vt-card:visible").count() == len(ok)
    p.select_option("[data-set=days]", "10"); p.select_option("[data-set=level]", "high"); assert "Chưa có nơi nào vừa mức này" in text(p, "#vnTools") and c.js("P().from") is None  # không tự đổi hồ sơ
    p.select_option("[data-set=limit]", "0"); first = p.locator(".vt-name").first; name = first.inner_text(); first.click(); p.wait_for_timeout(300)
    seen = text(p, ".vn-reveal"); assert name in seen and "Tháng 9 là mùa đẹp" in seen and "TP. Hồ Chí Minh" in seen
    p.click(".vn-reveal [data-tool=month]"); assert p.get_attribute('[data-month="9"]', "aria-pressed") == "true" and app.errors == []

def test_so_sanh(app):
    c = user(app, "vt3", WORKER); p = c.p; c.js("SongVN.show()"); p.click("[data-tool=cmp]")
    for i in ("sapa", "lyson", "hue"): p.select_option("[data-add]", i)
    assert p.locator("[data-add]").count() == 0 and [x.strip() for x in names(c, ".vt-heads th>span")] == ["Sa Pa", "Lý Sơn", "Huế"]
    want = c.js("['sapa','lyson','hue'].map(i=>VNEngine.cost(VNEngine.byId(i),{days:3,level:P().budget==='save'?'save':P().budget==='comfy'?'high':'mid',from:'hanoi'}).total)")
    got = [float(x.replace(" triệu", "").replace(",", ".")) for x in names(c, ".vt-table tbody:nth-of-type(1) .vt-big")]; assert all(abs(g - w / 1e6) <= .051 for g, w in zip(got, want)), (got, want)
    t = text(p, ".vt-table"); foods = c.js("VNEngine.byId('hue').foods.slice(0,3)")
    for w in ("ước tính", "Mùa đẹp", "Hợp với", "Điểm nổi bật", "Món nên thử", "Chưa tính giờ tàu ra đảo", *foods): assert w in t, w
    for w in ("undefined", "NaN", "null"): assert w not in t
    p.click("[data-drop-cmp=lyson]"); assert c.js("SongTools.compare") == ["sapa", "hue"] and c.js("'add' in document.activeElement.dataset")
    p.click("#vnTools nav [data-view=month]"); p.click('[data-month="4"]')
    off = p.locator('.vt-pick[aria-pressed="false"]'); off.nth(0).click(); off.nth(1).click(); assert len(c.js("SongTools.compare")) == 3 and "tối đa 3 nơi" in text(p, ".vt-say")
    p.click("#vnTools footer button"); assert p.locator(".vt-heads th").count() == 3 and app.errors == []

def test_mat_mang_tieng_anh_va_vung_cham(app):
    c = user(app, "vt4", WORKER); p = c.p
    c.js("SongI18n.set('en')"); assert until(c, "SongI18n.lang()==='en'")
    c.js("Object.assign(VNInfo, {place: () => null, item: () => null, photo: () => null, load: async () => false})")  # như máy chưa từng tải dữ liệu chi tiết
    p.context.set_offline(True); c.js("SongVN.show()"); p.wait_for_timeout(500)
    heart(c, "sapa"); heart(c, "hoian"); small = "[...document.querySelectorAll('#vnTools :is(button,select,summary),.vt-bar button,.vt-row button,.vx-place .vt-heart')].filter(x=>x.offsetWidth&&!x.matches('.vt-name')&&(x.offsetHeight<44||x.offsetWidth<44)).map(x=>x.outerHTML.slice(0,90))"
    for w, h in ((320, 700), (390, 844), (1366, 800)):
        p.set_viewport_size({"width": w, "height": h})
        for v in ("wish", "month", "cmp"):
            c.js(f"SongTools.open('{v}')"); p.wait_for_timeout(150); t = text(p, "#vnTools"); assert c.js(small) == [], (w, v)
            assert c.js("(s=>s.scrollWidth<=s.clientWidth+1)(document.querySelector('.vt-scroll'))") and c.js("(s=>s.scrollWidth<=s.clientWidth+1)(document.querySelector('#vnTools>header'))"), (w, v)
            for vi in ("Muốn đi", "Mùa đẹp", "Chỗ ở", "ước tính", "triệu", "giờ", "tháng"): assert vi not in t, (v, vi)
            assert "estimate" in t and p.locator("#vnTools .vx-noart svg").count() > 1
            p.click("#vnTools [data-close]")
    assert app.errors == []
