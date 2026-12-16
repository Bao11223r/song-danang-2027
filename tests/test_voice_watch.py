"""Ý tưởng lấy từ bản thử Sóng 2.1, đã đưa vào app chính: nói bằng giọng, nhắc chuẩn bị trước ngày đi."""
from harness import WORKER

FAKE_VOICE = """
window.__spoken = [];
class FakeRec { start(){ setTimeout(()=>{ this.onresult && this.onresult({results:[[{transcript:'Bà Nà mấy giờ mở cửa'}]]}); this.onend && this.onend(); }, 50); } abort(){ this.onend && this.onend(); } }
window.webkitSpeechRecognition = FakeRec; window.SpeechRecognition = FakeRec;
Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { cancel(){}, getVoices(){ return []; }, speak(u){ window.__spoken.push(u.text); } } });
window.SpeechSynthesisUtterance = function(t){ this.text = t; };
"""

def test_voice_question_is_sent_and_answer_read_aloud(app):
    c = app.new_user("voice1", WORKER, init=FAKE_VOICE)
    n = len(c.bubbles())
    c.p.click("#voiceBtn"); c.p.wait_for_timeout(1500)
    texts = [b["t"] for b in c.bubbles()[n:]]
    assert any("Bà Nà mấy giờ mở cửa" in t for t in texts), texts      # câu nói được gửi đi
    spoken = c.js("window.__spoken")
    assert spoken and "8:00" in spoken[-1], spoken                       # câu trả lời được đọc lên


def test_departure_checklist_within_7_days(app):
    c = app.new_user("depart1", WORKER)
    c.js("""() => { const d = new Date(Date.now() + 4*86400000), r = new Date(Date.now() + 7*86400000);
      const f = (x) => x.toISOString().slice(0,10); P().departDate = f(d); P().returnDate = f(r); }""")
    sigs = c.js("SongWatch.conflicts().map(x => x.sig)")
    assert any(s.startswith("depart:") for s in sigs), sigs
    c.js("SongWatch.check(true)"); c.p.wait_for_timeout(300)
    assert "giấy tờ" in c.bubbles()[-1]["t"]
