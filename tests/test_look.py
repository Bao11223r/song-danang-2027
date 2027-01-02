"""Giao diện mới: nhân vật có nhiều cử chỉ, tiêu đề từng mục, mỗi màn hình một nhân vật, mục lục nhóm, không tràn ở mọi cỡ."""
import re, pytest
from harness import WORKER
DAY = "()=>{const g=Date.prototype.getHours;Date.prototype.getHours=function(){return Math.abs(this-Date.now())<5000?11:g.call(this)};document.dispatchEvent(new Event('visibilitychange'))}"
CARD = "document.querySelector('#overview .fund-sea')"

def until(c, js, ms=14000):
    for _ in range(ms // 100):
        if c.js(js): return True
        c.p.wait_for_timeout(100)
    return False

@pytest.mark.parametrize("trip,guide,own", [("sapa", "may", ("blow", "tea")), ("hanoi", "pho", ("photo", "coffee")), ("hoian", "den", ("light", "fan")), ("cantho", "sen", ("juggle", "lotus")), ("phongnha", "la", ("binoc", "map")), ("phuquoc", "song", ("surf", "sun"))])
def test_moi_nhan_vat_co_tro_rieng(app, trip, guide, own):
    c = app.new_user("look" + guide, WORKER); p = c.p; p.evaluate(DAY); c.js(f"SongVN.choose('{trip}')"); p.click('.tab[data-tab="overview"]')
    assert c.js(f"GuideAct.OWN.{guide}") == list(own)
    assert until(c, CARD + ".dataset.act==='hi'") and p.text_content("#overview .ga-say") == "Chào bạn nha! 👋"  # tự chào sau khi mở, kể cả trên điện thoại
    for w in (320, 390, 820, 1280):  # lời nói nằm trọn trong ảnh bìa, không đè tên nơi
        p.set_viewport_size({"width": w, "height": 860}); p.wait_for_timeout(350); c.js(f"GuideAct.play({CARD},'hi')"); p.wait_for_timeout(450)
        assert c.js("(()=>{const r=(s)=>document.querySelector('#overview '+s).getBoundingClientRect(),b=r('.ga-say'),h=r('.ov-hero'),t=r('.ov-name'),s=r('.ov-stats'),x=document.createRange();x.selectNodeContents(document.querySelector('.ov-name strong'));const n=x.getBoundingClientRect();return b.left>=h.left&&b.right<=h.right&&b.top>=h.top&&b.bottom<=s.top+4&&!(b.left<n.right&&b.top<n.bottom-10&&b.bottom>n.top)})()"), w
    p.set_viewport_size({"width": 390, "height": 844})
    for a in ("hi", "love", "wow", "dance") + own:
        c.js(f"GuideAct.play({CARD},'{a}')"); p.wait_for_timeout(60)
        shown = c.js(f"[...{CARD}.querySelectorAll('.fund-sea-scene :is(.ga,.sea-act)')].filter((e)=>getComputedStyle(e).display!=='none').length")
        assert shown == 1, (a, shown)
        if guide != "song": assert c.js(f"[...{CARD}.querySelectorAll('.fund-sea-work .gf')].filter((e)=>getComputedStyle(e).display!=='none').length") == 1 and c.js(f"[...{CARD}.querySelectorAll('.fund-sea-work .gs-do')].every((e)=>getComputedStyle(e).display==='none')"), a
    c.js(f"GuideAct.play({CARD},'wow')"); assert until(c, "!" + CARD + ".hasAttribute('data-act')", 4000) and until(c, CARD + ".hasAttribute('data-act')", 9000)  # xong thì làm việc, rồi diễn tiếp
    c.js(f"GuideAct.stop({CARD})"); p.evaluate("document.querySelector('#overview .fund-sea-scene').click()"); assert c.js(CARD + ".hasAttribute('data-act')")  # chạm thì đáp lại
    assert c.js("(()=>{const ids=[...document.querySelectorAll('[id^=gs]')].map((x)=>x.id);return ids.length===new Set(ids).size})()") and app.errors == []

def test_ban_dem_ngu_va_giam_chuyen_dong_dung_yen(app):
    c = app.new_user("looknight", WORKER); p = c.p; p.evaluate(DAY.replace("?11:", "?23:")); c.js("SongVN.choose('sapa')"); p.click('.tab[data-tab="overview"]'); p.wait_for_timeout(2800)
    assert not c.js(CARD + ".hasAttribute('data-act')")
    p.emulate_media(reduced_motion="reduce"); p.evaluate(DAY); p.wait_for_timeout(2500)
    assert not c.js(CARD + ".hasAttribute('data-act')") and c.js("[...document.querySelectorAll('.actor')].flatMap((e)=>e.getAnimations({subtree:true})).length") == 0 and app.errors == []

def test_gop_tien_thi_nhay_mung(app):
    c = app.new_user("lookpay", WORKER); p = c.p; p.evaluate(DAY); c.js("SongVN.choose('hoian')"); p.click('.tab[data-tab="overview"]'); p.wait_for_timeout(300)
    c.js("(()=>{U().contributions=[{amount:100000,date:new Date().toISOString()}];saveDb();refreshAll()})()"); assert until(c, CARD + ".dataset.act==='dance'", 3000) and app.errors == []

def test_moi_muc_co_tieu_de_va_nhan_vat(app):
    c = app.new_user("looktab", WORKER); p = c.p; c.js("SongVN.choose('hoian')")
    want = {"chat": ("Trò chuyện", "talk"), "menu": ("Khám phá", "binoc"), "explore": ("Kế hoạch 3 ngày", "list"), "profile": ("Hồ sơ", "hi"), "admin": ("Đi cùng nhau", "flag")}
    for w, h in ((320, 640), (390, 844), (820, 1180), (1024, 720), (1440, 860)):
        p.set_viewport_size({"width": w, "height": h})
        for t, (title, act) in want.items():
            p.click(f'.tab[data-tab="{t}"]'); p.wait_for_timeout(80)
            assert p.text_content("#pageHead strong") == title and p.is_visible("#pageHead strong") and p.is_visible(".ph-pal .actor") == (w >= 360 and not (t == "chat" and w >= 1240)), (w, t)  # trò chuyện màn rộng: nhân vật nằm ở cột phải
            assert c.js("document.documentElement.scrollWidth<=innerWidth") and c.js(f"(e=>e.scrollWidth<=e.clientWidth+1)(document.querySelector('#{t}'))"), (w, t)
            assert c.js("(()=>{const r=document.createRange();r.selectNodeContents(document.querySelector('#pageHead strong'));const a=r.getBoundingClientRect();return [...document.querySelectorAll('.ph-pal,.hero-top')].filter((e)=>e.offsetWidth).every((e)=>a.right<=e.getBoundingClientRect().left+2)})()"), (w, t, "tiêu đề đè nhân vật hay nút")
            if t != "chat": assert p.locator(".ph-pal .actor").get_attribute("data-act") == act
    assert app.errors == []

# Nhân vật đang thấy trên màn hình, trừ ảnh đại diện nhỏ cạnh tin nhắn
SHOWN = "(()=>{const on=(e)=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};return [...document.querySelectorAll('.app .actor, .app .vn-art:not(.vn-kind), .app img[src*=song-mini]:not(.mini-avatar), .app .fund-sea-scene')].filter((e)=>on(e)&&!e.parentElement.closest('.actor,.fund-sea-scene')).length})()"

@pytest.mark.parametrize("trip,name", [("sapa", "Mây"), ("danang", "Sóng")])
def test_moi_man_hinh_chi_mot_nhan_vat(app, trip, name):
    c = app.new_user("lookone" + trip, WORKER); p = c.p; c.js(f"SongVN.choose('{trip}')")
    for w, h in ((390, 844), (1440, 860)):
        p.set_viewport_size({"width": w, "height": h})
        for t in ("overview", "chat", "menu", "explore", "admin", "profile"):
            p.click(f'.tab[data-tab="{t}"]'); p.wait_for_timeout(250); assert c.js(SHOWN) == 1, (w, t, c.js(SHOWN))
    text = p.inner_text("#overview") if p.click('.tab[data-tab="overview"]') is None else ""; assert not [x for x in {"Mây", "Sóng", "Phố", "Đèn", "Lá"} - {name} if re.search(rf"\b{x}\b", text)]
    c.js("SongVN.show()"); p.wait_for_timeout(200); assert p.locator("#journey .vn-art:not(.vn-kind)").count() == len(c.js("SongTrip.list()"))  # chỉ ở chuyến của mình
    c.js("SongVN.find('Cần Thơ')"); p.wait_for_timeout(400); assert p.locator("#vnResult .vn-stage .vn-art").count() == 1 and p.inner_text("#vnResult .vn-say b") == "Sen" and app.errors == []  # nói nơi muốn đến thì nhân vật nơi đó mới ra

def test_chon_ngay_tu_so_lieu_va_hai_thu_tieng(app):
    c = app.new_user("lookdate", WORKER); p = c.p; c.js("SongVN.choose('sapa')"); p.click('.tab[data-tab="overview"]'); p.wait_for_timeout(300)
    assert "CHƯA CHỌN" in p.inner_text(".ov-days").upper() and "Chọn ngày đi" in p.inner_text(".ov-next")
    p.click(".ov-days [data-look=dates]"); p.wait_for_timeout(300); assert c.js("document.activeElement.name") == "departDate"
    day = c.js("vietnamDay.format(new Date(Date.now()+20*864e5))"); c.js(f"(()=>{{P().departDate='{day}';P().returnDate='{day}';saveDb();refreshAll()}})()"); p.wait_for_timeout(200)
    assert c.js("document.querySelector('.ov-days strong').textContent") == "20 ngày" and c.js("fmt(schedule(U()).find((r)=>!r.done).amount)") in p.inner_text(".ov-tip")
    c.js("SongI18n.set('en')"); p.wait_for_timeout(500); t = p.inner_text("#overview .fund-sea"); assert "20 days" in t.lower() and not any(x in t for x in ("Còn lại", "Việc tiếp theo", "nhắc bạn", "Chuẩn bị")); c.js("SongI18n.set('vi')"); assert app.errors == []

def test_nhom_co_muc_luc_va_tin_nhan_sach(app):
    c = app.new_user("lookteam", WORKER); p = c.p; c.js("SongVN.choose('cantho')"); p.click('.tab[data-tab="admin"]'); f = p.locator("#admin form").nth(1); f.locator("input").nth(0).fill("Hội miền Tây"); f.locator("input").nth(1).fill("5"); f.locator("button").last.click()
    assert until(c, "document.querySelectorAll('#teamNav button').length===5", 8000) and p.text_content("#pageHead strong") == "Cả nhóm cùng đi"
    p.click("#teamNav >> text=Bình chọn"); p.wait_for_timeout(900); assert c.js("(r=>r.top>=0&&r.top<innerHeight*.6)(document.querySelector('.team-votes').getBoundingClientRect())") and "<small>" not in p.inner_text("#adminBody") and app.errors == []

def test_canh_dong_di_chung_nhip_va_dung_khi_roi_muc(app):
    """Cảnh bìa không để trình duyệt tự tô 60 hình/giây (từng làm máy lag); vẫn chuyển động, rời Tổng quan thì thôi."""
    c = app.new_user("lookpace", WORKER); p = c.p; p.evaluate(DAY); c.js("SongVN.choose('sapa')"); p.click('.tab[data-tab="overview"]'); p.wait_for_timeout(1200); c.js(f"GuideAct.play({CARD},'dance')"); p.wait_for_timeout(300)
    LOOP = CARD + ".getAnimations({subtree:true}).filter((a)=>a.effect.getTiming().iterations===Infinity)"
    assert c.js(LOOP + ".length") > 10 and until(c, LOOP + ".every((a)=>a.playState==='paused')", 2000)
    T = CARD + ".querySelector('.gs-work .gs-breathe').getAnimations()[0].currentTime"; a = c.js(T); p.wait_for_timeout(1000); moved = c.js(T) - a; assert 500 < moved < 2500, moved
    p.click('.tab[data-tab="profile"]'); p.wait_for_timeout(500); a = c.js(T.replace(".querySelector", "?.querySelector").replace("getAnimations()[0].currentTime", "getAnimations()[0]?.currentTime")); p.wait_for_timeout(500); assert c.js(T.replace("getAnimations()[0].currentTime", "getAnimations()[0]?.currentTime")) == a and app.errors == []
