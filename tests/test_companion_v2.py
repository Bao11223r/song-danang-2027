from pathlib import Path
import subprocess

def test_companion_modules():
    root=Path(__file__).resolve().parents[1]
    subprocess.run(["node","--test","upgrade-v2/travel.test.mjs"],cwd=root,check=True)

def test_travel_preview(app):
    context=app.browser.new_context(viewport={"width":390,"height":844},service_workers="block")
    page=context.new_page()
    page.on("pageerror",lambda e:app.errors.append(str(e)))
    try:
        page.goto(app.url+"upgrade-v2/travel.html")
        page.locator('[data-do="finance"]').click()
        assert "5.200.000" in page.locator('[data-out="finance"]').inner_text()
        page.locator('[data-t="groups"]').fill("2,2")
        page.locator('[data-n="capacity"]').fill("4")
        page.locator('[data-do="rooms"]').click()
        assert "2 phòng" in page.locator('[data-out="hotel"]').inner_text()
        page.locator('[data-t="stops"]').fill("Điểm A | 100000 | 60 | 20 | 08:00 | 18:00 | 1")
        page.locator('[data-do="plan"]').click()
        assert "08:20" in page.locator('[data-out="plan"]').inner_text()
        assert not page.locator('[data-do="ask"]').is_visible()
    finally:
        context.close()


def test_authenticated_beta(app):
    from playwright.sync_api import expect
    chat=app.new_user("betav2check",ai=lambda body: '{"tool":"finance"}' if "Chọn đúng một công cụ" in body.get("question","") else "Phản hồi kiểm thử Sóng")
    page=chat.p
    page.goto(app.url+"app/song-v2.html")
    page.locator("#song-v2-open").click(timeout=30000)
    dialog=page.locator("dialog.songv2")
    dialog.locator('[data-t="food"]').fill("mì quảng")
    dialog.locator('[data-do="remember"]').click()
    expect(dialog.locator('[data-out="memory"]')).to_contain_text("Đã lưu",timeout=10000)
    dialog.locator('[data-t="food"]').fill("")
    dialog.locator('[data-do="recall"]').click()
    expect(dialog.locator('[data-t="food"]')).to_have_value("mì quảng")
    dialog.locator('[data-do="sync"]').click()
    expect(dialog.locator('[data-out="memory"]')).to_contain_text("yêu cầu đồng bộ")
    assert page.evaluate("U().songCompanionMemoryV2.preferences.foodPreferences") == ["mì quảng"]
    dialog.locator('[data-do="forget"]').click()
    expect(dialog.locator('[data-out="memory"]')).to_contain_text("Đã xóa")
    dialog.locator('[data-do="restore"]').click()
    expect(dialog.locator('[data-t="food"]')).to_have_value("mì quảng")
    dialog.locator('[data-do="clearSync"]').click()
    expect(dialog.locator('[data-out="memory"]')).to_contain_text("Đã xóa bản trong hồ sơ")
    assert page.evaluate("!U().songCompanionMemoryV2")
    dialog.locator('[data-t="question"]').fill("Dự báo quỹ giúp tôi")
    dialog.locator('[data-do="choose"]').click()
    expect(dialog.locator('[data-do="runChoice"]')).to_be_visible(timeout=10000)
    dialog.locator('[data-do="runChoice"]').click()
    expect(dialog.locator('[data-out="finance"]')).to_contain_text("5.200.000")
    dialog.locator('[data-do="ask"]').click()
    expect(dialog.locator('[data-out="chat"]')).to_contain_text("Phản hồi kiểm thử Sóng")
    assert "userPreferences" not in app.ai_calls[-1]["body"]["context"]
    dialog.locator('[data-t="sharePrefs"]').check()
    dialog.locator('[data-do="ask"]').click()
    expect(dialog.locator('[data-out="chat"]')).to_contain_text("Phản hồi kiểm thử Sóng")
    assert app.ai_calls[-1]["body"]["context"]["userPreferences"]["foodPreferences"] == ["mì quảng"]
    dialog.locator('[data-do="forget"]').click()
    expect(dialog.locator('[data-out="memory"]')).to_contain_text("Đã xóa")
