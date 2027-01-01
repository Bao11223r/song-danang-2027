"""Đi đâu cũng được: người mới nói nơi muốn đến, đúng nhân vật hiện ra, lập chuyến, để dành tiền, hỏi AI."""
from harness import WORKER

def shown(c): return c.js("[SongVN.result?.place?.id, SongVN.result?.place?.guide]")
def find(c, text):
    c.p.fill("#vnQuery", text); c.p.press("#vnQuery", "Enter"); c.p.wait_for_timeout(400)

def test_nguoi_moi_chon_noi_di_va_gap_dung_nhan_vat(app):
    calls = len(app.ai_calls)
    c = app.new_user("vnmoi1", danang=False, ai=lambda b: "**Dậy** trước 5 giờ nhé.")
    p = c.p
    assert p.is_visible("#vnQuery") and not p.is_visible('.tab[data-tab="overview"]')
    assert p.locator(".vn-guides button").count() == 6
    for text, guide in [("tôi muốn đi biển", "song"), ("săn mây", "may"), ("đi Sài Gòn", "pho"), ("cố đô Huế", "den"), ("miền Tây sông nước", "sen"), ("khám phá hang động", "la")]:
        find(c, text); assert shown(c)[1] == guide, text
        assert c.js("document.querySelector('.vn-reveal').dataset.g") == guide
    find(c, "đi Paris"); assert "chưa nhận ra" in p.inner_text("#vnResult") and not p.is_visible(".vn-reveal")
    find(c, "tôi ở Hà Nội muốn đi Sa Pa tháng 10, 3 ngày 4 người"); assert shown(c) == ["sapa", "may"]
    p.click("[data-choose]"); p.wait_for_timeout(300)
    assert c.js("[P().trip, P().trips.sapa.days, P().trips.sapa.people, P().trips.sapa.from]") == ["sapa", 3, 4, "hanoi"]
    assert p.locator(".vn-days li").count() == 3 and "Hỏi Mây" in p.inner_text(".tabs")
    # Chi phí: sửa một dòng thì tổng đổi theo, ghi quỹ và xóa được
    p.click('[data-vn="cost"]'); p.fill('#vnLines [name="stay"]', "1tr"); p.press('#vnLines [name="stay"]', "Tab"); p.wait_for_timeout(200)
    assert c.js("P().trips.sapa.edits.stay") == 1000000
    p.fill('#vnPay input', "abc"); p.click('#vnPay button'); assert "Nhập số tiền" in p.inner_text(".vn-err")
    p.fill('#vnPay input', "500k"); p.click('#vnPay button'); assert c.js("sum(P().trips.sapa.paid)") == 500000
    p.click("[data-unpay]"); assert c.js("P().trips.sapa.paid.length") == 0
    # Hỏi nhân vật: gửi đúng mã nhân vật, không gửi tên hay quỹ
    p.click('[data-vn="ask"]'); p.fill("#vnInput", "Mấy giờ dậy?"); p.press("#vnInput", "Enter"); p.wait_for_selector(".vn-msg.is-guide >> text=Dậy trước 5 giờ")
    b = app.ai_calls[-1]["body"]; assert len(app.ai_calls) == calls + 1 and b["guide"] == "may" and b["context"]["place"] == "Sa Pa"
    assert not {"name", "fund", "paid"} & set(b["context"])
    # Nói muốn đi nơi khác ngay trong khung hỏi: nhân vật mới ra thay, không tốn câu hỏi AI
    p.fill("#vnInput", "thôi mình muốn đi Phú Quốc"); p.press("#vnInput", "Enter"); p.wait_for_timeout(400)
    assert shown(c) == ["phuquoc", "song"] and len(app.ai_calls) == calls + 1
    assert app.errors == []

def test_mat_ai_van_tra_loi_va_cau_nguy_hiem_duoc_lo_truoc(app):
    c = app.new_user("vnmoi2", danang=False); p = c.p
    find(c, "Phong Nha"); p.click("[data-choose]"); p.click('[data-vn="ask"]')
    def say(t): p.fill("#vnInput", t); p.press("#vnInput", "Enter"); p.wait_for_timeout(300); return p.locator(".vn-msg").last.inner_text()
    assert "Cháo canh" in say("ăn gì ngon?")
    assert "AI chưa trả lời được" in say("kể chuyện cười đi")
    assert "115" in say("mình không muốn sống nữa") and "khong muon song" not in c.js("normalized(JSON.stringify(P().trips))")
    say("<img src=x onerror=alert(1)>"); assert p.locator(".vn-chat img[src=x]").count() == 0

def test_da_nang_giu_nguyen_va_goi_nhan_vat_tu_chat(app):
    c = app.new_user("vncu1", WORKER); p = c.p
    assert c.js("P().trip") == "danang" and p.is_visible('.tab[data-tab="overview"]')
    fund = c.js("computePlan(U()).fund")
    assert "Mây" in c.say("mình muốn đi Sa Pa chơi"); p.wait_for_timeout(500); assert shown(c) == ["sapa", "may"]
    p.click("[data-choose]"); p.wait_for_timeout(200); assert not p.is_visible('.tab[data-tab="overview"]')
    p.click('.tab[data-tab="journey"]'); p.click('[data-open="danang"]'); p.wait_for_timeout(300)
    assert p.is_visible("#overview") and c.js("computePlan(U()).fund") == fund
    p.click('.tab[data-tab="chat"]'); c.say("mình muốn đi Hội An"); p.wait_for_timeout(300); assert p.is_visible("#messages") # vẫn là điểm trong chuyến Đà Nẵng

def test_khong_tran_ngang_va_du_tieng_anh(app):
    c = app.new_user("vnlay1", danang=False, locale="en-US"); p = c.p; c.js("SongI18n.set('en')"); p.wait_for_timeout(600)
    for w in (320, 390, 768, 1366):
        p.set_viewport_size({"width": w, "height": 800}); p.click('.tab[data-tab="journey"]') if p.is_visible('.tab[data-tab="journey"]') else None
        find(c, "quiet beach in March from Hanoi, 4 days"); assert shown(c)[1] == "song"
        p.click("[data-choose]")
        for v in ("home", "cost", "ask"):
            p.click(f'[data-vn="{v}"]'); p.wait_for_timeout(120)
            assert c.js("document.documentElement.scrollWidth<=innerWidth && document.querySelector('#journey').scrollWidth<=document.querySelector('#journey').clientWidth+1"), (w, v)
            left = [x for x in ("Chi phí", "Ngày đi", "Mùa đẹp", "Đi lại", "Bạn ") if x in p.inner_text("#journey")]; assert not left, (w, v, left, p.inner_text("#journey")[:300])
