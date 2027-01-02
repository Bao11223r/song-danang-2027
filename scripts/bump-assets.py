#!/usr/bin/env python3
"""Tăng ?v= cho mọi tệp đã đổi so với bản đang chạy (mặc định origin/main) và CACHE của sw.js. Chạy sau build-dark, build-guide-theme; trước sync-index.
   --check: chỉ báo lỗi nếu còn sót."""
import re, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
BASE = next((a for a in sys.argv[1:] if not a.startswith("-")), "origin/main"); CHECK = "--check" in sys.argv
HOLD = ["app/index.html", "app/vote.html", "app/prefs.js", "app/vn-load.js", "app/i18n.js", "sw.js"]  # các tệp có ghi địa chỉ kèm phiên bản
def old(path):
    r = subprocess.run(["git", "show", f"{BASE}:{path}"], cwd=ROOT, capture_output=True); return r.stdout if r.returncode == 0 else None
REF = re.compile(r"((?:[\w./-]+/)?[\w.-]+\.(?:js|css|webp|jpg|png|svg))\?v=(\d+)")
def refs(text): return {m[1].removeprefix("app/"): int(m[2]) for m in REF.finditer(text)}
published = {}
for h in HOLD: published |= {k: v for k, v in refs((old(h) or b"").decode()).items()}
missed = []
for _ in range(4):  # sửa prefs.js lại làm chính prefs.js đổi, nên lặp tới khi yên
    changed = False
    want = {}
    for h in HOLD:
        for name, v in refs((ROOT / h).read_text()).items():
            now, was = ROOT / "app" / name, old("app/" + name)
            if now.exists() and was is not None and now.read_bytes() != was and v <= published.get(name, 0): want[name] = published[name] + 1
    for h in HOLD:
        p = ROOT / h; s = p.read_text()
        n = REF.sub(lambda m: f"{m[1]}?v={max(int(m[2]), want.get(m[1].removeprefix('app/'), 0))}", s)
        if n != s:
            changed = True; missed.append(h)
            if not CHECK: p.write_text(n)
    if CHECK or not changed: break
sw = ROOT / "sw.js"; s = sw.read_text(); cur = int(re.search(r'song-v(\d+)"', s)[1]); m = re.search(rb'song-v(\d+)"', old("sw.js") or b""); pub = int(m[1]) if m else 0
diff = subprocess.run(["git", "diff", "--quiet", BASE, "--", "app", "manifest.webmanifest", "icons"], cwd=ROOT).returncode
if diff and cur <= pub:
    missed.append("sw.js CACHE")
    if not CHECK: sw.write_text(s.replace(f'song-v{cur}"', f'song-v{pub + 1}"'))
print("Còn sót phiên bản: " + ", ".join(missed) if CHECK and missed else "Đã tăng phiên bản: " + (", ".join(dict.fromkeys(missed)) or "không có gì đổi") if not CHECK else "Phiên bản tệp đã khớp")
sys.exit(bool(CHECK and missed))
