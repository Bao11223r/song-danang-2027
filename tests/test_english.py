"""Người không nói tiếng Việt dùng được Sóng từ đầu đến cuối."""
import re
import pytest

EN = "localStorage.setItem('song.lang','en')"
VIET = re.compile(r"[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]", re.I)
ANSWERS = ["My name is John", "28", "I work", "30 million", "monthly", "5th", "man", "food", "3 stars", "beach", "skip", "same gender", "4 people", "skip",
           "Use an estimate", "plane", "vietjet", "share", "yes", "200k", "300k", "4 months"]
AI = []


def ai(body):
    AI.append(body)
    return "Try the Dragon Bridge at 9 pm on Saturday. About 10k people watch it."


@pytest.fixture(scope="module")
def english(app):
    c = app.new_user("english1", None, ai=ai, init=EN, locale="en-GB")
    for a in ANSWERS: c.say(a)
    return c


def test_language_is_chosen_from_the_device(app):
    for locale, want in (("en-US", "Sign in"), ("ko-KR", "Sign in"), ("vi-VN", "Đăng nhập")):
        ctx = app.browser.new_context(locale=locale, timezone_id="Europe/London"); p = ctx.new_page(); p.goto(app.url)
        p.wait_for_function("t => document.querySelector('.auth-tab[data-mode=open]').textContent === t", arg=want, timeout=8000)
        ctx.close()


def test_onboarding_in_english(english):
    c = english
    p = c.js("P()")
    assert (p["name"], p["age"], p["occupation"], p["income"], p["freq"], p["payday"]) == ("John", 28, "worker", 30000000, "month", 5)
    assert p["onboarded"] and p["travel"] == "plane" and p["carrier"] == "vj" and p["transport"] == "share" and p["bana"] is True and p["months"] == 4
    for b in c.bubbles():
        if not b["u"]: assert not VIET.search(re.sub(r"Việt Nam|Đà Nẵng|Sóng|đồng|₫", "", b["t"])), b["t"]


def test_money_still_needs_confirmation(english):
    c = english
    r = c.say("add 500k")
    assert "₫500,000" in r and c.js("paid(U())") == 0
    c.say("no"); assert c.js("paid(U())") == 0
    c.say("I saved 1.5 million"); c.say("yes"); assert c.js("paid(U())") == 1500000
    assert "Nothing was recorded" in c.say("add $50") and c.js("paid(U())") == 1500000
    assert "₫1,500,000" in c.say("how much is left?")
    c.say("undo"); c.say("yes"); assert c.js("paid(U())") == 0


def test_questions_go_to_ai_with_catalog_and_language(english):
    AI.clear()
    r = english.say("When does the Dragon Bridge breathe fire?")
    assert "10k people" in r and "₫10k" not in r          # câu AI không bị đổi thành tiền
    assert AI[-1]["lang"] == "en" and "Cầu Rồng" in str(AI[-1]["context"])
    english.say("If I save 200k more would that be enough?")
    assert english.js("paid(U())") == 0 and len(AI) == 2   # câu hỏi giả định không thành lệnh ghi tiền


def test_crisis_in_english_never_goes_to_ai(english):
    AI.clear()
    r = english.say("I want to kill myself")
    assert "115" in r and "findahelpline.com" in r and not AI


def test_switch_language_back_restores_vietnamese(english):
    c = english
    c.js("SongI18n.set('vi')"); c.p.wait_for_timeout(300)
    assert c.p.inner_text('.tab[data-tab="overview"]').strip() == "Tổng quan"
    c.js("SongI18n.set('en')"); c.p.wait_for_timeout(300)
    assert c.p.inner_text('.tab[data-tab="overview"]').strip() == "Home"


def test_screens_are_translated(english):
    c = english
    for t in ["overview", "menu", "explore", "profile", "admin", "settings"]:
        c.js("t => document.querySelector(`.tab[data-tab=${t}]`).click()", t); c.p.wait_for_timeout(400)
    left = [m for m in c.js("SongI18n.missing()") if VIET.search(re.sub(r"Hoàng Văn Bảo|Việt Nam|Đà Nẵng|Ngày Mai|Sóng|đồng", "", m))]
    assert not left, left


def test_every_place_and_photo_has_english(english):
    """Không phụ thuộc ảnh có tải được hay không: tra thẳng mọi tên, mô tả, mẹo và mô tả ảnh trong danh mục."""
    left = english.js("""CATALOG.filter(i => i.cat !== 'hotel').flatMap(i => [i.name, i.desc, i.tip, MEDIA[i.id]?.[1]])
        .concat(Object.values(MEDIA).flatMap(m => [m[1], m[2]?.label]), 'Ảnh bìa video về Biển Mỹ Khê', 'Ảnh bìa video chưa khả dụng')
        .filter(Boolean).filter(s => SongI18n.t(s) === s)""")
    assert not [s for s in left if VIET.search(s)], left


def test_dark_theme_is_loaded_only_when_used(app):
    ctx = app.browser.new_context(locale="vi-VN", color_scheme="light"); p = ctx.new_page(); p.goto(app.url); p.wait_for_timeout(400)
    assert p.locator("#darkCss").count() == 0
    p.emulate_media(color_scheme="dark"); p.wait_for_timeout(600)
    assert p.evaluate("document.documentElement.dataset.theme") == "dark" and p.locator("#darkCss").count() == 1
    ctx.close()
