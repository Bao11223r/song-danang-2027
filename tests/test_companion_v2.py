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
