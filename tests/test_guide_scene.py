"""Ảnh bìa Tổng quan: ảnh thật của nơi đến có ghi nguồn, nhân vật đứng trước ảnh, màn mừng đủ quỹ, đổi chuyến không sót cảnh cũ."""
import pytest
from harness import WORKER

CLOCK = "h => { window.__g ||= Date.prototype.getHours; Date.prototype.getHours = function () { return Math.abs(this - Date.now()) < 5000 ? h : window.__g.call(this); }; document.dispatchEvent(new Event('visibilitychange')); }"
SCENE = "document.querySelector('#overview .fund-sea-scene')"


@pytest.fixture(scope="module")
def c(app): return app.new_user("canhquy1", WORKER)


def overview(c, trip, full=False):
    c.js(f"SongVN.choose('{trip}')"); c.p.wait_for_timeout(300)
    c.js(f"U().contributions = {'[{amount:computePlan(U()).fund,date:new Date().toISOString()}]' if full else '[]'}; refreshAll()")
    c.p.click('.tab[data-tab="overview"]'); c.js(SCENE + ".scrollIntoView({block:'start'})"); c.p.wait_for_timeout(500)


def until(c, expr, ms=12000):
    for _ in range(ms // 150):
        if c.js(expr): return True
        c.p.wait_for_timeout(150)
    return False


@pytest.mark.parametrize("trip,guide", [("sapa", "may"), ("hanoi", "pho"), ("hoian", "den"), ("cantho", "sen"), ("phongnha", "la")])
def test_moi_nhan_vat_dung_truoc_anh_bia(app, c, trip, guide):
    overview(c, trip)
    assert c.js(f"[{SCENE}.querySelectorAll('.gs').length, !!{SCENE}.querySelector('.gs-{guide}'), !!{SCENE}.querySelector('.fund-sea-desk'), {SCENE}.getAttribute('aria-hidden')]") == [1, True, False, "true"]
    for hour, phase in ((6, "dawn"), (12, "day"), (18, "dusk"), (22, "dusk"), (23, "night")):
        c.js(CLOCK, hour)
        assert c.js(f"{SCENE}.closest('.fund-sea').dataset.seaPhase") == phase
    assert until(c, f"{SCENE}.closest('.fund-sea').hasAttribute('data-office-motion')")
    assert c.js("(() => { const ids = [...document.querySelectorAll('[id^=gs]')].map((x) => x.id); return ids.length === new Set(ids).size; })()")
    overview(c, trip, full=True)
    card = f"{SCENE}.closest('.fund-sea')"
    assert until(c, card + ".hasAttribute('data-sea-party')") and c.js(f"getComputedStyle({SCENE}.querySelector('.gs-ride')).display") != "none"
    assert until(c, f"!{card}.hasAttribute('data-sea-party')")  # phát một lần rồi đứng lại vui vẻ
    c.p.wait_for_timeout(400)
    assert c.js(f"[{card}.hasAttribute('data-sea-party'), getComputedStyle({SCENE}.querySelector('.gs-joy')).opacity]") == [False, "1"]
    assert app.errors == []


def test_song_dung_truoc_anh_o_moi_noi_co_bien(app, c):
    look = "document.querySelector('#overview .fund-sea-scene').innerHTML.replace(/ src=\"[^\"]*\"/g,'')"
    overview(c, "danang"); sea = c.js(look); assert c.p.is_visible("#overview .sea-idle") or c.p.locator("#overview [data-act]").count()
    assert "sea-idle" in sea and "gs-" not in sea.replace("gs-a", "")
    overview(c, "phongnha"); assert "sea-idle" not in c.js(look)
    overview(c, "phuquoc", full=True)
    assert until(c, f"{SCENE}.closest('.fund-sea').hasAttribute('data-sea-party')") and c.p.is_visible("#overview .fund-sea-cheer")
    overview(c, "danang"); assert c.js("document.querySelectorAll('.fund-sea-scene .gs').length") == 0
    assert app.errors == []


PNG = bytes.fromhex("89504e470d0a1a0a0000000d4948445200000001000000010806000000" "1f15c4890000000d49444154789c6360606060000000050001a5f645400000000049454e44ae426082")

def test_anh_bia_la_anh_that_dung_noi_va_co_nguon(app, c):
    asked = []
    def give(r): asked.append(r.request.url); r.fulfill(body=PNG, content_type="image/png", headers={"access-control-allow-origin": "*"})
    for host in ("upload.wikimedia.org", "images.pexels.com"): c.p.context.route(f"https://{host}/**", give)
    BOX = "document.querySelector('#overview .ov-photos')"
    try:
        for trip in ("sapa", "danang"):
            overview(c, trip); assert until(c, BOX + ".classList.contains('has-pic')"), trip
            src = c.js(BOX + ".querySelector('.ov-photo:last-child img').src"); assert src.startswith("https://"), src
            own = c.js(f"[VNInfo.photo('{trip}',960),...VNEngine.byId('{trip}').sights.map((_,i)=>VNInfo.photo(`{trip}-s${{i}}`,960))].filter((x)=>x&&!x.about).map((x)=>x.page)")
            assert c.js(BOX + ".querySelector('.ov-shot a').href") in c.js(f"{own!r}.map((x)=>new URL(x).href)") and "Ảnh: " in c.p.inner_text("#overview .ov-shot a")
            first = c.js(BOX + ".querySelector('.ov-shot a').href"); c.p.click("#overview .ov-shot button"); assert until(c, f"{BOX}.querySelector('.ov-shot a').href !== '{first}'", 4000)
            assert until(c, BOX + ".querySelectorAll('.ov-photo').length===1", 4000)
        assert not c.js("[...document.querySelectorAll('#overview .ov-hero *')].some((e)=>/fund-sea-(dawn|day|dusk|night)/.test(getComputedStyle(e).backgroundImage))")
        # mất ảnh: nền màu, không lỗi, không hiện dòng nguồn
        for host in ("upload.wikimedia.org", "images.pexels.com"): c.p.context.unroute(f"https://{host}/**"); c.p.context.route(f"https://{host}/**", lambda r: r.abort())
        c.js("caches.delete('song-photos-1')"); overview(c, "hue"); c.p.wait_for_timeout(900); assert not c.p.is_visible("#overview .ov-shot")
    finally:
        for host in ("upload.wikimedia.org", "images.pexels.com"): c.p.context.unroute(f"https://{host}/**")
    assert app.errors == []


def test_chu_trong_canh_doi_theo_ngon_ngu_va_dung_yen_khi_giam_chuyen_dong(app, c):
    overview(c, "sapa", full=True)
    words = f"[...{SCENE}.querySelectorAll('.fund-sea-party-caption span')].map((x) => x.textContent)"
    assert c.js(words) == ["Đủ quỹ rồi! 🎉", "Lên núi thôi! ⛰️"]
    c.js("SongI18n.set('en')"); assert until(c, f"{words}[1] === 'Off to the mountains! ⛰️'")
    c.js("SongI18n.set('vi')"); assert until(c, f"{words}[0] === 'Đủ quỹ rồi! 🎉'")
    c.p.emulate_media(reduced_motion="reduce"); c.p.wait_for_timeout(300)
    assert c.js(f"{SCENE}.closest('.fund-sea').getAnimations({{subtree:true}}).filter((a) => a.effect.target.closest('.gs,.gs-perch')).length") == 0
    c.p.emulate_media(reduced_motion="no-preference")
    assert app.errors == []


def test_du_quy_thi_o_con_thieu_doi_thanh_da_du(app, c):
    for trip in ("hue", "danang"):
        overview(c, trip); card = c.p.inner_text("#overview .fund-sea")
        assert "Còn thiếu" not in card and "Góp tiền" in card and "Góp thêm" not in card      # chưa góp: số còn thiếu trùng với tổng nên không lặp lại
        c.js("U().contributions=[{amount:1000,date:new Date().toISOString()}];refreshPanels('overview')"); assert "Còn thiếu" in c.p.inner_text("#overview .fund-sea"); c.js("U().contributions=[];0")
        overview(c, trip, full=True); card = c.p.inner_text("#overview .fund-sea")
        assert "Đã đủ" in card and "Góp thêm" in card and "Còn thiếu" not in card and "Góp tiền" not in card
    c.js("SongI18n.set('en')"); assert until(c, "document.querySelector('.fund-sea-amount').textContent.startsWith('All set')")
    c.js("SongI18n.set('vi')"); assert app.errors == []


@pytest.mark.parametrize("trip,name", [("sapa", "Mây"), ("danang", "Sóng")])
def test_loi_chao_dung_nhan_vat_va_khong_de_tieu_de(app, c, trip, name):
    overview(c, trip); c.js("localStorage.setItem('song.theme','dark')"); c.p.wait_for_timeout(500)
    c.p.reload()
    assert until(c, "!!document.querySelector('.return-greeting')")
    c.p.wait_for_timeout(300)
    text, top, hero, bg = c.js("(() => { const g = document.querySelector('.return-greeting'); return [g.textContent, g.getBoundingClientRect().top, document.querySelector('.hero').getBoundingClientRect().bottom, getComputedStyle(g).backgroundColor]; })()")
    assert f"quay lại với {name}" in text and top >= hero and "255" not in bg
    c.p.screenshot(path=f"/tmp/chao_{trip}.png")
    c.js("localStorage.removeItem('song.theme')"); assert app.errors == []
