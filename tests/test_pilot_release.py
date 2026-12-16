from pathlib import Path
import subprocess

def test_pilot_feedback_module():
    subprocess.run(["node","--test","pilot/feedback.test.mjs"],cwd=Path(__file__).resolve().parents[1],check=True)

def test_pilot_page(app):
    from playwright.sync_api import expect
    context=app.browser.new_context(service_workers="block", viewport={"width":390,"height":844})
    page=context.new_page()
    page.on("pageerror",lambda e:app.errors.append(str(e)))
    try:
        page.goto(app.url+"pilot/")
        page.locator('[name="consent"]').check()
        page.locator('[name="note"]').fill("Thử nghiệm")
        page.locator('button[type="submit"]').click()
        expect(page.locator("#output")).to_contain_text("Thử nghiệm")
        expect(page.locator("#status")).to_contain_text("Chưa gửi cho ai")
        page.locator('[name="note"]').fill("Mới")
        expect(page.locator("#download")).to_be_hidden()
    finally:
        context.close()
