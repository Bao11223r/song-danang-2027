"""Khám phá mọi nơi ngoài Đà Nẵng và lưới "Đi đâu": đủ ảnh, giá phân biệt rõ, lọc, sắp xếp, nguồn ảnh, dự phòng khi lỗi.
Dữ liệu và ảnh ở đây là giả, chỉ theo đúng khuôn của VNInfo."""
import base64, json, re
from harness import WORKER

ROWS = """
@sapa|Thị xã vùng cao, ruộng bậc thang và biển mây. Cách Đà Nẵng rất xa.|Đi bộ trong trung tâm, xuống bản bằng xe máy.|Thổ cẩm, trà; thảo dược|Trời lạnh, mang áo ấm.
s|nui|70 https://example.com/gia-ve|Sáng sớm|Đỉnh núi cao, có cáp treo.
s|lang|40-60|Buổi sáng|Bản nhỏ trong thung lũng.
s|nui|free|Chiều|Con đèo dài nhìn xuống thung lũng.
s|thac|?|Mùa mưa|Thác nước cạnh đường <b>lớn</b>.
f|200-300|Nồi lẩu nóng ăn tối.
f|?|Cá nuôi nước lạnh.
"""
PHOTOS = {"sapa": ["a/ab/Sa_Pa.jpg", "Nguyễn A", "CC BY-SA 4.0"], "hanoi": ["a/ab/Ha_Noi.jpg", "B", "CC0"], "sapa-s0": ["a/ab/Fan.jpg", "Trần B", "CC BY 2.0"], "sapa-s1": ["b/bc/Hong.jpg", "C", "CC BY 2.0"], "sapa-f0": ["c/cd/Lau.jpg", "D", "CC0"]}
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")

def mock(ctx, rows=ROWS, photos=PHOTOS, broken="Hong"):
    """Thay hai tệp dữ liệu và ảnh Commons; ảnh có chữ `broken` trong tên thì lỗi."""
    asked = []
    ctx.route("**/vn-info.js*", lambda r: r.fulfill(content_type="text/javascript", body="const VN_INFO_ROWS=" + json.dumps(rows)) if rows else r.abort())
    ctx.route("**/vn-photos.js*", lambda r: r.fulfill(content_type="text/javascript", body="const VN_PHOTOS=" + json.dumps(photos)))
    def img(r):
        asked.append(r.request.url)
        r.fulfill(status=404, body="") if broken in r.request.url else r.fulfill(content_type="image/png", body=PNG)
    ctx.route("https://upload.wikimedia.org/**", img); return asked

def until(c, expr, ms=5000):
    for _ in range(ms // 100):
        if c.js(expr): return True
        c.p.wait_for_timeout(100)
    return False

def user(app, alias, *onboard, locale="vi-VN", danang=True, **k):
    """Người dùng mới, hai tệp dữ liệu được thay ngay từ đầu vì "Đi đâu" tải chúng ở màn hình đầu tiên."""
    make, asked = app.browser.new_context, []
    def patched(**o): ctx = make(**o); asked.append(mock(ctx, **k)); return ctx
    app.browser.new_context = patched
    try: c = app.new_user(alias, *onboard, locale=locale, danang=danang)
    finally: del app.browser.new_context
    return c, asked[0]

def start(app, alias, place="sapa", **k):
    c, asked = user(app, alias, WORKER, **k)
    c.js(f"SongVN.choose('{place}')"); c.p.click('.tab[data-tab="menu"]'); c.p.wait_for_timeout(500)
    return c, c.p, asked

price = lambda p, id: p.inner_text(f"#discovery-vn-{id} .vx-price").replace("\xa0", " ")

def test_kham_pha_du_anh_gia_mo_ta(app):
    c, p, asked = start(app, "vx1"); assert until(c, "VNInfo.ready")
    p.wait_for_timeout(400); assert p.locator("#menuBody .menu-card").count() == c.js("CATALOG.length")
    head = p.inner_text("#vxHead"); assert "Khám phá Sa Pa" in head and "Cách Đà Nẵng rất xa" in head  # mô tả không bị đổi tên nơi khác
    for w in ("Mùa đẹp", "Chi một ngày", "Đi lại tại chỗ", "Quà mang về", "Lưu ý", "ước tính"): assert w in head, w
    assert price(p, "sapa-s0") == "70.000đ đã tra nguồn ↗" and p.get_attribute("#discovery-vn-sapa-s0 .vx-price a", "href") == "https://example.com/gia-ve"
    assert price(p, "sapa-s1") == "khoảng 40.000–60.000đ (ước tính)" and price(p, "sapa-s2") == "Miễn phí" and price(p, "sapa-s3") == "Có vé, chưa rõ giá"
    assert price(p, "sapa-f1") == "Chưa rõ giá" and p.locator(".vx-desc b").count() == 0
    assert p.locator(".vx-gifts a").count() == 3 and p.get_attribute("#discovery-vn-sapa-s0 .vx-desc", "lang") == "vi"
    # nguồn ảnh bấm được; ảnh lỗi rơi về hình nhân vật
    cover = p.locator("#vxHead [data-credit]"); assert cover.inner_text() == "Nguyễn A · CC BY-SA 4.0" and cover.get_attribute("href").endswith("/wiki/File:Sa_Pa.jpg")
    p.locator("#discovery-vn-sapa-s1").scroll_into_view_if_needed()
    assert until(c, "document.querySelector('#discovery-vn-sapa-s1 .vn-nophoto svg')") and len([u for u in asked if "Hong" in u]) >= 2
    p.locator("#discovery-vn-sapa-s0").scroll_into_view_if_needed(); assert until(c, "document.querySelector('#discovery-vn-sapa-s0 .photo-source')")
    assert p.inner_text("#discovery-vn-sapa-s0 .photo-source") == "Trần B · CC BY 2.0"
    # vùng chạm
    small = c.js("[...document.querySelectorAll('#menuBody :is(.vx-filters,.vx-tools,.vx-actions,.vx-gifts) :is(a,button,select), .vx-video>summary, .photo-source')].filter(x=>x.offsetHeight<44).map(x=>x.textContent.trim())"); assert small == []
    assert app.errors == []

def test_loc_sap_xep_tim_va_them_lich(app):
    c, p, _ = start(app, "vx2"); assert until(c, "VNInfo.ready"); p.wait_for_timeout(200)
    ids = lambda: c.js("[...document.querySelectorAll('#menuBody .menu-card')].map(x=>x.id.slice(17))")
    chips = p.locator(".vx-filters button").all_inner_texts(); assert any("Núi" in x for x in chips) and not any("Biển" in x for x in chips)
    p.click('[data-filter="k-nui"]'); assert ids() == ["s0", "s2"] and c.js("document.activeElement.dataset.filter") == "k-nui"
    p.click("[data-vx-free]"); assert ids() == ["s2"] and "1 mục phù hợp" in p.inner_text("#menuBody")
    p.click("[data-vx-clear]"); p.click('[data-filter="place"]'); p.select_option("[data-vx-sort]", "up"); assert ids()[:4] == ["s2", "s1", "s0", "s3"]
    p.select_option("[data-vx-sort]", "down"); assert ids()[:3] == ["s0", "s1", "s2"]
    p.fill("#discoveryQuery", "cáp treo"); p.wait_for_timeout(300); assert ids() == ["s0"]  # tìm cả trong mô tả
    p.click("[data-vx-clear]"); p.wait_for_timeout(200)
    b = p.locator('[data-vx-plan="vn-sapa-s1"]'); assert b.get_attribute("aria-pressed") == "true"; b.click()
    assert c.js("U().plan['vn-sapa-s1']") == 0 and b.get_attribute("aria-pressed") == "false" and c.js("document.activeElement.dataset.vxPlan") == "vn-sapa-s1"
    name = c.js("CATALOG[1].name"); assert name not in json.dumps(c.js("computePlan(U()).days.flatMap(d=>d.visits.map(v=>v.item?.name))"), ensure_ascii=False)
    b.click(); assert c.js("U().plan['vn-sapa-s1']") == 1
    # hỏi nhân vật: có mô tả và giá
    p.click('[data-ask-place="vn-sapa-s0"]'); p.click('[data-guide-prompt="Giá bao nhiêu?"]'); assert "70.000đ" in p.inner_text("#discoveryAnswer"); p.click("[data-guide-close]")
    p.click('.vx-filters [data-filter="stay"]'); assert p.is_visible(".vn-stay") and p.is_visible('.vx-filters [data-filter="k-nui"]')
    # về Đà Nẵng: trang cũ nguyên vẹn
    c.js("SongVN.choose('danang')"); p.click('.tab[data-tab="menu"]'); p.wait_for_timeout(300)
    assert p.is_visible("#menu .discovery-hero") and not p.is_visible("#vxHead") and p.locator(".vx-card").count() == 0 and p.locator("#menuBody .menu-card").count() == c.js("CATALOG.length") and app.errors == []

def test_mat_du_lieu_van_dung_duoc(app):
    c, p, _ = start(app, "vx3", rows=None); p.wait_for_timeout(600)
    assert p.locator("#menuBody .menu-card").count() == c.js("CATALOG.length") and "Chưa tải được mô tả" in p.inner_text("#menuBody") and price(p, "sapa-s0") == "Chưa có giá"
    c.p.context.unroute("**/vn-info.js*"); mock(c.p.context); p.click("[data-vx-retry]"); assert until(c, "VNInfo.ready"); p.wait_for_timeout(200); assert price(p, "sapa-s2") == "Miễn phí" and app.errors == []

def test_luoi_di_dau(app):
    c, _ = user(app, "vx4", danang=False); p = c.p; n = c.js("VN_PLACES.length")
    assert until(c, "VNInfo.ready"); assert "ruộng bậc thang" in p.inner_text(".vx-place[data-at=sapa]") and until(c, "document.querySelectorAll('.vx-place img').length")
    assert c.js("document.querySelectorAll('.vx-place img').length") < 20  # chỉ tải ảnh sắp thấy
    assert p.locator(".vx-place").count() == n and p.locator(".vx-place:visible").count() == n
    assert c.js("[...document.querySelectorAll('.vx-pic img')].every(x=>x.loading==='lazy')")
    p.click('[data-guide="may"]'); p.click('[data-region="bac"]')
    want = c.js("VN_PLACES.filter(p=>p.guide==='may'&&p.region==='bac').length"); assert p.locator(".vx-place:visible").count() == want and str(want) in p.inner_text(".vx-count")
    p.click('[data-region=""]'); p.click('[data-guide="may"]'); assert p.locator(".vx-place:visible").count() == n
    card = p.locator('.vx-place [data-see="sapa"]'); card.scroll_into_view_if_needed(); top = c.js("document.querySelector('#journey').scrollTop"); card.click(); p.wait_for_timeout(300)
    assert p.locator(".vx-strip li").count() == c.js("(p=>p.sights.length+p.foods.length)(VNEngine.byId('sapa'))") and p.is_visible("[data-choose=sapa]") and "undefined" not in p.inner_text("#journey")
    p.click("[data-back]"); assert abs(c.js("document.querySelector('#journey').scrollTop") - top) < 60 and c.js("document.activeElement.dataset.see") == "sapa"
    for w in (320, 1366):
        p.set_viewport_size({"width": w, "height": 800}); assert c.js("document.querySelector('#journey').scrollWidth<=document.querySelector('#journey').clientWidth+1"), w
    assert app.errors == []

def test_tieng_anh(app):
    c, p, _ = start(app, "vx5"); assert until(c, "VNInfo.ready"); c.js("SongI18n.set('en')"); p.wait_for_timeout(700)
    text = p.inner_text("#menu"); assert all(w in text for w in ("Explore Sa Pa", "Best time", "about ₫40,000–60,000 (estimate)", "Ticketed, price unknown", "source checked", "In plan", "Cách Đà Nẵng rất xa"))
    for vi in ("Miễn phí", "Nên đi", "Thêm vào lịch", "Sắp theo", "Quà mang về"): assert vi not in text, vi
    p.set_viewport_size({"width": 320, "height": 800}); assert c.js("document.querySelector('#menu').scrollWidth<=document.querySelector('#menu').clientWidth+1") and app.errors == []
