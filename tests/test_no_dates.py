"""Chưa chọn ngày đi thì không có ngày giả: không chia kỳ góp, không giục tiền, không kết luận về mùa. Chọn ngày xong thì mọi thứ hiện đủ."""
import re
from pathlib import Path
from harness import WORKER
from test_vn import go, tab

ROOT = Path(__file__).resolve().parent.parent

def test_chua_chon_ngay_thi_khong_co_lich_gop(app):
    c = app.new_user("khongngay1", WORKER); p = c.p; go(c, "TP. Hồ Chí Minh")
    assert c.js("[P().trip, P().departDate ?? null, P().onboarded, hasDates()]") == ["hcm", None, True, False]
    assert c.js("[schedule(U()).length, dueNow(U()), scheduleState(U()).length, memberStatus(U()).text]") == [0, 0, 0, "📅 Chưa chọn ngày đi"]
    assert c.js("computePlan(U()).fund") > 0 and c.js("affordability(U()).perMonth") > 0          # dự toán vẫn có
    tab(c, "overview"); text = p.inner_text("#overview")
    assert "Đến kỳ góp" not in text and "Chưa chọn ngày đi" in text and "Chưa có lịch góp" in text
    assert p.inner_text("#overview .beach-hero .hero-copy span") == "TP. Hồ Chí Minh"            # ảnh bìa ghi tên nơi đến, không ghi nhầm một điểm khác
    tab(c, "explore"); text = p.inner_text("#explore")
    assert "tháng 6" not in text and "Kế hoạch hợp mùa" not in text and not re.search(r"khoảng [\d.]+đ/", text)
    tab(c, "profile"); assert "NaN" not in p.inner_text("#profile")
    tab(c, "chat"); chips = c.chips()
    assert any("Chọn ngày đi" in x for x in chips) and not any(w in x for x in chips for w in ["Lịch góp", "Dự báo", "Dời kỳ góp"])
    for q in ["lịch đóng", "còn thiếu bao nhiêu", "dự báo tiến độ", "Tháng này đóng ít, tháng sau bù được không?", "mỗi tháng góp 500k thì bao lâu đủ"]:
        a = c.say(q); assert "chọn ngày đi" in a.lower() and "2027" not in a.replace("2027-", "") and "NaN" not in a and "undefined" not in a, (q, a)
    a = c.say("góp 200k"); assert c.js("paid(U())") in (0, 200000) and "NaN" not in a             # vẫn ghi được khoản góp

def test_chon_ngay_xong_thi_co_lich_gop(app):
    c = app.new_user("khongngay2", WORKER); p = c.p; go(c, "TP. Hồ Chí Minh"); tab(c, "overview")
    p.fill("[name=departDate]", "2028-02-18"); p.fill("[name=returnDate]", "2028-02-20"); p.click("#tripDatesForm button[type=submit]"); p.wait_for_timeout(300)
    assert c.js("hasDates() && schedule(U()).length > 1 && schedule(U()).at(-1).cum === computePlan(U()).fund")
    assert c.js("schedule(U()).at(-1).date < new Date('2028-02-18')")
    assert "Chưa có lịch góp" not in p.inner_text("#overview"); tab(c, "explore"); assert "tháng 2" in p.inner_text("#explore")

def test_chuyen_da_nang_cung_khong_co_ngay_gia(app):
    c = app.new_user("khongngay3", WORKER); p = c.p
    assert c.js("[P().departDate ?? null, hasDates(), schedule(U()).length, Season.monthName(), Season.planIssues(U()).length]") == [None, False, 0, "mùa đẹp", 0]
    for t in ["overview", "explore", "profile", "menu"]:
        tab(c, t); text = p.inner_text("#" + t); assert not re.search(r"tháng 6(?!\d)", text.replace("tháng 6–", "")) and "NaN" not in text and "undefined" not in text, t
    c.js("P().departDate='2028-04-18';P().returnDate='2028-04-20';SongActions.commit()")
    assert c.js("hasDates() && schedule(U()).length > 1") and c.js("Season.monthName()") == "tháng 4"

def test_bay_toi_noi_co_gio_lay_hanh_ly(app):
    c = app.new_user("khongngay4", WORKER); go(c, "TP. Hồ Chí Minh"); c.js("P().travel='plane'")
    first = c.js("(()=>{const pl=computePlan(U()),t=pl.trip,v=pl.days[0].visits[0];return pl.days[0].day+v.minute*6e4-t.arrival})()"); assert first >= 90 * 60e3

def test_tong_quan_moi_thong_tin_noi_mot_lan(app):
    c = app.new_user("khongngay5", WORKER); p = c.p; go(c, "TP. Hồ Chí Minh")
    for w, h in [(1054, 667), (390, 844)]:
        p.set_viewport_size({"width": w, "height": h}); tab(c, "overview"); text = p.inner_text("#overview")
        assert text.count("Chưa chọn ngày đi") == 1 and text.count(c.js("fmt(computePlan(U()).fund)")) == 1, (w, text)
        assert p.evaluate("[...document.querySelectorAll('#tripDatesForm input[type=date]')].every(x=>x.clientWidth>=140)"), w

def test_luat_may_chu_cho_luu_dia_diem_nhom():
    used = set(re.findall(r'putItem\("(\w+)"', (ROOT / "app/teamcloud.js").read_text())); rule = re.search(r"kind in \[([^\]]*'expense'[^\]]*)\]", (ROOT / "firestore.rules").read_text())[1]
    assert "place" in used and used <= set(re.findall(r"'(\w+)'", rule))
