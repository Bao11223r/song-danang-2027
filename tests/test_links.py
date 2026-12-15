"""Mọi link cũ của Sóng phải mở bản mới (có AI)."""
def test_old_links_open_current_app(app):
    c = app.browser.new_context(); p = c.new_page()
    for path in ["legacy.html", "demo/", "demo/index.html", "index.html", "app/"]:
        p.goto(app.url + path); p.wait_for_timeout(1500)
        assert p.evaluate("[...document.scripts].some(s => /\\bai\\.js/.test(s.src))"), path + " chưa có AI"
    p.goto(app.url + "legacy.html?ban-cu=1"); p.wait_for_timeout(500)
    assert "legacy.html" in p.url
    c.close()
