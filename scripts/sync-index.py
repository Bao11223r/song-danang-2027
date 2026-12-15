"""Chép app/index.html ra index.html ở gốc (link gốc mở thẳng app). Chạy sau mỗi lần sửa app/index.html:
   python3 scripts/sync-index.py"""
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent
s = (root / "app/index.html").read_text(encoding="utf-8")
i = s.index("<head>") + len("<head>")
out = s[:i] + '\n  <base href="./app/">' + s[i:]
out = out.replace("<!DOCTYPE html>", "<!DOCTYPE html>\n<!-- Bản sao của app/index.html để link gốc mở thẳng ứng dụng. Sửa app/index.html xong thì chép lại file này. -->", 1)
(root / "index.html").write_text(out, encoding="utf-8")
print("Đã chép app/index.html → index.html")
