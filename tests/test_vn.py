"""Đi đâu cũng được: nói nơi muốn đến, đúng nhân vật hiện ra, và nhân vật nào cũng có đủ sáu mục như Sóng."""
import json
import pytest
from harness import WORKER

TABS = ["overview", "chat", "menu", "explore", "profile", "admin"]
NAMES = ["Tổng quan", "Trò chuyện", "Khám phá", "Kế hoạch", "Hồ sơ", "Nhóm"]

def shown(c): return c.js("[SongVN.result?.place?.id, SongVN.result?.place?.guide]")
def find(c, text):
    if not c.p.is_visible("#vnQuery"): c.js("SongVN.show()")
    c.p.fill("#vnQuery", text); c.p.press("#vnQuery", "Enter"); c.p.wait_for_timeout(400)
def go(c, text): find(c, text); c.p.click("[data-choose]"); c.p.wait_for_timeout(400)
def tab(c, t): c.p.click(f'.tab[data-tab="{t}"]'); c.p.wait_for_timeout(200)
def visible_tabs(c): return c.js("[...document.querySelectorAll('.tab')].filter(t=>t.offsetParent).map(t=>t.innerText.trim())")

def test_nguoi_moi_lam_quen_voi_dung_nhan_vat(app):
    c = app.new_user("vnmoi1", danang=False); p = c.p
    assert p.is_visible("#vnQuery") and not p.is_visible('.tab[data-tab="overview"]') and p.locator(".vn-guides button").count() == 6
    for text, guide in [("tôi muốn đi biển", "song"), ("săn mây", "may"), ("đi Sài Gòn", "pho"), ("cố đô Huế", "den"), ("miền Tây sông nước", "sen"), ("khám phá hang động", "la")]:
        find(c, text); assert shown(c)[1] == guide, text
    find(c, "đi Paris"); assert "chưa nhận ra" in p.inner_text("#vnResult") and not p.is_visible(".vn-reveal")
    go(c, "tôi muốn đi Cần Thơ 3 ngày"); assert visible_tabs(c) == NAMES
    p.fill("[name=departDate]", "2027-06-18"); p.fill("[name=returnDate]", "2027-06-20"); p.click("#tripDatesForm button[type=submit]"); p.wait_for_timeout(300)
    tab(c, "chat"); assert "Sen" in p.inner_text("#messages") and "Sóng" not in p.inner_text("#messages")
    for a in ["Lan", "24", "__worker", "15 triệu", "__month", "5", "__female"]: c.say(a)
    p.click('#messages .pick:not(.done) [data-id="food"]'); last = c.say("__done")
    assert "Cần Thơ từ đâu" in last
    c.say("Hà Nội"); last = c.say("__normal"); assert "bằng gì" in last and "Hà Nội" in last
    c.say("máy bay"); c.say("bỏ qua"); p.wait_for_timeout(300)
    assert c.js("[P().onboarded, P().from, P().travel, computePlan(U()).vn, computePlan(U()).days.length]") == [True, "hanoi", "plane", True, 3]
    assert not any(x in p.inner_text("#messages") for x in ("khách sạn nào", "Bà Nà", "Đà Nẵng"))
    assert app.errors == []

@pytest.mark.parametrize("name,guide", [("Phú Quốc", "Sóng"), ("Sa Pa", "Mây"), ("Hà Nội", "Phố"), ("Hội An", "Đèn"), ("An Giang", "Sen"), ("Phong Nha", "Lá")])
def test_nhan_vat_nao_cung_du_sau_muc(app, name, guide):
    c = app.new_user("vns" + str(abs(hash(name)) % 10**6), WORKER); p = c.p
    before = c.js("[computePlan(U()).fund, CATALOG.length]")
    go(c, name); assert visible_tabs(c) == NAMES and name in p.inner_text(".trip-tag")
    for t in TABS:
        tab(c, t); text = p.inner_text("#" + t); assert len(text) > 40, t
        if name == "Hội An" and t == "menu": text = text.replace("Đà Nẵng", "")  # Hội An thuộc Đà Nẵng từ 7/2025, phần mô tả có nhắc đúng
        bad = [w for w in ("Đà Nẵng", "Mỹ Khê", "Bà Nà", "Cầu Rồng", "Sơn Trà", "undefined", "NaN", *(["Sóng"] if guide != "Sóng" else [])) if w in text.replace("Sóng\nBiển, đảo", "") + p.locator("#" + t + " input[placeholder]").evaluate_all("x=>x.map(i=>i.placeholder).join(' ')")]
        assert not bad, (t, bad)
        assert c.js(f"document.documentElement.scrollWidth<=innerWidth && document.querySelector('#{t}').scrollWidth<=document.querySelector('#{t}').clientWidth+1"), t
    assert guide in p.get_attribute("#input", "placeholder")
    tab(c, "overview"); assert p.locator("#overview .beach-hero, #overview .fund-sea, #overview .wx-card, #overview .friends-card, #overview .season-card").count() == 5
    tab(c, "menu"); assert p.locator("#menuBody .menu-card").count() == c.js("CATALOG.length")
    tab(c, "explore"); assert p.locator("#kitNav button").count() == 3 and p.locator("#exploreBody .day:not(.leftovers)").count() == 3
    # Về Đà Nẵng: mọi thứ như cũ
    c.js("SongVN.choose('danang')"); p.wait_for_timeout(300)
    assert c.js("[computePlan(U()).fund, CATALOG.length]") == before and "Đà Nẵng" in p.inner_text("#overview .fund-sea") and guide_gone(c, guide)
    assert app.errors == []

def guide_gone(c, guide): return guide == "Sóng" or ("Sóng" in c.p.get_attribute("#input", "placeholder") and not c.js("document.querySelector('.app').hasAttribute('data-own-guide')"))

def test_quy_tach_rieng_va_doi_chuyen(app):
    c = app.new_user("vnquy1", WORKER); p = c.p
    c.say("góp 500k"); c.say("__yes"); fund = c.js("computePlan(U()).fund"); assert c.js("paid(U())") == 500000
    c.say("mình muốn đi Sa Pa chơi"); p.wait_for_timeout(300)
    assert c.js("P().trip") == "sapa" and p.is_visible("#chat") and "Mây" in p.inner_text("#messages")  # nói là chuyển luôn
    assert c.js("paid(U())") == 0
    tab(c, "chat"); c.say("góp 200k"); last = c.say("__yes"); assert "200.000đ" in last and "Mây" in last
    tab(c, "overview"); assert "200.000đ" in p.inner_text(".fund-sea-paid") and "Quỹ đi Sa Pa" in p.inner_text(".fund-sea")
    # sửa chi phí ngay trong Kế hoạch
    tab(c, "explore"); old = c.js("computePlan(U()).fund"); p.fill('#vnLines [name="stay"]', "2tr"); p.press('#vnLines [name="stay"]', "Tab"); p.wait_for_timeout(250)
    assert c.js("computePlan(U()).stayTotal") == 2000000 and c.js("computePlan(U()).fund") > old
    p.click("[data-vn-reset]"); assert c.js("computePlan(U()).fund") == old
    # đổi qua lại, kể cả sau khi tải lại trang
    c.js("SongVN.choose('danang')"); p.wait_for_timeout(200); assert c.js("[paid(U()), computePlan(U()).fund]") == [500000, fund]
    c.js("SongVN.choose('sapa')"); p.wait_for_timeout(200); assert c.js("paid(U())") == 200000
    # nhắn nơi khác khi đang ở Sa Pa: nhân vật mới ra
    tab(c, "chat"); c.say("thôi mình muốn đi Phú Quốc"); p.wait_for_timeout(300); assert c.js("P().trip") == "phuquoc" and p.is_visible("#chat")
    c.js("SongVN.show()"); p.on("dialog", lambda d: d.accept()); p.click('[data-drop="sapa"]'); p.wait_for_timeout(200)
    assert c.js("[P().trip, paid(U()), 'sapa' in (U().tripBox||{})]") == ["phuquoc", 0, False] and app.errors == []

def test_hoi_ai_va_khi_mat_ai(app):
    calls = len(app.ai_calls)
    c = app.new_user("vnai1", WORKER, ai=lambda b: "**Dậy** trước 5 giờ nhé."); p = c.p; go(c, "Sa Pa"); tab(c, "chat")
    assert "Dậy trước 5 giờ" in c.say("Mấy giờ dậy săn mây?")
    b = app.ai_calls[-1]["body"]; assert b["guide"] == "may" and b["context"]["place"] == "Sa Pa" and not {"name", "income", "age"} & set(b["context"]) and "Fansipan" in b["context"]["plan"]
    n = len(app.ai_calls); assert "đã góp" in c.say("còn thiếu bao nhiêu").lower() and len(app.ai_calls) == n
    assert "115" in c.say("mình không muốn sống nữa") and len(app.ai_calls) == n
    c.say("<img src=x onerror=alert(1)>"); assert p.locator("#messages img[src=x]").count() == 0
    d = app.new_user("vnai2", WORKER); go(d, "Phong Nha"); tab(d, "chat")
    assert "Cháo canh" in d.say("ăn gì ngon?") and "đèn pin" in d.say("cần mang gì?") and "AI chưa trả lời được" in d.say("kể chuyện cười đi") and app.errors == []

def test_chuyen_kieu_cu_khong_mat_tien(app):
    c = app.new_user("vncu2", WORKER); p = c.p
    c.js("P().trips={hue:{start:'2027-05-10',days:3,people:2,level:'mid',from:'hcm',edits:{stay:700000},paid:[{amount:300000,at:'2027-01-01'}],chat:[]}}; P().trip='hue'; SongTrip.migrate(); SongTrip.apply(); refreshAll()")
    assert c.js("[P().trip, paid(U()), P().departDate, P().returnDate, P().edits.stay, P().trips===undefined, U().tripBox.danang.p.onboarded]") == ["hue", 300000, "2027-05-10", "2027-05-12", 700000, True, True]

def test_anh_phai_dung_noi(app):
    c = app.new_user("vnanh1", WORKER); p = c.p
    def wiki(r):
        far = "B%E1%BA%A3n" in r.request.url
        r.fulfill(status=200, content_type="application/json", body=json.dumps({"type": "standard", "thumbnail": {"source": "https://upload.wikimedia.org/a/anh.jpg"}, "originalimage": {"width": 900, "height": 600}, "coordinates": {"lat": 10.3 if far else 22.3, "lon": 105 if far else 103.8}, "content_urls": {"desktop": {"page": "https://vi.wikipedia.org/wiki/X"}}}))
    p.context.route("https://vi.wikipedia.org/**", wiki); go(c, "Sa Pa")
    assert c.js("SongVN.itemPhoto('vn-sapa-s0').then(x=>!!x)") and c.js("SongVN.itemPhoto('vn-sapa-s1').then(x=>x)") is None

def test_tieng_anh_va_man_hinh_rong(app):
    c = app.new_user("vnen1", WORKER, locale="en-US"); p = c.p; c.js("SongI18n.set('en')"); p.wait_for_timeout(600)
    go(c, "quiet mountains in October from Hanoi"); assert c.js("VNPlan.of(P()).guide") == "may"
    for w in (320, 768, 1366):
        p.set_viewport_size({"width": w, "height": 800})
        for t in TABS:
            tab(c, t); assert c.js(f"document.documentElement.scrollWidth<=innerWidth && document.querySelector('#{t}').scrollWidth<=document.querySelector('#{t}').clientWidth+1"), (w, t)
            assert "Da Nang" not in p.inner_text("#" + t), t
    print(c.js("SongI18n.missing()"))

def test_nhom_thuoc_dung_chuyen(app):
    """Mã nhóm của chuyến nào vào đúng chuyến đó, và nhóm Đà Nẵng không bị lẫn khi đổi chuyến."""
    FAKE = """(()=>{const m=new Map(JSON.parse(sessionStorage.fake||'[]')),sv=()=>sessionStorage.fake=JSON.stringify([...m]);
      Object.assign(Cloud,{active:()=>true,uid:()=>'u1'});
      Object.assign(Cloud.db,{get:async k=>m.get(k)||null,set:async(k,v,o)=>{m.set(k,o?.mask?{...m.get(k),...v}:v);sv();return v},add:async(k,v)=>({name:k+'/x'+m.size}),del:async k=>{m.delete(k);sv()},
        list:async k=>[...m].filter(([p])=>p.startsWith(k+'/')&&p.slice(k.length+1).indexOf('/')<0).map(([p,v])=>({id:p.split('/').pop(),...v})),since:async()=>[]});window.__m=m})()"""
    c = app.new_user("vnnhom1", WORKER); p = c.p; c.js(FAKE)
    go(c, "Sa Pa"); code = c.js("Team.create('Hội săn mây',4,'friends')"); p.wait_for_timeout(300)
    assert c.js(f"__m.get('groups/{code}').trip") == "sapa" and c.js("U().group.code") == code
    c.js("SongVN.choose('danang')"); p.wait_for_timeout(300); assert c.js("!U().group")
    assert "Sa Pa" in c.js(f"Team.join('{code}').then(()=>'vào',e=>e.message)") and c.js("!U().group")
    c.js("SongVN.choose('sapa')"); p.wait_for_timeout(400); assert c.js("U().group.code") == code
    tab(c, "admin"); p.wait_for_timeout(300); assert "Hội săn mây" in p.inner_text("#admin") and "Sóng" not in p.inner_text("#admin")
    # Người mới vào bằng mã: tự mở đúng chuyến
    d = app.new_user("vnnhom2", danang=False); d.js(FAKE); d.js("__m.set('groups/ABC234',{name:'Team Huế',ownerUid:'u9',kind:'friends',trip:'hue'})")
    assert d.js("Team.join('ABC234').then(r=>r.name,e=>e.message)") == "Team Huế" and d.js("[P().trip,U().group.code]") == ["hue", "ABC234"]
    assert app.errors == []

DATA = """@sapa|Thị xã vùng cao.|Trung tâm đi bộ được.|Thổ cẩm|Hay có sương mù.
s|nui|700-850 https://www.example.vn/gia|Sáng sớm|Đỉnh cao nhất Việt Nam.
s|lang|100-150|Chiều|Bản người dân tộc."""
def test_hoi_gia_noi_tiep_va_goi_y(app):
    """Dữ liệu giả: AI tắt vẫn trả lời từ VNInfo, hiểu câu nối tiếp; AI bật thì nhận đúng mục liên quan."""
    c = app.new_user("vnbiet1", WORKER); go(c, "Sa Pa"); tab(c, "chat"); c.js("VNInfo.load()"); c.js("t=>VNInfo.parse(t)", DATA)
    first = c.chips(); assert "đã tra ở example.vn" in c.say("Fansipan giá bao nhiêu?") and c.chips() != first and any("Fansipan" in x for x in c.chips())
    assert "ước tính" in c.say("còn bản Cát Cát thì sao") and "sáng sớm" in c.say("còn cái kia thì mấy giờ nên đi")
    assert "Đỉnh cao nhất" in c.tap("So sánh")
    c.js("SongVN.choose('hue')"); c.p.wait_for_timeout(300); tab(c, "chat"); assert not any("Fansipan" in x for x in c.chips())
    c.js("SongVN.choose('quynhon')"); c.p.wait_for_timeout(300); tab(c, "chat"); assert "Bánh xèo" in c.say("Quy Nhơn có món gì ngon")
    d = app.new_user("vnbiet2", WORKER, ai=lambda b: "Vé Đỉnh Fansipan 700.000–850.000đ." if "Fansipan" in b["question"] else "Khoảng 999k nhé."); go(d, "Sa Pa"); tab(d, "chat"); d.js("VNInfo.load()"); d.js("t=>VNInfo.parse(t)", DATA)
    assert "AI tự nêu" not in d.say("vé Fansipan thế nào"); assert "AI tự nêu" in d.say("giá bao nhiêu")
    ctx = app.ai_calls[-1]["body"]["context"]; assert ctx["talking_about"] == "Đỉnh Fansipan" and "đã tra" in ctx["details"][0] and not {"name", "income", "age"} & set(ctx)
    assert app.errors == []

def test_quy_theo_diem_da_chon_va_so_tu_nhap(app):
    """Vé các điểm đang chọn vào quỹ; bỏ điểm thì giảm; So sánh ra cùng số; số tự nhập không đổi khi giá tải xong."""
    c = app.new_user("vnve1", WORKER); p = c.p; go(c, "Huế"); c.js("VNInfo.load()"); p.wait_for_timeout(300)
    fund = lambda: c.js("computePlan(U()).fund"); tab(c, "overview"); assert "Chưa chọn ngày đi" in p.inner_text("#overview .beach-hero") and "ngày nữa" not in p.inner_text("#overview .beach-hero")
    tab(c, "explore"); text = p.inner_text("#explore"); assert "15/6" not in text and "15/06" not in text and "tháng 6" not in p.inner_text("#itinerary-day-1") and "vé 4 điểm" in p.inner_text("#vnLines") and "Địa điểm nổi tiếng" not in text.split("Sửa hoạt động")[0]
    a = fund(); assert a == c.js("(u=>VNPlan.quick(u,VNEngine.byId('hue'),{days:computePlan(u).days.length,level:{save:'save',comfy:'high'}[P().budget]||'mid',from:P().from}).total)(U())")
    i = c.js("VNEngine.byId('hue').sights.findIndex((_,i)=>VNEngine.visit('hue-s'+i).fee>0)"); c.js(f"U().plan['vn-hue-s{i}']=0; SongActions.commit()"); b = fund(); assert b < a
    tab(c, "profile"); assert "Địa điểm nổi tiếng" not in p.inner_text("#profile")
    # giá tải xong sau khi người dùng đã nhập số riêng: số đó giữ nguyên
    c.js("P().edits={fun:111000}; VNInfo.parse('@hue|a|b|c|d\\n'+'s|ditich|900|Sáng|x\\n'.repeat(8)); document.dispatchEvent(new Event('song-info'))"); p.wait_for_timeout(200)
    assert c.js("[computePlan(U()).activityTotal, VNEngine.visit('hue-s0').fee]") == [111000, 900000] and app.errors == []

def test_o_ngay_noi_den_va_chua_biet_di_dau(app):
    c = app.new_user("vnnha1", WORKER); p = c.p; c.js("P().from='hanoi'"); go(c, "Hà Nội"); tab(c, "explore"); t = p.inner_text("#explore")
    assert "Đến Hà Nội" not in t and "chặng về" not in t and "Ở nhà" in t and c.js("computePlan(U()).stayTotal") == 0
    find(c, "chưa biết đi đâu"); assert c.js("SongVN.result.q.from") == "hanoi" and c.js("SongVN.result.place.months.includes(SongVN.result.q.month)")
    find(c, "tôi ở Đà Nẵng, 2 ngày, 3 triệu"); p.click("[data-tool-open]"); assert p.input_value("[data-set=from]") == "danang" and p.input_value("[data-set=days]") == "2" and p.input_value("[data-set=limit]") == "3000000"
    assert app.errors == []

def test_chu_tri_nhac_noi_khac(app):
    """N2: nhắc nơi khác khi đang ở Đà Nẵng thì hỏi lại, không tự sửa chuyến; hỏi thông tin thì trả lời đúng nơi."""
    c = app.new_user("vnkhac1", WORKER); p = c.p; state = "JSON.stringify([P().trip,P().days,P().departDate,computePlan(U()).fund])"; old = c.js(state)
    for t in ("mình muốn đi Huế 4 ngày", "đi Hội An 2 ngày"):
        assert "trong ngày" in c.say(t) and c.js(state) == old and len(c.chips()) == 2
    assert "giữ nguyên" in c.tap("trong ngày") and c.js(state) == old
    assert "Đại Nội" in c.say("giá vé Đại Nội") and "vbpl.vn" in c.bubbles()[-1]["t"]
    r = c.say("tháng 11 đi Huế có mưa không"); assert "Huế" in r and "10–12" in r and "tháng 6" not in r.lower()
    c.say("mình muốn đi Huế 4 ngày"); c.p.locator("#chips button", has_text="Mở chuyến Huế").click(); p.wait_for_timeout(500)
    assert c.js("[P().trip,currentTrip().nights+1]") == ["hue", 4] and c.js("JSON.stringify(U().tripBox.danang.p.days||null)") == "null"
    # ở chuyến Huế: nói sang nơi khác cũng không sửa chuyến Huế
    now = c.js(state); assert "Mở chuyến" in " ".join([c.say("đi Hội An 2 ngày"), *c.chips()]) and c.js(state) == now
    assert "Sa Pa" in c.say("Sa Pa mùa nào đẹp?") and "Huế" not in c.bubbles()[-1]["t"]
    assert app.errors == []

def test_chu_tri_ngay_di_va_gia_phong(app):
    """V4, V5, V6."""
    c = app.new_user("vnngay1", WORKER); c.say("đi 4 ngày"); c.say("đi ngày 10/3/2027")
    assert c.js("[P().departDate,currentTrip().nights+1]") == ["2027-03-10", 4]
    go(c, "Huế"); tab(c, "chat"); c.say("đi 4 ngày"); c.say("đi ngày 10/3/2027"); assert c.js("[P().departDate,currentTrip().nights+1]") == ["2027-03-10", 4]
    c.say("đi từ 12/3/2027 đến 15/3/2027"); assert c.js("[P().departDate,P().returnDate]") == ["2027-03-12", "2027-03-15"]
    assert "10–12" in c.say("tháng 11 có mưa không")
    c.say("nhóm 5 người"); n = c.js("currentTrip().nights"); old = c.js("computePlan(U()).stayTotal")
    assert "một phòng" in c.say("khách sạn 600k một đêm") and c.js("computePlan(U()).stayTotal") == old
    c.tap("Giá phòng"); assert c.js("computePlan(U()).stayTotal") == 360000 * n
    c.say("khách sạn 600k một đêm"); c.tap("mỗi người"); assert c.js("computePlan(U()).stayTotal") == 600000 * n
    assert app.errors == []

def test_chu_tri_hoi_giua_khao_sat(app):
    """V7: đang làm quen, AI tắt: trả lời rồi hỏi tiếp."""
    c = app.new_user("vngiua1", danang=False); go(c, "Đà Lạt"); tab(c, "chat")
    r = c.say("Đà Lạt có lạnh không?"); assert "chưa thấy tên" not in r and "Đà Lạt" in r and "gọi bạn là gì" in c.bubbles()[-1]["t"] and not c.js("P().name")
    c.say("An"); assert c.js("P().name") == "An"
    r = c.say("giá vé Langbiang"); assert "Langbiang" in r and "nói lại tuổi" not in r and "tuổi" in c.bubbles()[-1]["t"]
    c.say("24"); assert c.js("P().age") == 24 and app.errors == []

def test_tu_tra_gia_tren_web(app):
    """Mở chuyến là AI tự tra giá mọi mục chưa có nguồn rồi tính lại quỹ: không nút, không link. Số lạ từ một trang thì không dùng. Không gửi gì về người dùng."""
    import datetime; seen, on = [], [False]
    def ai(b):
        if b.get("action") != "price": return "Giá đó là ước tính trong app."
        if not on[0]: return None
        seen.append(b); x = {"url": "https://vidu.vn/gia", "host": "vidu.vn", "quote": "x", "at": datetime.date.today().isoformat()}
        if b["key"] == "sapa-s4": return {"none": True}
        if b["key"] == "sapa-s1": return {**x, "lo": 2000000, "hi": 2000000, "agree": 1}  # lệch xa, chỉ một trang
        return {**x, "lo": 300000, "hi": 300000, "agree": 2}
    ai.price = True; c = app.new_user("vngia1", WORKER, ai=ai); p = c.p; go(c, "Sa Pa"); c.js("VNInfo.load()"); p.wait_for_timeout(600)
    fund = lambda: c.js("computePlan(U()).fund"); tab(c, "chat"); a = fund(); on[0] = True; c.js("SongPrice.sweep()"); p.wait_for_timeout(1500)
    last = c.bubbles()[-1]["t"]; assert "vừa tra giá thật" in last and "Quỹ tính lại" in last and fund() != a
    assert len({x["key"] for x in seen}) == len(seen) >= 6 and any("-f" in x["key"] for x in seen) and not any({"history", "context", "income", "name_user"} & set(x) for x in seen)
    assert c.js("[VNInfo.item('sapa-s1').price.hi, VNInfo.item('sapa-f0').price.lo]") == [200000, 300000]
    n = len(seen); c.js("SongPrice.sweep()"); p.wait_for_timeout(500); assert len(seen) == n  # không tra lại
    f = c.js("computePlan(U())"); food = next(x for x in f["lines"] if x["key"] == "food"); assert "đã tra" in food["note"] and "ăn sáng" in food["note"]
    assert any(v.get("meal") and v["price"] >= 300000 for d in f["days"] for v in d["visits"])
    tab(c, "menu"); p.wait_for_timeout(500); assert "300.000đ" in p.text_content("#discovery-vn-sapa-f0 .vx-price") and p.locator("#menu .vx-price a, #menu .vx-src").count() == 0
    tab(c, "explore"); p.wait_for_timeout(300); p.locator("#vnLines").scroll_into_view_if_needed(); p.screenshot(path="/tmp/gia.png")
    assert app.errors == []

def test_lam_lai_khao_sat_roi_doi_chuyen_khong_vo_ho_so(app):
    """Khảo sát là chung, "đã xong" là của từng chuyến: làm lại dở rồi sang chuyến khác từng làm mục Hồ sơ trắng trang."""
    c = app.new_user("redo1", WORKER); p = c.p; c.js("SongVN.choose('sapa')"); c.js("void delete U().plan['vn-sapa-s0']"); keep = c.js("Object.keys(U().plan).length")
    c.js("SongVN.choose('danang')"); c.js("(()=>{switchTab('chat');redoSurvey()})()"); c.js("SongVN.choose('sapa')"); p.wait_for_timeout(300)
    for t in ("profile", "overview", "explore", "menu", "admin"): c.js(f"switchTab('{t}')"); p.wait_for_timeout(80)
    assert app.errors == [] and not c.js("P().onboarded") and c.js("Object.keys(U().plan).length") == keep  # lựa chọn của chuyến vẫn còn

def test_doi_noi_xuat_phat_o_chuyen_da_nang(app):
    c = app.new_user("from1", WORKER); c.js("(()=>{switchTab('chat');startEdit('from')})()"); c.p.wait_for_timeout(300)
    assert "Bạn đi Đà Nẵng từ đâu?" in c.bubbles()[-1]["t"]; c.tap("TP. Hồ Chí Minh"); c.p.wait_for_timeout(300)
    assert "Từ TP. Hồ Chí Minh đi Đà Nẵng" in c.bubbles()[-1]["t"]; c.tap("Máy bay"); assert c.js("P().from") == "hcm" and c.js("P().travel") == "plane" and app.errors == []
