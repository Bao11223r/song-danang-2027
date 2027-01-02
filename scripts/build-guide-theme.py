"""Sinh app/guide.css (sáng) và app/guide-dark.css (tối): đổi màu chủ đạo của cả app theo nhân vật đang mở, từ chính các file CSS sáng và tối.
   Chạy lại sau build-dark.py mỗi khi sửa màu:  python3 scripts/build-guide-theme.py   (--check: chỉ kiểm tra)
   Cách làm: mọi màu xanh biển được giữ nguyên độ sáng, chỉ thay sắc bằng --gh của nhân vật (hue trong app/system.js),
   nên độ tương phản chữ không đổi và thêm nhân vật mới không phải viết thêm CSS."""
import importlib.util, math, pathlib, re, sys
spec = importlib.util.spec_from_file_location("dark", pathlib.Path(__file__).with_name("build-dark.py")); D = importlib.util.module_from_spec(spec); spec.loader.exec_module(D)
LIGHT, DARK = "html[data-guide]:not([data-theme=dark])", "html[data-guide][data-theme=dark]"

def sea(c):
    r, g, b, a, _ = D.parse(c); L, C, h = D.to_lch(r, g, b)
    return C > .009 and 160 < math.degrees(h) % 360 < 232
def turn(c): return f"oklch(from {c} l calc(c*1.25) var(--gh))" if sea(c) else c

def rules(css, pre):
    res, i = [], 0
    while (j := css.find("{", i)) >= 0:
        head = css[i:j].rsplit(";", 1)[-1].strip(); depth, k = 1, j + 1
        while depth: depth += css[k] == "{"; depth -= css[k] == "}"; k += 1
        body, i = css[j + 1:k - 1], k
        if head.startswith("@"):
            if head.startswith(("@media", "@supports")) and "print" not in head:
                inner = rules(body, pre)
                if inner: res.append(head + "{" + "".join(inner) + "}")
            continue
        sels = [s for s in D.split(head) if not re.search(r"postcard|login-|\.auth|song-|data-g=|fund-sea-scene|beach-video", s)]
        ds = [(p, D.COLOR.sub(lambda m: turn(m.group(0)), v)) for p, v in D.decl_list(body) if D.PROPS.match(p) and not p.startswith("--guide") and "url(" not in v]
        # Chép đủ mọi khai báo màu (kể cả màu không đổi) theo đúng thứ tự gốc; :where không tăng độ ưu tiên, nên luật nào thắng ở bản gốc vẫn thắng ở đây
        fix = lambda s: re.sub(r"^(html\[data-theme=dark\]|:root|html)", pre, s, count=1) if re.match(r"html|:root", s) else f":where({pre}) {s}"
        if sels and ds: res.append(",".join(map(fix, sels)) + "{" + ";".join(f"{p}:{v}" for p, v in ds) + "}\n")
    return res

def build():
    read = lambda f: re.sub(r"/\*.*?\*/", "", (D.APP / f).read_text("utf-8"), flags=re.S)
    files = [f for f in re.findall(r'href="([\w-]+\.css)', (D.APP / "index.html").read_text("utf-8")) if not f.startswith(("login-", "native", "desktop", "look", "guide-act", "vote"))]
    wrap = lambda body: "/* Tự sinh bởi scripts/build-guide-theme.py. Đừng sửa tay. */\n@supports (color:oklch(from red l c h)){\n" + body + "}\n"
    return {"guide.css": wrap("".join("".join(rules(read(f), LIGHT)) for f in files)), "guide-dark.css": wrap("".join(rules(read("dark.css"), DARK)))}

if __name__ == "__main__":
    for name, css in build().items():
        target = D.APP / name
        if "--check" in sys.argv:
            if not target.exists() or target.read_text("utf-8") != css: sys.exit(name + " chưa cập nhật: chạy python3 scripts/build-guide-theme.py")
        else: target.write_text(css, "utf-8"); print(f"Đã sinh {name} ({len(css) // 1024} KB)")
