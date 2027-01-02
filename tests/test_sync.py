"""Dữ liệu luôn khớp: giữa sáu mục, giữa các chuyến, giữa hai máy cùng tài khoản (kể cả mất mạng), giữa thành viên và trưởng nhóm, và hồ sơ cũ."""
import json, re, time
import pytest
from harness import WORKER, Chat
from mock_firebase import DOCS, LOG, USERS, handler
from test_vn import TABS, tab

GOOGLE = re.compile(r"https://(identitytoolkit|securetoken|firestore)\.googleapis\.com/.*")
NOW = "new Date().toISOString()"

def second(app, alias, password="matkhau123", init=None):
    """Máy thứ hai: trình duyệt riêng, đăng nhập cùng tài khoản."""
    c = app.browser.new_context(viewport={"width": 390, "height": 844}, locale="vi-VN")
    c.route("https://*.workers.dev/**", lambda r: r.fulfill(status=503, headers={"access-control-allow-origin": "*"}, body="{}"))
    c.route(GOOGLE, handler)
    c.route(re.compile(r"https://(fonts|www\.tiktok|.*wikipedia|.*wikimedia|api\.open-meteo).*"), lambda r: r.fulfill(status=404, body=""))
    c.add_init_script("window.__songFast = true")
    if init: c.add_init_script(init)
    app.contexts.append(c)
    p = c.new_page(); p.on("pageerror", lambda e: app.errors.append(str(e))); p.on("dialog", lambda d: d.accept())
    p.goto(app.url); p.wait_for_timeout(900); login(p, alias, password)
    return Chat(p)

def login(p, alias, password):
    p.click('.auth-tab[data-mode="open"]')
    for _ in range(5):
        p.fill("#alias", alias); p.fill("#password", password); p.wait_for_timeout(200)
        if p.evaluate("document.querySelector('#alias').value+document.querySelector('#password').value") == alias + password: break
    p.click("#openProfile");
    for _ in range(100):
        if p.evaluate("document.getElementById('auth').hidden"): break
        p.wait_for_timeout(200)
    else: raise AssertionError(p.inner_text("#authError"))
    p.wait_for_timeout(500)

def offline(c): c.p.context.route(GOOGLE, lambda r: r.abort())
def online(c):
    """Có mạng lại: trình duyệt tự phát sự kiện online, không gọi thẳng hàm đồng bộ."""
    c.p.context.unroute(GOOGLE); c.p.context.route(GOOGLE, handler); c.js("dispatchEvent(new Event('online'))")
def sync(*cs):
    for c in cs: assert c.js("syncNow()"), c.p.inner_text("#cloudStatus")
def pay(c, n): c.js(f"U().contributions.push({{amount:{n},date:{NOW}}});saveDb()"); c.p.wait_for_timeout(30)
def amounts(c): return sorted(c.js("U().contributions.map(x=>x.amount)"))
def same(a, b): assert a.js("SongMerge.signature(db)") == b.js("SongMerge.signature(db)")
PAGES = {}
@pytest.fixture(autouse=True)
def _pages(app): PAGES["app"] = app
def until(f, t=12):
    """Chờ tới khi đúng. Phải chờ qua Playwright (không time.sleep) thì máy chủ giả mới trả lời được."""
    end = time.time() + t
    while time.time() < end:
        if f(): return
        next(p for c in PAGES["app"].contexts for p in c.pages).wait_for_timeout(200)
    assert f()
def pair(app, alias):
    app.drop_old(0); a = app.new_user(alias, WORKER)
    a.js("P().departDate='2027-06-18';P().returnDate='2027-06-20';SongActions.commit()"); sync(a)
    b = second(app, alias); sync(b); same(a, b); return a, b

# ---------- 1. Sáu mục của một chuyến ----------
def six(c):
    """Cùng một bộ số phải hiện ở Tổng quan, Kế hoạch, Hồ sơ, Khám phá, Trò chuyện và bản gửi lên nhóm."""
    p = c.p; fund, paid = c.js("[fmt(computePlan(U()).fund),fmt(paid(U()))]")
    for t, sel in (("overview", ".fund-sea-total"), ("explore", ".sticky-total"), ("profile", ".trip-budget-totals")):
        tab(c, t); assert fund in p.inner_text(f"#{t} {sel}"), (t, fund)
    tab(c, "overview"); assert paid in p.inner_text("#overview .fund-sea"), paid
    tab(c, "explore"); assert p.locator("#exploreBody .day:not(.leftovers)").count() == c.js("currentTrip().nights+1")
    tab(c, "admin"); share = p.inner_text("#admin .my-share"); assert fund in share and (paid == "0đ" or paid in share), (fund, paid, share)
    tab(c, "chat"); assert fund in c.say("chi phí")

@pytest.mark.parametrize("trip", ["danang", "sapa"])
def test_sau_muc_khop_sau_moi_lan_sua(app, trip):
    app.drop_old(0); c = app.new_user("six" + trip, WORKER); p = c.p; c.js(f"SongVN.choose('{trip}')"); p.wait_for_timeout(200)
    c.js("Team.create('Nhóm sáu mục',3,'friends').then(()=>Team.load())"); uid = c.js("Cloud.uid()"); code = c.js("U().group.code")
    member = lambda: {k: int(DOCS[f"groups/{code}/members/{uid}"][k]["integerValue"]) for k in ("paid", "fund")}
    def check(): six(c); until(lambda: member() == c.js("({paid:paid(U()),fund:computePlan(U()).fund})"))
    tab(c, "overview"); c.js("document.querySelector('[data-toggle-trip-dates]').click()") if not p.is_visible("[name=departDate]") else None
    p.fill("[name=departDate]", "2027-06-18"); p.fill("[name=returnDate]", "2027-06-21"); p.click("#tripDatesForm button[type=submit]"); check()
    tab(c, "chat"); c.say("góp 300k"); c.say("__yes"); check()
    if trip == "sapa":
        tab(c, "explore"); p.fill("#vnLines [name=stay]", "900000"); p.press("#vnLines [name=stay]", "Tab"); assert c.js("computePlan(U()).stayTotal") == 900000; check()
        tab(c, "chat"); c.say("bỏ Bản Cát Cát"); tab(c, "explore"); assert "Bản Cát Cát" not in p.inner_text("#exploreBody .plan-summary"); check()
    else:
        was = c.js("computePlan(U()).fund"); c.js("U().plan.cham=1;U().plan.thantai=1;SongActions.commit()"); assert c.js("computePlan(U()).fund") != was; check()
        c.js("delete U().plan.cham;SongActions.commit()"); check()

# ---------- 2. Giữa các chuyến ----------
def test_doi_chuyen_khong_lan_du_lieu(app):
    app.drop_old(0); c = app.new_user("mixtrip", WORKER); p = c.p
    pay(c, 111000); c.js("U().expenses=[{label:'vé',amount:5000,date:new Date().toISOString()}];U().votes=['dragon'];P().kit={done:{x:1},own:[{id:'k1',t:'ô'}]};saveDb()")
    c.js("Team.create('Nhóm biển',4,'friends')"); dn = c.js("JSON.stringify(SongMerge.signature(db))")
    c.js("SongVN.choose('sapa')"); pay(c, 222000); c.js("P().departDate='2027-09-01';P().returnDate='2027-09-03';SongActions.commit()"); tab(c, "chat"); c.say("cần mang gì?")
    assert c.js("[paid(U()),U().expenses,U().group,U().votes,P().kit,U().role]") == [222000, None, None, None, None, "member"]
    assert "111.000" not in p.inner_text("#messages") and c.js("document.querySelector('.app').dataset.g") == "may"
    c.js("Team.create('Nhóm núi',2,'friends')"); assert c.js("U().role") == "admin"
    c.js("SongVN.choose('hue')"); assert c.js("[paid(U()),U().group,P().departDate,U().role]") == [0, None, None, "member"]
    c.js("SongVN.choose('danang')"); assert c.js("[paid(U()),U().group.name,P().departDate,U().role,P().kit.own[0].t,U().votes[0]]") == [111000, "Nhóm biển", None, "admin", "ô", "dragon"]
    assert "Sa Pa" not in p.inner_text("#overview") and "222.000" not in p.inner_text("#messages") and not c.js("document.querySelector('.app').dataset.g!=='song'")
    c.js("SongVN.choose('sapa')"); assert c.js("[paid(U()),U().group.name,P().departDate]") == [222000, "Nhóm núi", "2027-09-01"]
    p.wait_for_timeout(1500)
    for name, total in (("Nhóm biển", 111000), ("Nhóm núi", 222000)): # số gửi lên mỗi nhóm đúng chuyến của nhóm đó
        code = next(k for k, d in DOCS.items() if re.fullmatch(r"groups/\w{6}", k) and d["name"]["stringValue"] == name)
        assert [int(d["paid"]["integerValue"]) for k, d in DOCS.items() if k.startswith(code + "/members/")] == [total]
        assert not any("vừa góp" in d["text"]["stringValue"] for k, d in DOCS.items() if k.startswith(code + "/messages/") and total == 111000 and "222" in d["text"]["stringValue"])

def test_vai_truong_nhom_khong_lan_sang_chuyen_khac(app):
    app.drop_old(0); c = app.new_user("rolemix", WORKER); c.js("SongVN.choose('sapa')"); c.js("Team.create('Núi',2,'friends')")
    assert c.js("U().role") == "admin"; c.js("SongVN.choose('danang')"); assert c.js("U().role") != "admin"
    c.js("SongVN.choose('sapa')"); assert c.js("U().role") == "admin"

# ---------- 3. Hai máy cùng tài khoản ----------
def test_hai_may_cung_gop_khong_mat_khoan_nao(app):
    a, b = pair(app, "duo1"); pay(a, 100000); pay(b, 200000)
    a.js("syncNow()"); b.js("syncNow()"); sync(a, b, a); assert amounts(a) == amounts(b) == [100000, 200000]; same(a, b)
    a.js("window.__x=[syncNow()]"); pay(a, 50000); pay(b, 60000); b.js("window.__x=syncNow()"); a.p.wait_for_timeout(600); sync(a, b, a)
    assert amounts(a) == amounts(b) == [50000, 60000, 100000, 200000]; same(a, b)
    for c in (a, b): tab(c, "overview"); assert "410.000đ" in c.p.inner_text("#overview .fund-sea")

def test_mat_mang_roi_gop_lai_tu_dong(app):
    a, b = pair(app, "duo2"); pay(a, 100000); sync(a, b)
    offline(b); tab(b, "chat"); b.say("góp 300k"); b.say("__yes"); b.js("U().contributions[0].amount=150000;P().kit={done:{a:1},own:[]};saveDb()"); assert b.js("syncNow()") is False
    assert "Chưa đồng bộ" in b.p.inner_text("#cloudStatus") or not b.p.is_visible("#cloudStatus")
    pay(a, 400000); a.js("P().departDate='2027-07-02';P().returnDate='2027-07-05';U().plan.cham=1;P().kit={done:{b:1},own:[{id:'z',t:'mũ'}]};SongActions.commit()"); sync(a)
    b.p.reload(); b.p.wait_for_timeout(1500); assert amounts(b) == [150000, 300000]  # tắt app lúc mất mạng rồi mở lại: còn nguyên
    online(b); until(lambda: amounts(b) == [150000, 300000, 400000]); sync(b, a); same(a, b)
    assert a.js("[P().departDate,P().returnDate,U().plan.cham,P().kit]") == ["2027-07-02", "2027-07-05", 1, {"done": {"a": 1, "b": 1}, "own": [{"id": "z", "t": "mũ"}]}]
    tab(b, "overview"); assert "02/07/2027" in b.p.inner_text("#overview .trip-dates")
    tab(b, "explore"); assert b.p.locator("#exploreBody .day:not(.leftovers)").count() == b.js("currentTrip().nights+1")

def test_tu_dong_bo_khong_can_bam(app):
    """Máy kia nhận dữ liệu khi người dùng mở lại app, không cần sửa gì."""
    a, b = pair(app, "duoauto"); tab(a, "chat"); a.say("góp 250k"); a.say("__yes")
    until(lambda: a.js("!dirty()")); b.js("document.dispatchEvent(new Event('visibilitychange'))"); until(lambda: amounts(b) == [250000])

def test_xoa_sua_dat_lai_quy_tren_hai_may(app):
    a, b = pair(app, "duo3")
    for n in (100000, 200000, 300000): pay(a, n)
    sync(a, b)
    # A xóa khoản 200k, B chỉ thêm: khoản đã xóa không sống lại
    a.js("U().contributions.splice(1,1);saveDb()"); pay(b, 400000); sync(a, b, a); assert amounts(a) == amounts(b) == [100000, 300000, 400000]
    # A xóa 100k trong lúc B sửa nó thành 120k: giữ khoản đã sửa
    a.js("U().contributions.splice(0,1);saveDb()"); b.js("U().contributions[0].amount=120000;saveDb()"); sync(a, b, a); assert amounts(a) == amounts(b) == [120000, 300000, 400000]
    # A đặt lại quỹ về 0 trong lúc B góp thêm và sửa một khoản: khoản mới ở quỹ, mọi khoản cũ ở bản lưu, không trùng
    a.js("U().fundArchive={at:new Date().toISOString(),contributions:U().contributions,shifts:null};U().contributions=[];saveDb()")
    b.js("U().contributions[1].amount=310000;saveDb()"); pay(b, 70000); sync(a, b, a)
    for c in (a, b): assert amounts(c) == [70000] and sorted(c.js("U().fundArchive.contributions.map(x=>x.amount)")) == [120000, 310000, 400000]
    same(a, b)
    # Hai máy cùng khôi phục: không nhân đôi
    for c in (a, b): c.js("U().contributions=[...U().fundArchive.contributions,...U().contributions];delete U().fundArchive;saveDb()")
    sync(a, b, a); assert amounts(a) == amounts(b) == [70000, 120000, 310000, 400000] and a.js("U().fundArchive") is None
    # Khoản chi cũng gộp theo từng khoản
    a.js(f"(U().expenses||=[]).push({{label:'bún',amount:40000,date:{NOW}}});saveDb()"); a.p.wait_for_timeout(20); b.js(f"(U().expenses||=[]).push({{label:'cà phê',amount:30000,date:{NOW}}});saveDb()")
    sync(a, b, a); assert sorted(a.js("U().expenses.map(x=>x.amount)")) == [30000, 40000]; same(a, b)

def test_hai_may_mo_hai_chuyen_khac_nhau(app):
    a, b = pair(app, "duo4"); pay(a, 100000); sync(a, b)
    a.js("SongVN.choose('sapa')"); pay(a, 510000); pay(b, 120000); b.js("SongVN.choose('hue')"); pay(b, 620000)
    sync(a, b, a, b); same(a, b); assert a.js("P().trip") == "sapa" and b.js("P().trip") == "hue" # máy nào đang ở chuyến nào thì ở yên đó
    assert amounts(a) == [510000] and amounts(b) == [620000]
    for c in (a, b): c.js("SongVN.choose('danang')"); assert amounts(c) == [100000, 120000]
    n = len(LOG); sync(a, b, a, b); assert not [x for x in LOG[n:] if x[0] == "PATCH" and x[1].startswith("vaults/")] # đã khớp thì không ghi qua ghi lại
    # Một máy xóa chuyến trong lúc máy kia góp vào đó: giữ chuyến. Không ai sửa thì xóa thật.
    a.js("SongTrip.drop('sapa')"); b.js("SongVN.choose('sapa')"); pay(b, 90000); sync(a, b, a); assert sorted(a.js("U().tripBox.sapa.u.contributions.map(x=>x.amount)")) == [90000, 510000]
    b.js("SongVN.choose('hue')"); sync(b, a); a.js("SongTrip.drop('hue')"); sync(a, b, a); same(a, b)
    assert "hue" not in a.js("SongTrip.list()") and b.js("P().trip") != "hue" and not b.js("document.querySelector('.app').dataset.trip==='none'")
    tab(b, "overview"); assert "Huế" not in b.p.inner_text("#overview .trip-dates") and app.errors == []

def test_sua_cung_mot_muc_thi_lay_ban_sau_va_ngay_khong_bi_ghep(app):
    a, b = pair(app, "duo5"); offline(b)
    a.js("P().departDate='2027-08-10';P().returnDate='2027-08-13';SongActions.commit()"); sync(a); a.p.wait_for_timeout(50)
    b.js("P().departDate='2027-07-01';P().returnDate='2027-07-02';P().name='Bình';SongActions.commit()"); b.js("writes.then(()=>1)"); online(b); sync(b, a); same(a, b)
    assert a.js("[P().departDate,P().returnDate,P().name]") == ["2027-07-01", "2027-07-02", "Bình"] and a.js("currentTrip().confirmed")

def test_khoan_dang_cho_xac_nhan_khong_ghi_vao_ban_cu(app):
    """Đang hỏi "ghi 200k nhé?" thì dữ liệu máy kia về: bấm đồng ý vẫn ghi đủ cả hai khoản."""
    a, b = pair(app, "duo6"); tab(b, "chat"); b.say("góp 200k"); pay(a, 100000); sync(a, b); b.say("__yes"); sync(b, a); assert amounts(a) == amounts(b) == [100000, 200000]
    b.say("rút 50k khỏi quỹ"); pay(a, 10000); sync(a, b); b.say("__apply"); sync(b, a); assert amounts(a) == amounts(b); assert sum(amounts(a)) in (310000, 260000)

def test_hai_tab_cung_may(app):
    a = pair(app, "duotab")[0]; p2 = a.p.context.new_page(); p2.on("pageerror", lambda e: app.errors.append(str(e))); p2.goto(app.url); p2.wait_for_timeout(2000); t = Chat(p2)
    assert t.js("!!U()"); pay(a, 100000); a.js("writes.then(()=>1)"); pay(t, 200000); t.js("writes.then(()=>1)"); pay(a, 300000); a.js("writes.then(()=>1)"); t.p.wait_for_timeout(300)
    assert amounts(a) == amounts(t) == [100000, 200000, 300000] and not t.js("failed") and not a.js("failed"); sync(a, t, a); same(a, t)

def test_mat_phan_hoi_luc_gui_khong_nhan_doi(app):
    """Máy chủ đã ghi nhưng câu trả lời bị rớt giữa đường."""
    a, b = pair(app, "duo7"); ctx = a.p.context
    def drop(r):
        if r.request.method == "PATCH" and "/vaults/" in r.request.url:
            class Fake:
                request = r.request
                def fulfill(self, **k): r.abort()
            return handler(Fake())
        return handler(r)
    ctx.unroute(GOOGLE); ctx.route(GOOGLE, drop); pay(a, 100000); assert a.js("syncNow()") is False
    sync(b); b.js("U().contributions[0].amount=130000;saveDb()"); pay(b, 20000); sync(b); online(a); sync(a, b); assert amounts(a) == amounts(b) == [20000, 130000]

def test_doi_mat_khau_o_may_kia_van_giu_khoan_chua_gui(app):
    a, b = pair(app, "duopw"); offline(b); pay(b, 200000); b.js("writes.then(()=>1)"); pay(a, 100000)
    a.js("Account.changePassword('matkhau123','matkhaumoi9')"); sync(a)
    online(b); b.p.wait_for_selector("#syncPass", timeout=15000)
    b.p.fill("#syncPass [name=pass]", "saimatkhau"); b.p.click("#syncPass .primary"); until(lambda: "chưa đúng" in b.p.inner_text("#syncPass .acct-err"))
    b.p.fill("#syncPass [name=pass]", "matkhaumoi9"); b.p.click("#syncPass .primary"); until(lambda: b.p.locator("#syncPass").count() == 0)
    sync(b, a); assert amounts(a) == amounts(b) == [100000, 200000]; same(a, b)
    c = second(app, "duopw", "matkhaumoi9"); assert amounts(c) == [100000, 200000]  # máy thứ ba mở được bằng mật khẩu mới
    b.p.reload(); b.p.wait_for_timeout(1500); assert amounts(b) == [100000, 200000]

def test_dang_nhap_mat_khau_moi_tren_may_con_ban_cu(app):
    a, b = pair(app, "duopw2"); offline(b); pay(b, 200000); b.js("writes.then(()=>1)"); b.js("forget()"); pay(a, 100000); a.js("Account.changePassword('matkhau123','matkhaumoi9')"); sync(a)
    b.p.context.unroute(GOOGLE); b.p.context.route(GOOGLE, handler); b.p.reload(); b.p.wait_for_timeout(1000); login(b.p, "duopw2", "matkhaumoi9")
    b.p.wait_for_selector("#syncPass", timeout=15000); b.p.fill("#syncPass [name=pass]", "matkhau123"); b.p.click("#syncPass .primary"); until(lambda: b.p.locator("#syncPass").count() == 0)
    sync(b, a); assert amounts(a) == amounts(b) == [100000, 200000] and b.js("localStorage.getItem('song.old.duopw2')") is None

def test_khuon_ma_hoa_khong_doi(app):
    a = pair(app, "duofmt")[0]; uid = a.js("Cloud.uid()"); d = DOCS["vaults/" + uid]
    assert set(d) == {"alias", "blob", "updatedAt"} and set(json.loads(d["blob"]["stringValue"])) == {"version", "salt", "iv", "data"} and json.loads(d["blob"]["stringValue"])["version"] == 1
    for k in ("song.v1.duofmt", "song.base.duofmt"): assert set(json.loads(a.js(f"localStorage.getItem('{k}')"))) == {"version", "salt", "iv", "data"}

# ---------- 4. Thành viên và trưởng nhóm ----------
def confirm(lead, uid): lead.js("Team.load()"); tab(lead, "admin"); lead.p.locator(f'[data-cf="1"][data-u="{uid}"]').first.click(); lead.p.wait_for_timeout(500)

def test_thanh_vien_va_truong_nhom_thay_cung_so(app):
    app.drop_old(0); lead = app.new_user("grlead", WORKER); code = lead.js("Team.create('Nhóm khớp số',3,'friends')")
    mem = app.new_user("grmem", WORKER); mem.js("c=>Team.join(c).then(()=>1)", code); uid = mem.js("Cloud.uid()"); sync(mem); mem2 = second(app, "grmem"); sync(mem2)
    doc = lambda: DOCS[f"groups/{code}/members/{uid}"]; paid = lambda: int(doc()["paid"]["integerValue"])
    said = lambda: [d["text"]["stringValue"] for k, d in DOCS.items() if k.startswith(f"groups/{code}/messages/") and "chờ trưởng nhóm duyệt" in d["text"]["stringValue"]]
    # Hai máy của một thành viên cùng góp: trưởng nhóm thấy đủ, mỗi khoản chỉ báo nhóm một lần
    pay(mem, 100000); mem.js("Team.onSave()"); sync(mem, mem2); pay(mem2, 200000); sync(mem2, mem); until(lambda: paid() == 300000); mem.p.wait_for_timeout(800)
    assert len(said()) == 2, said()
    confirm(lead, uid); confirm(lead, uid)
    lead.js("Team.load()"); mem.js("Team.load()"); mem.p.wait_for_timeout(300); tab(mem, "admin"); assert "Đã duyệt 300.000đ" in mem.p.inner_text("#admin .my-share")
    get = lambda c: c.js("(({confirmed,pending,need,covered})=>({confirmed,pending,need,covered}))(Team.summaryForOverview())"); assert get(lead) == get(mem); assert get(lead)["confirmed"] == 300000
    # Thành viên sửa khoản đã duyệt: cả hai bên đều thấy chờ duyệt lại
    mem.js("U().contributions[0].amount=150000;saveDb()"); until(lambda: paid() == 350000); lead.js("Team.load()"); mem.js("Team.load()"); mem.p.wait_for_timeout(300); assert get(lead) == get(mem) and get(lead)["confirmed"] == 200000 and get(lead)["pending"] == 150000

def test_may_cu_mo_lai_khong_de_so_cu_len_nhom(app):
    app.drop_old(0); lead = app.new_user("stlead", WORKER); code = lead.js("Team.create('Nhóm cũ mới',2,'friends')"); sync(lead); other = second(app, "stlead"); sync(other)
    uid = lead.js("Cloud.uid()"); offline(other); other.p.close(); pay(lead, 500000); until(lambda: int(DOCS[f"groups/{code}/members/{uid}"]["paid"]["integerValue"]) == 500000); sync(lead)
    seen = []; ctx = other.p.context
    def watch(r):
        handler(r)
        if r.request.method == "PATCH" and "/members/" in r.request.url: seen.append(int(json.loads(r.request.post_data)["fields"]["paid"]["integerValue"]))
    ctx.unroute(GOOGLE); ctx.route(GOOGLE, watch); app.contexts.remove(ctx); app.contexts.append(ctx); p = ctx.new_page(); p.goto(app.url); until(lambda: seen); p.wait_for_timeout(1000); assert set(seen) == {500000}, seen

def test_mat_mang_gop_roi_co_mang_thi_nhom_nhan_du(app):
    app.drop_old(0); c = app.new_user("groff", WORKER); code = c.js("Team.create('Nhóm mất mạng',2,'friends')"); uid = c.js("Cloud.uid()"); c.p.wait_for_timeout(800)
    offline(c); c.js("syncedAt=0"); pay(c, 250000); c.p.wait_for_timeout(500); online(c); sync(c); c.js("Team.onSave()"); until(lambda: int(DOCS[f"groups/{code}/members/{uid}"]["paid"]["integerValue"]) == 250000)
    until(lambda: sum("250.000" in d["text"]["stringValue"] for k, d in DOCS.items() if k.startswith(f"groups/{code}/messages/")) == 1)

def test_bi_moi_ra_thi_khong_tu_vao_lai(app):
    app.drop_old(0); lead = app.new_user("kilead", WORKER); code = lead.js("Team.create('Nhóm kín',2,'friends')"); mem = app.new_user("kimem", WORKER); mem.js("c=>Team.join(c).then(()=>1)", code); uid = mem.js("Cloud.uid()"); sync(mem)
    path = f"groups/{code}/members/{uid}"; assert path in DOCS; del DOCS[path]
    pay(mem, 100000); mem.p.wait_for_timeout(600); mem.p.reload(); mem.p.wait_for_timeout(3500); assert path not in DOCS; mem.js("Team.load()"); tab(mem, "admin"); assert "mời ra khỏi nhóm" in mem.p.inner_text("#admin") and amounts(mem) == [100000]
    mem.js("delete U().group;saveDb()"); mem.js("c=>Team.join(c).then(()=>1)", code); assert path in DOCS

def test_khoan_chi_cua_may_cham_gio_van_thay(app):
    app.drop_old(0); c = app.new_user("skew", WORKER); code = c.js("Team.create('Lệch giờ',2,'friends')"); c.js("Team.load()"); c.p.wait_for_timeout(400); t = int(time.time() * 1000)
    put = lambda i, up: DOCS.__setitem__(f"groups/{code}/items/{i}", {k: {"stringValue": v} for k, v in {"kind": "expense", "by": "x", "byName": "X", "target": "", "data": json.dumps({"desc": i, "amount": 90000, "payer": "x", "among": ["x"]})}.items()} | {"up": {"integerValue": str(up)}, "del": {"booleanValue": False}})
    put("nhanh", t); c.js("Team.load()"); put("cham", t - 40000); c.js("Team.load()"); tab(c, "admin"); assert "nhanh" in c.p.inner_text("#admin .team-exp") and "cham" in c.p.inner_text("#admin .team-exp")

# ---------- 5. Hồ sơ cũ, trường mới ----------
def test_ho_so_cu_thieu_truong_moi(app):
    app.drop_old(0); c = app.new_user("oldie", WORKER); p = c.p; pay(c, 100000)
    c.js("""(()=>{const u=U(),p=P();for(const k of ['tripBox','expenses','votes','vote','shifts','fundArchive','customPlaces','groupSeen','feedback','tiktok','talk','dialog','role','logins','calendarId'])delete u[k];
      for(const k of ['trip','trips','wish','kit','from','days','people','edits','watchAck','lodging','room','departTime','returnTime'])delete p[k];return saveDb().then(()=>{localStorage.removeItem('song.base.oldie')})})()""")
    p.reload(); p.wait_for_timeout(2000); assert c.js("P().trip") == "danang" and amounts(c) == [100000]
    for t in TABS: tab(c, t); p.wait_for_timeout(80); assert "undefined" not in p.inner_text(f"#{t}") and "NaN" not in p.inner_text(f"#{t}"), t
    sync(c); b = second(app, "oldie"); same(c, b); pay(b, 50000); sync(b, c); assert amounts(c) == [50000, 100000]
    c.js("SongVN.choose('sapa')"); c.js("SongVN.choose('danang')"); assert amounts(c) == [50000, 100000] and app.errors == []

def test_may_dung_ban_cu_chua_co_ban_goc(app):
    """Hai máy cùng góp bằng bản app cũ (chưa lưu bản gốc), cập nhật xong vẫn đủ tiền của cả hai."""
    a, b = pair(app, "oldduo"); pay(a, 100000); sync(a, b); pay(b, 200000); b.js("writes.then(()=>1)"); pay(a, 300000); sync(a)
    b.js("localStorage.removeItem('song.base.oldduo')"); sync(b, a); assert amounts(a) == amounts(b) == [100000, 200000, 300000]; same(a, b)

def test_muon_di_dung_chung_moi_chuyen_va_dong_bo(app):
    """Trường "wish" của nhánh tinhnang: khai báo ở system.js, chung mọi chuyến, hai máy thả tim khác nhau thì gộp."""
    a, b = pair(app, "wishes"); assert a.js("SONG_SYSTEM.keys.person.includes('wish')")
    a.js("P().wish=['sapa','hue'];saveDb()"); a.js("SongVN.choose('hue')"); assert a.js("P().wish") == ["sapa", "hue"]; sync(a, b); assert b.js("P().wish") == ["sapa", "hue"]
    a.js("P().wish=['hagiang',...P().wish];saveDb()"); b.js("P().wish=P().wish.filter(x=>x!=='hue');P().wish.unshift('phuquoc');saveDb()"); sync(a, b, a); same(a, b); assert sorted(a.js("P().wish")) == ["hagiang", "phuquoc", "sapa"]
