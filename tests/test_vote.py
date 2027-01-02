"""Bình chọn nơi và ngày đi: trưởng nhóm tạo trong app, bạn bè vào bằng link chỉ với một cái tên, trưởng nhóm chốt, rồi cả nhóm vào góp quỹ."""
import os, re
from harness import WORKER
from mock_firebase import DOCS, handler

SHOT = os.environ.get("VOTE_SHOT")
def shot(p, name, full=False):
    if SHOT: p.wait_for_timeout(300); p.screenshot(path=f"{SHOT}/{name}.png", full_page=full)

def lead(app, alias, **k):
    c = app.new_user(alias, WORKER, **k)
    c.p.set_default_timeout(8000); return c, c.p

def make(p, title="Hè 2027 đi biển", ask="đi biển 3 ngày từ Hà Nội", take=2):
    p.evaluate("SongVN.show()"); p.click('#journey [data-vote="new"]')
    p.fill(".bc-new [name=title]", title); p.fill(".bc-new [name=ask]", ask); p.press(".bc-new [name=ask]", "Enter")
    for i in range(take): p.locator(".bc-new [data-place]").nth(i).click()
    for a in ("2027-06-11", "2027-06-18"): p.fill(".bc-new [name=start]", a); p.click("[data-do=date]")
    shot(p, "1-tao")
    p.click(".bc-new .is-main"); p.wait_for_selector(".bc-status:not(:empty)")
    return p.evaluate("U().polls.at(-1).code")

def guest(app, code, name=None, **k):
    c = app.browser.new_context(viewport=k.pop("viewport", {"width": 390, "height": 844}), locale="vi-VN", **k); app.contexts.append(c)
    c.route(re.compile(r"https://(identitytoolkit|securetoken|firestore)\.googleapis\.com/.*"), handler)
    c.route(re.compile(r"https://(fonts|upload|commons|images).*"), lambda r: r.fulfill(status=404, body=""))
    p = c.new_page(); p.on("pageerror", lambda e: app.errors.append(str(e))); p.on("dialog", lambda d: d.accept())
    p.set_default_timeout(8000); p.goto(app.url + "app/vote.html?c=" + code)
    if name: p.fill("[name=who]", name); p.click(".bc-join .is-main"); p.wait_for_selector(".bc-status:not(:empty)")
    return p

def until(p, js, secs=10):
    for _ in range(secs * 10):
        if p.evaluate(js): return
        p.wait_for_timeout(100)   # wait_for_function bị CSP của trang chặn
    raise AssertionError("Chờ mãi không thấy: " + js)
def sync(p): p.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); p.wait_for_timeout(500)
def picks(code, name): return next(d["picks"]["stringValue"] for k, d in DOCS.items() if k.startswith(f"polls/{code}/people/") and d["name"]["stringValue"] == name)

def test_ca_nhom_chot_chuyen_bang_mot_link(app):
    app.drop_old(0); c, p = lead(app, "votelead")
    code = make(p); assert len(code) == 12
    opts = [k.split("/")[-1] for k in DOCS if k.startswith(f"polls/{code}/options/")]
    places, dates = [o for o in opts if o[0] == "p"], sorted(o for o in opts if o[0] == "d")
    assert len(places) == 2 and dates == ["d-2027-06-11_2027-06-13", "d-2027-06-18_2027-06-20"]  # ngày về tự điền theo số ngày
    assert all(int(DOCS[f"polls/{code}/options/{o}"]["cost"]["integerValue"]) > 5e5 for o in places)
    g = guest(app, code); g.wait_for_selector(".bc-join"); shot(g, "2-nhap-ten"); assert "Hè 2027 đi biển" in g.inner_text("h1") and "Không cần tạo tài khoản" in g.inner_text("main")
    g.fill("[name=who]", "  Linh <b>x</b> "); g.click(".bc-join .is-main"); g.wait_for_selector(".bc-row")
    assert not g.query_selector(".bc-who b"); assert "ước tính" in g.inner_text("main") and "đi từ Hà Nội" in g.inner_text("main")
    # Bấm nhanh nhiều mục: bản cuối cùng phải tới máy chủ
    g.click(f'[data-pick="{places[0]}"]'); g.click(f'[data-pick="{dates[1]}"]'); g.click(f'[data-pick="{places[1]}"]'); g.click(f'[data-pick="{places[0]}"]'); g.wait_for_timeout(600)
    assert sorted(__import__("json").loads(picks(code, "Linh <b>x</b>"))) == sorted([places[1], dates[1]])
    # Khách thêm nơi và ngày, không xóa được mục của người khác
    g.click("details:has([data-form=place]) summary"); g.select_option("[data-form=place] select", "sapa"); g.click("[data-form=place] button"); g.wait_for_selector('[data-pick="p-sapa"][aria-pressed=true]')
    g.click("details:has([data-form=date]) summary"); g.fill("[data-form=date] [name=start]", "2027-06-25"); assert g.input_value("[data-form=date] [name=end]") == "2027-06-27"; g.click("[data-form=date] button"); g.wait_for_selector('[data-pick^="d-2027-06-25"]')
    assert g.locator("[data-drop]").count() == 2 and not g.query_selector("[data-act=close], [data-kick], [data-act=lock]")
    shot(g, "3-khach", True)
    # Mở lại link trên cùng máy: vẫn là người đó, không hỏi tên
    g.reload(); g.wait_for_selector(".bc-row"); assert g.get_attribute('[data-pick="p-sapa"]', "aria-pressed") == "true"
    h = guest(app, code, "Huy"); h.click(f'[data-pick="{places[1]}"]'); h.wait_for_timeout(300)
    sync(p); assert "2/3 người đã chọn xong. Còn thiếu: Huy" in p.inner_text("#voteBox .bc-status"); shot(p, "4-truong-nhom")
    h.click(f'[data-pick="{dates[1]}"]'); h.wait_for_timeout(300)
    # Chốt: chọn sẵn mục nhiều phiếu nhất
    p.click("[data-act=close]"); p.wait_for_selector(".bc-sheet"); shot(p, "5-chot")
    assert p.input_value(".bc-sheet [name=p]") == places[1] and p.input_value(".bc-sheet [name=d]") == dates[1] and "Ai cũng đi được" in p.inner_text(".bc-miss")
    p.click('.bc-sheet [value="ok"]'); p.wait_for_selector(".bc-done [data-opentrip]"); shot(p, "6-da-chot")
    sync(g); g.wait_for_selector(".bc-done"); assert "18–20/6/2027" in g.inner_text("main") and "sẽ mở nhóm góp quỹ" in g.inner_text("main")
    p.click("[data-opentrip]"); until(p, "!!U().group?.leader && !document.querySelector('#voteBox').open")
    assert p.evaluate("[P().trip, P().departDate, P().returnDate].join()") == f"{places[1][2:]},2027-06-18,2027-06-20"
    group = p.evaluate("U().group.code"); p.wait_for_timeout(300); assert DOCS[f"polls/{code}"]["group"]["stringValue"] == group and DOCS[f"groups/{group}"]["start"]["stringValue"] == "2027-06-18"
    g.reload(); g.wait_for_selector(".bc-next a"); shot(g, "7-moi-vao-nhom"); href = g.get_attribute(".bc-next a", "href")
    assert href == f"{app.url}?join={group}&trip={places[1][2:]}"
    g.close(); h.close()
    # Người mới bấm nút: trang tạo tài khoản có sẵn mã, vào đúng nhóm, đúng chuyến, đúng ngày
    was = app.url; app.url = href
    try: n = app.new_user("votenew", danang=False)
    finally: app.url = was
    until(n.p, "!!U().group?.code && !U().group.pending")
    assert n.js("[U().group.code, P().trip, P().departDate, P().returnDate].join()") == f"{group},{places[1][2:]},2027-06-18,2027-06-20"

def test_khoa_link_xoa_nguoi_la_va_mo_lai(app):
    app.drop_old(0); c, p = lead(app, "votelock"); code = make(p, take=1)
    g = guest(app, code, "Người lạ"); sync(p); p.click('[data-kick]'); until(p, "!document.querySelector('[data-kick]')")
    g.wait_for_timeout(200); sync(g); g.wait_for_selector("[data-again]"); assert "không còn trong bình chọn" in g.inner_text("main")
    p.check("[data-act=lock]"); p.wait_for_timeout(300); assert DOCS[f"polls/{code}"]["locked"]["booleanValue"] is True
    p.click("[data-act=close]"); p.click('.bc-sheet [value="no"]'); p.wait_for_timeout(200); assert DOCS[f"polls/{code}"]["status"]["stringValue"] == "open"
    p.click("[data-act=close]"); p.click('.bc-sheet [value="ok"]'); p.click("[data-act=reopen]"); p.wait_for_selector(".bc-row"); assert DOCS[f"polls/{code}"]["status"]["stringValue"] == "open"
    # Đóng rồi mở lại từ "Đi đâu"; người đã có chuyến vẫn mở được
    p.click(".bc-close"); p.click(f'#journey [data-vote="{code}"]'); p.wait_for_selector(".bc-row")

def test_loi_de_hieu(app):
    app.drop_old(0)
    for bad in ("", "ABC", "ABCDEFGH2345"): assert "Không tìm thấy" in (lambda g: (g.wait_for_selector(".bc-empty h1:has-text('Không')"), g.inner_text("main"))[1])(guest(app, bad))
    c, p = lead(app, "voteerr"); p.evaluate("SongVN.show()"); p.click('#journey [data-vote="new"]')
    p.fill(".bc-new [name=title]", "X"); p.click(".bc-new .is-main"); assert "ít nhất một nơi" in p.inner_text(".bc-new .bc-msg")
    p.fill(".bc-new [name=ask]", "đi Paris"); p.click("[data-do=ask]"); assert "chưa hiểu" in p.inner_text(".bc-new .bc-msg")
    p.select_option(".bc-new [name=more]", "hue"); p.click(".bc-new .is-main"); assert "khoảng ngày" in p.inner_text(".bc-new .bc-msg")
    assert not [k for k in DOCS if k.startswith("polls/") and DOCS[k].get("name", {}).get("stringValue") == "X"]
    # Máy chủ chưa bật đăng nhập ẩn danh: nói rõ, không quay vòng
    k = app.browser.new_context(); app.contexts.append(k); k.route("https://identitytoolkit.googleapis.com/**", lambda r: r.fulfill(status=400, headers={"access-control-allow-origin": "*"}, content_type="application/json", body='{"error":{"message":"ADMIN_ONLY_OPERATION"}}'))
    k.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(status=404)); g = k.new_page(); g.goto(app.url + "app/vote.html?c=ABCDEFGH2345"); g.wait_for_selector("[data-again]"); assert "chưa được bật" in g.inner_text("main")

def test_khong_tran_ngang_o_moi_co(app):
    app.drop_old(0); c, p = lead(app, "votewide"); code = make(p, title="Tên chuyến dài nhất có thể đúng 40 ký tự", take=3)
    for w, dark in ((320, "light"), (390, "dark"), (1280, "light")):
        g = guest(app, code, "Tênrấtdàikhôngcókhoảngtrắng30", viewport={"width": w, "height": 800}, color_scheme=dark)
        assert g.evaluate("document.documentElement.scrollWidth <= innerWidth"), w
        small = g.evaluate("[...document.querySelectorAll('#vote button, #vote summary')].filter(b=>b.offsetHeight&&b.offsetHeight<32).length"); assert small == 0, w
        shot(g, f"8-{w}-{dark}", True); g.close()
    p.set_viewport_size({"width": 320, "height": 700}); p.wait_for_timeout(300); assert p.evaluate("(b=>[...b.querySelectorAll('*')].filter(x=>x.getBoundingClientRect().right>b.clientWidth+1).map(x=>x.tagName+'.'+x.className).slice(0,5))(document.querySelector('#voteBox'))") == []
    p.set_viewport_size({"width": 1280, "height": 800}); p.evaluate("SongPrefs.setTheme('dark')"); shot(p, "9-app-1280-dark")
    p.click(".bc-close"); shot(p, "10-the-di-dau")
