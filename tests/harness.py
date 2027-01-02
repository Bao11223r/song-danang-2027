"""Công cụ chạy thử Sóng như người dùng thật: mở app, tạo tài khoản, nhắn tin, bấm nút, đọc câu trả lời."""
import functools, http.server, json, os, re, socketserver, threading, time
from playwright.sync_api import sync_playwright
from mock_firebase import handler, DOCS

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def serve():
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(_Quiet, directory=ROOT))
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}/"

# Câu trả lời mẫu cho phần làm quen (người đi làm, 4 người, máy bay)
WORKER = ["Hùng", "23", "đi làm", "12 triệu", "mỗi tháng", "10", "nam", "ăn uống", "2 sao", "gần biển", "không cần",
          "cùng giới", "4", "tùy", "dùng dự trù tạm", "máy bay", "vietjet", "đi chung", "có", "200k", "300k", "4 tháng"]

class Chat:
    def __init__(self, page): self.p = page
    def bubbles(self):
        return self.p.evaluate("[...document.querySelectorAll('#messages .msg:not(.is-typing)')].map(x=>({u:x.classList.contains('user'),t:x.innerText.replace(/\\s+/g,' ').trim()}))")
    def chips(self):
        return self.p.evaluate("[...document.querySelectorAll('#chips button')].map(x=>x.innerText.trim())")
    def _wait(self, n, timeout=8.0):
        end, last, stable = time.time() + timeout, -1, 0
        while time.time() < end:
            cnt = self.p.evaluate("[document.querySelectorAll('#messages .msg:not(.is-typing)').length, document.querySelectorAll('#messages .is-typing').length]")
            if cnt[1] == 0 and cnt[0] > n:
                stable = stable + 1 if cnt[0] == last else 0
                if stable >= 7: break   # chờ ~1 giây yên lặng: Sóng có thể nhắn thêm một tin sau
            last = cnt[0]
            time.sleep(0.15)
        return [b["t"] for b in self.bubbles()[n:] if not b["u"]]
    def say(self, text):
        """Gửi một tin, trả về các câu Sóng trả lời (đã nối thành một chuỗi)."""
        n = len(self.bubbles())
        self.p.fill("#input", text); self.p.press("#input", "Enter")
        return " ".join(self._wait(n + 1))
    def tap(self, label):
        """Bấm nút gợi ý có chứa chữ label."""
        n = len(self.bubbles())
        self.p.locator("#chips button", has_text=label).first.click()
        return " ".join(self._wait(n + 1))
    def js(self, expr, arg=None): return self.p.evaluate(expr, arg)

class App:
    def __init__(self):
        self.srv, self.url = serve()
        self.pw = sync_playwright().start()
        self.browser = self.pw.chromium.launch()
        self.errors = []
        self.contexts = []
        self.ai_calls = []
        self.profiles = {}   # hồ sơ đã làm quen bằng chat, dùng lại cho các bài khác cho nhanh
    def new_user(self, alias, onboard=None, ai=None, init=None, locale="vi-VN", danang=True):
        """ai: hàm nhận nội dung gửi lên máy chủ AI giả, trả về câu trả lời (None = AI tắt)."""
        c = self.browser.new_context(viewport={"width": 390, "height": 844}, locale=locale)
        # Máy chủ AI thật không bao giờ được gọi khi kiểm tra
        c.route("https://*.workers.dev/**", lambda r: r.fulfill(status=503, headers={"access-control-allow-origin": "*"}, body="{}"))
        if ai:
            c.add_init_script("window.__songAIUrl = 'https://song-ai.test.workers.dev'")
            def ai_route(r):
                if r.request.method == "OPTIONS":
                    return r.fulfill(status=204, headers={"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"})
                body = json.loads(r.request.post_data)
                # App tự tra giá ở chế độ nền: bài nào không kiểm việc đó thì trả "không thấy"
                if body.get("action") == "price" and not getattr(ai, "price", False):
                    return r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body='{"none":true}')
                self.ai_calls.append({"body": body, "auth": r.request.headers.get("authorization")})
                out = ai(body)
                if out is None: return r.fulfill(status=502, headers={"access-control-allow-origin": "*"}, body="{}")
                r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps(out if isinstance(out, dict) else {"reply": out}))
            c.route("https://song-ai.test.workers.dev/**", ai_route)
        c.route(re.compile(r"https://(identitytoolkit|securetoken|firestore)\.googleapis\.com/.*"), handler)
        c.route(re.compile(r"https://(fonts|www\.tiktok|.*wikipedia|commons|api\.open-meteo).*"), lambda r: r.fulfill(status=404, body=""))
        c.add_init_script("window.__songFast = true")
        if init: c.add_init_script(init)
        self.contexts.append(c)
        pg = c.new_page()
        pg.on("pageerror", lambda e: self.errors.append(str(e)))
        pg.on("dialog", lambda d: d.accept())
        pg.goto(self.url); pg.wait_for_timeout(1200)
        pg.click('.auth-tab[data-mode="create"]')
        # Trang đăng nhập có hiệu ứng chuyển cảnh: điền lại tới khi các ô giữ đúng giá trị
        for _ in range(5):
            pg.fill("#alias", alias); pg.fill("#password", "matkhau123"); pg.fill("#repeatPass", "matkhau123")
            pg.wait_for_timeout(250)
            if pg.evaluate("['#alias','#password','#repeatPass'].map(s=>document.querySelector(s).value).join('|')") == alias + "|matkhau123|matkhau123":
                break
        pg.click("#openProfile")
        try:
            pg.wait_for_selector("#recOk", timeout=45000)
        except Exception:
            raise AssertionError("Không tạo được tài khoản: " + pg.evaluate("(document.getElementById('authError')||{}).innerText||''") +
                                 " | auth hidden=" + str(pg.evaluate("document.getElementById('auth').hidden")))
        pg.check("#recOk"); pg.click('[data-a="done"]')
        # Người mới phải chọn nơi đi trước; phần lớn bài kiểm tra dành cho chuyến Đà Nẵng
        if not danang: return Chat(pg)
        pg.evaluate("P().trip==='danang'||SongVN.choose('danang')")
        pg.click('.tab[data-tab="chat"]'); pg.wait_for_timeout(500)
        chat = Chat(pg)
        key = tuple(onboard or [])
        if key and key in self.profiles:
            # Đã có hồ sơ mẫu: nạp thẳng rồi chạy bước kết thúc khảo sát như thật
            pg.evaluate("p => { Object.assign(U().profile, p); delete U().profile.onboarded; finishSurvey(); }", self.profiles[key])
            pg.wait_for_timeout(600)
        else:
            for a in onboard or []: chat.say(a)
            if key: self.profiles[key] = pg.evaluate("JSON.parse(JSON.stringify(U().profile))")
        return chat
    def drop_old(self, keep=2):
        """Đóng bớt trình duyệt cũ cho đỡ tốn bộ nhớ."""
        while len(self.contexts) > keep: self.contexts.pop(0).close()
    def close(self):
        self.browser.close(); self.pw.stop(); self.srv.shutdown()
