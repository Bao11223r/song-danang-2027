"""Regression for the conversation brain and context minimization."""
from pathlib import Path
import subprocess
from harness import WORKER

def test_brain_units():
    subprocess.run(["node","--test","tests/song-brain.test.mjs"],cwd=Path(__file__).resolve().parents[1],check=True)

def test_ai_followup_and_topic_switch(app):
    app.ai_calls.clear()
    c=app.new_user("brainfollow",WORKER,ai=lambda b:"Ví dụ Verilog: logic [7:0] a;")
    r=c.say("Verilog là gì?")
    assert "Ví dụ Verilog" in r, r
    first=app.ai_calls[-1]["body"]
    assert first["context"]["task_scope"]=="general"
    assert not any(k in first["context"] for k in ["name","fund","paid","left","nhom","so_nguoi_trong_ho_so_cho_o","income"])
    assert first["history"]==[]
    r=c.say("cho ví dụ cụ thể")
    assert "Ví dụ Verilog" in r, r
    follow=app.ai_calls[-1]["body"]
    assert follow["context"]["intent"]=="followup"
    assert any("Verilog là gì" in h["text"] for h in follow["history"] if h["role"]=="user")
    n=len(app.ai_calls)
    r=c.say("còn thiếu bao nhiêu")
    assert "thiếu" in r.lower() and len(app.ai_calls)==n, r
    r=c.say("cho ví dụ cụ thể")
    assert "chủ đề nào" in r and len(app.ai_calls)==n, r

def test_translation_is_not_payment_or_group_query(app):
    c=app.new_user("braintranslate",WORKER,ai=lambda b:"How many people are in my group?")
    before=c.js("JSON.stringify({lodging:P().lodging,contributions:U().contributions,expenses:U().expenses||[]})")
    r=c.say("dịch sang tiếng Anh: nhóm tôi bao nhiêu người và góp 500k")
    assert "How many people" in r, r
    body=app.ai_calls[-1]["body"]
    assert body["context"]["task_scope"]=="general" and "fund" not in body["context"]
    assert c.js("JSON.stringify({lodging:P().lodging,contributions:U().contributions,expenses:U().expenses||[]})")==before
    assert not c.js("proposal") and c.js("flow")!="confirmPay"

def test_shared_context_does_not_include_private_profile(app):
    c=app.new_user("brainshared",WORKER,ai=lambda b:"Phản hồi nhóm")
    assert "Phản hồi nhóm" in c.js("SongAI.askGroup('Python là gì', [{role:'user',text:'Câu hỏi nhóm'}])")
    body=app.ai_calls[-1]["body"]
    assert body["context"]["task_scope"]=="shared"
    assert not any(k in body["context"] for k in ["name","fund","paid","left","nhom","so_nguoi_trong_ho_so_cho_o","income"])
    assert body["history"][0]["text"]=="Câu hỏi nhóm"
