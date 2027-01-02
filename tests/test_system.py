"""Một hệ thống chung: sửa một chỗ thì sáu mục cùng đổi, AI biết trạng thái mới, đổi chuyến là đổi cả giao diện."""
import re
import pytest
from harness import WORKER
from test_vn import TABS, tab

def money(c): return c.js("fmt(computePlan(U()).fund)")
def everywhere(c):
    """Quỹ và số ngày phải giống nhau ở mọi mục."""
    p, f, n = c.p, money(c), c.js("currentTrip().nights+1")
    for t, sel in (("overview", ".fund-sea-total"), ("explore", ".sticky-total"), ("profile", ".trip-budget-totals")):
        tab(c, t); assert f in p.inner_text(f"#{t} {sel}"), (t, f, p.inner_text(f"#{t} {sel}"))
    tab(c, "explore"); assert p.locator("#exploreBody .day:not(.leftovers)").count() == n
    tab(c, "chat"); assert f in c.say("chi phí")

@pytest.mark.parametrize("trip", ["danang", "sapa", "phuquoc"])
def test_sua_bang_loi_la_moi_muc_doi_theo(app, trip):
    c = app.new_user("sys" + trip, WORKER); p = c.p; c.js(f"SongVN.choose('{trip}')"); p.wait_for_timeout(200)
    tab(c, "overview"); p.fill("[name=departDate]", "2027-06-18"); p.fill("[name=returnDate]", "2027-06-20"); p.click("#tripDatesForm button[type=submit]"); tab(c, "chat")
    was = money(c); last = c.say("đổi thành 5 ngày"); assert "Đã sửa" in last and money(c) in last and money(c) != was
    assert c.js("currentTrip().nights") == 4; everywhere(c)
    last = c.say("mình đi từ Sài Gòn"); assert "TP. Hồ Chí Minh" in last; everywhere(c)
    tab(c, "overview"); assert "TP. Hồ Chí Minh" in p.text_content(".trip-dates") and "Hà Nội" not in p.text_content(".trip-dates")
    tab(c, "profile"); assert "TP. Hồ Chí Minh" in p.inner_text("#profile")
    tab(c, "chat"); now = money(c); c.say("thêm 1 ngày"); assert c.js("currentTrip().nights") == 5
    assert "trả lại" in c.say("__undo_do") and money(c) == now and c.js("currentTrip().nights") == 4
    assert app.errors == []

def test_sua_lich_va_chi_phi_bang_loi(app):
    c = app.new_user("sysvn", WORKER); p = c.p; c.js("SongVN.choose('sapa')"); tab(c, "chat")
    c.say("bỏ Bản Cát Cát"); tab(c, "explore"); assert "Bản Cát Cát" not in p.inner_text("#exploreBody .plan-summary"); tab(c, "chat")
    c.say("thêm Bản Cát Cát vào lịch"); tab(c, "explore"); assert "Bản Cát Cát" in p.inner_text("#exploreBody .plan-summary"); tab(c, "chat")
    c.say("khách sạn 400k một đêm"); c.tap("mỗi người"); assert c.js("computePlan(U()).stayTotal") == 800000; everywhere(c)
    c.say("nhóm mình 5 người"); assert c.js("P().people") == 5
    # Câu hỏi và ghi tiền không bị hiểu thành lệnh sửa
    for t in ("đi 5 ngày có nhiều quá không?", "đi 4 ngày hết bao nhiêu?", "còn 20 ngày nữa là đi rồi", "ăn gì ngon", "góp 200k"):
        assert p.evaluate("t=>SongActions.parse(t)", t) is None, t
    assert "chưa hợp lệ" in c.say("__do:depart=2020-01-01") and "không còn áp dụng" in c.say("__do:hack=1")
    assert app.errors == []

def test_thong_tin_ca_nhan_dung_chung_moi_chuyen(app):
    c = app.new_user("sysme", WORKER); c.js("SongVN.choose('hue')"); c.js("P().income=9000000;P().name='Minh';SongActions.commit()")
    c.js("SongVN.choose('danang')"); assert c.js("[P().income,P().name]") == [9000000, "Minh"] and "Minh" in c.p.inner_text("#heroTitle")

def test_ai_hieu_he_thong_va_de_xuat_viec(app):
    for trip, guide in (("sapa", "may"), ("danang", None)):
        c = app.new_user("sysai" + trip, WORKER, ai=lambda b: "Đi 4 ngày sẽ thong thả hơn. [[do:days=4]] [[do:xoa=1]]"); p = c.p
        c.js(f"SongVN.choose('{trip}')"); p.wait_for_timeout(200); tab(c, "chat")
        last = c.say("theo bạn lịch này có bị gấp không, kể mình nghe với"); p.wait_for_timeout(300); last = p.locator("#messages .msg.bot").last.inner_text()
        assert "thong thả" in last and "[[" not in last, last
        b = app.ai_calls[-1]["body"]; assert b.get("guide") == guide
        if guide: assert b["context"]["days"] == 3 and "Fansipan" in b["context"]["plan"] and b["context"]["other_trips"] == "Đà Nẵng"
        assert c.js("currentTrip().nights+1") == 3  # AI chỉ đề xuất, chưa tự sửa
        p.click("#chips .chip:has-text('✅')"); p.wait_for_timeout(300)
        assert c.js("currentTrip().nights+1") == 4
        if guide: c.say("vậy giờ thế nào, kể tiếp đi"); p.wait_for_timeout(200); assert app.ai_calls[-1]["body"]["context"]["days"] == 4  # vừa sửa là AI biết
        assert app.errors == []

def test_doi_chuyen_la_doi_giao_dien_ngay(app):
    c = app.new_user("sysgo", WORKER); p = c.p
    color = lambda: c.js("getComputedStyle(document.querySelector('.app > .tabs')).backgroundColor")
    sea = color(); c.say("góp 300k"); c.say("__yes")
    c.say("chuyển sang Sa Pa"); p.wait_for_timeout(600); assert c.js("P().trip") == "sapa" and p.is_visible("#chat") and "Sa Pa" in p.inner_text(".trip-tag") and color() != sea
    n = p.locator("#messages .msg.bot").count(); p.wait_for_timeout(1200); assert p.locator("#messages .msg.bot").count() == n  # không có câu trả lời lạc từ nhân vật cũ
    may = color(); c.say("cần mang gì?"); assert "300.000đ" not in p.inner_text("#messages")
    c.say("chuyển qua chuyến Huế"); p.wait_for_timeout(300); assert c.js("P().trip") == "hue" and color() not in (sea, may)
    c.say("quay lại Đà Nẵng"); p.wait_for_timeout(300); assert c.js("P().trip") == "danang" and color() == sea and "300.000đ" in p.inner_text("#messages")  # đoạn chat cũ còn nguyên
    # Bảng đổi chuyến: giữ đúng mục đang xem
    tab(c, "explore"); p.click("#goAnywhere"); assert p.locator("#tripSheet [data-open]").count() == 3
    p.click('#tripSheet [data-open="sapa"]'); p.wait_for_timeout(300); assert p.is_visible("#explore") and "Lịch ở Sa Pa" in p.inner_text("#explore")
    tab(c, "chat"); assert "áo ấm" in p.inner_text("#messages").lower() and "Sóng" not in p.inner_text("#messages")
    # Đang dở việc ghi tiền mà muốn chuyển: chuyển luôn, không ghi nhầm
    c.say("góp 100k"); c.say("chuyển sang Huế"); assert c.js("[P().trip,paid(U()),flow]") == ["hue", 0, None]
    c.say("quay lại Sa Pa"); assert c.js("paid(U())") == 0
    for w in (360, 1366): p.set_viewport_size({"width": w, "height": 800}); assert p.is_visible("#goAnywhere" if w < 1000 else "#tripPick") and c.js("document.documentElement.scrollWidth<=innerWidth")
    assert app.errors == []

def test_man_chu_du_tuong_phan_voi_moi_mau(app):
    """Màu đổi theo nhân vật nhưng chữ trên nút và thẻ vẫn đủ rõ (4.5:1)."""
    c = app.new_user("sysmau", WORKER); p = c.p
    JS = """()=>{const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),rgb=x=>{cv.clearRect(0,0,1,1);cv.fillStyle=x;cv.fillRect(0,0,1,1);return [...cv.getImageData(0,0,1,1).data]},lum=([r,g,b])=>[r,g,b].map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
      return [...document.querySelectorAll('.tab.active,#composer button,#tripDatesForm button[type=submit],.place-primary,.plan-cost-jump,#joinForm button')].filter(e=>e.offsetParent).map(e=>{let n=e,bg;while(n&&(bg=rgb(getComputedStyle(n).backgroundColor))[3]<250)n=n.parentElement;const a=lum(rgb(getComputedStyle(e).color)),b=lum(bg);return [e.className||e.innerText,(Math.max(a,b)+.05)/(Math.min(a,b)+.05)]}).filter(x=>x[1]<4.5)}"""
    for theme in ("light", "dark"):
        c.js(f"SongPrefs.setTheme('{theme}')")
        for trip in ("sapa", "hanoi", "hue", "cantho", "phongnha"):
            c.js(f"SongVN.choose('{trip}')"); p.wait_for_timeout(350)
            for t in ("overview", "chat", "menu", "explore", "admin"): tab(c, t); bad = c.js(f"({JS})()"); assert not bad, (theme, trip, t, bad)

def test_khong_truong_du_lieu_nao_bi_bo_quen(app):
    """Trường nào app thật sự ghi vào hồ sơ cũng phải khai báo ở system.js, nếu không sẽ lẫn giữa các chuyến."""
    c = app.new_user("syskey", WORKER); p = c.p; c.say("góp 100k"); c.say("__yes"); c.js("P().hotelNudgeAt=0;greet();SongKit.open('prep')"); p.locator(".kit-list input").first.click()
    c.js("SongVN.choose('sapa')"); tab(c, "chat"); c.say("đi 4 ngày"); c.js("SongVN.choose('danang')")
    left = c.js("""(()=>{const k=SONG_SYSTEM.keys;return [...Object.keys(P()).filter(x=>!k.person.includes(x)&&!k.trip.includes(x)),...Object.keys(U()).filter(x=>!k.personData.includes(x)&&!k.tripData.includes(x))]})()""")
    assert left == []
