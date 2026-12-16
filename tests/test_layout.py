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


@pytest.mark.parametrize("w", [375, 390, 1366])
def test_fund_card_buttons_not_squeezed(app, w):
    c = app.new_user(f"fund{w}", WORKER); p = c.p
    p.set_viewport_size({"width": w, "height": 844})
    p.evaluate("document.querySelector('.tab[data-tab=\"overview\"]').click()"); p.wait_for_timeout(600)
    widths = p.evaluate("[...document.querySelectorAll('.fund-sea-actions button')].filter(b=>b.offsetParent).map(b=>b.getBoundingClientRect().width)")
    heights = p.evaluate("[...document.querySelectorAll('.fund-sea-actions button')].filter(b=>b.offsetParent).map(b=>b.getBoundingClientRect().height)")
    assert widths and min(widths) > 55 and max(heights) < 70, (w, widths, heights)   # chữ trên nút không bị dựng đứng
