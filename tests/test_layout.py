"""Bố cục: cả trang không cuộn, lời chào và thanh menu luôn đứng yên trên điện thoại, máy tính bảng, máy tính."""
from harness import WORKER
import pytest


@pytest.mark.parametrize("w,h", [(390, 844), (412, 915), (820, 1180), (1366, 768)])
def test_page_never_scrolls(app, w, h):
    c = app.new_user(f"lay{w}", WORKER); p = c.p
    p.set_viewport_size({"width": w, "height": h})
    # Safari iOS dùng 100vh lớn hơn phần nhìn thấy: chỉ position:fixed trên body mới chặn chắc chắn trang cuộn
    assert p.evaluate("getComputedStyle(document.body).position") == "fixed"
    for tab in ["overview", "chat", "menu", "profile", "admin"]:
        p.evaluate(f"document.querySelector('.tab[data-tab=\"{tab}\"]').click()"); p.wait_for_timeout(250)
        r = p.evaluate("""() => {
          const hero = document.querySelector('.hero'), t0 = hero.getBoundingClientRect().top;
          window.scrollTo(0, 3000);
          const panel = document.querySelector('.panel.active');
          const inner = [panel, ...panel.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY));
          if (inner) inner.scrollTop = 99999;
          const tabs = document.querySelector('.tabs').getBoundingClientRect();
          const out = { doc: scrollY, moved: hero.getBoundingClientRect().top - t0, tabsIn: tabs.top >= 0 && tabs.bottom <= innerHeight + 1 };
          if (inner) inner.scrollTop = 0;
          return out;
        }""")
        assert r == {"doc": 0, "moved": 0, "tabsIn": True}, (w, tab, r)
