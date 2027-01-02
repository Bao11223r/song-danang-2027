"""Sinh app/dark.css (giao diện tối) từ các file CSS sáng, để hai giao diện không lệch nhau.
   Chạy lại sau mỗi lần sửa màu:  python3 scripts/build-dark.py   (thêm --check để chỉ kiểm tra đã cập nhật chưa)
   Cách làm: chép mọi khai báo có màu, thêm tiền tố html[data-theme=dark], rồi đổi độ sáng trong không gian OKLCH:
   nền sáng → nền tối cùng sắc, chữ tối → chữ sáng, viền sáng → viền tối. Nền đậm và nút màu giữ nguyên.
   Phần chỉnh tay nằm ở cuối file này (EXTRA)."""
import math, pathlib, re, sys
APP = pathlib.Path(__file__).resolve().parent.parent / "app"
# Theo đúng thứ tự trong index.html. Bỏ các cảnh vẽ (biển, linh vật) vốn đã có màu riêng.
SKIP = {"native.css", "desktop.css", "look.css", "guide-act.css", "fund-sea.css", "login-motion.css", "login-agent.css", "login-scenes.css", "vote.css", "dark.css"}
FILES = [f for f in re.findall(r'href="([\w-]+\.css)', (APP / "index.html").read_text("utf-8")) if f not in SKIP]
SCENE = re.compile(r"postcard|beach|headline|login-|song-|mascot|countdown-pill|\.tag\b|overview-photo|photo-|fund-sea|sea-|\.tt-|qr|confetti|keyframes|auth-mascot|spark|discovery-hero|\.bird")
PROPS = re.compile(r"^(background(-color|-image)?|color|fill|stroke|caret-color|border(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-color)?|outline(-color)?|box-shadow|text-shadow|--[\w-]+)$")
COLOR = re.compile(r"#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\b(?:white|black)\b")
P = "html[data-theme=dark]"

def parse(c):
    if c == "white": return 1, 1, 1, 1, ""
    if c == "black": return 0, 0, 0, 1, ""
    if c[0] == "#":
        h = c[1:]
        if len(h) in (3, 4): h = "".join(x * 2 for x in h)
        v = [int(h[i:i + 2], 16) / 255 for i in range(0, len(h), 2)]
        return (*v[:3], v[3] if len(v) > 3 else 1, "")
    n = [float(x.rstrip("%")) / (100 if x.endswith("%") else 1) for x in re.findall(r"[\d.]+%?", c)]
    return n[0] / 255, n[1] / 255, n[2] / 255, n[3] if len(n) > 3 else 1, ""

def to_lch(r, g, b):
    f = lambda u: u / 12.92 if u <= .04045 else ((u + .055) / 1.055) ** 2.4
    r, g, b = f(r), f(g), f(b)
    l = (.4122214708 * r + .5363325363 * g + .0514459929 * b) ** (1 / 3)
    m = (.2119034982 * r + .6806995451 * g + .1073969566 * b) ** (1 / 3)
    s = (.0883024619 * r + .2817188376 * g + .6299787005 * b) ** (1 / 3)
    L = .2104542553 * l + .793617785 * m - .0040720468 * s
    A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s
    B = .0259040371 * l + .7827717662 * m - .808675766 * s
    return L, math.hypot(A, B), math.atan2(B, A)

def out(L, C, h, a):
    A, B = C * math.cos(h), C * math.sin(h)
    l, m, s = (L + .3963377774 * A + .2158037573 * B) ** 3, (L - .1055613458 * A - .0638541728 * B) ** 3, (L - .0894841775 * A - 1.291485548 * B) ** 3
    rgb = (4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s)
    f = lambda u: 12.92 * u if u <= .0031308 else 1.055 * u ** (1 / 2.4) - .055
    v = [round(255 * min(1, max(0, f(max(0, u))))) for u in rgb]
    return "#" + "".join(f"{x:02x}" for x in v) + ("" if a >= .999 else f"{round(a * 255):02x}")

BASE_H = math.radians(222)
def bg(c):
    r, g, b, a, _ = parse(c); L, C, h = to_lch(r, g, b)
    if L < .56 or (C > .105 and L < .88): return c
    if C < .06: C, h = max(.032, C * .7), BASE_H  # kem, trắng ngà: về cùng một sắc xanh đêm
    return out(.235 + (1 - L) * .42, min(C * .75, .042), h, a)
def text(c):
    r, g, b, a, _ = parse(c); L, C, h = to_lch(r, g, b)
    if L > .7: return c
    if C < .012: C, h = .02, BASE_H
    return out(min(.95, 1.03 - L * .47), min(C * .8, .11), h, a)
def line(c):
    r, g, b, a, _ = parse(c); L, C, h = to_lch(r, g, b)
    if L < .62: return c
    if C > .105: return c
    return out(.375, min(max(C, .02), .045), h if C >= .012 else BASE_H, a)
def shadow(c):
    a = parse(c)[3]; return out(.08, .01, BASE_H, min(.6, a * 1.6 + .05))

def strong(decls):
    """Nền của luật này được giữ nguyên (nút màu, lớp phủ tối)? Khi đó chữ cũng giữ nguyên."""
    for p, v in decls:
        if p.startswith("background"):
            cs = COLOR.findall(v)
            if cs and bg(cs[0]) == cs[0] and parse(cs[0])[3] > .5: return True
            if "var(--sea)" in v or "var(--coral)" in v or "var(--sun)" in v: return True
    return False

def convert(decls):
    keep, res = strong(decls), []
    for p, v in decls:
        if not PROPS.match(p): continue
        if p.startswith("--"):
            if not COLOR.search(v): continue
            fn = text if re.search(r"ink|muted|text", p) else line if re.search(r"line|border", p) else bg
        elif p in ("color", "fill", "stroke", "caret-color"):
            fn = (lambda c: c) if keep else text
            if not keep: v = v.replace("var(--sea)", "#79d5e0")
        elif p.startswith(("border", "outline")): fn = line
        elif p.endswith("shadow"): fn = shadow
        else: fn = bg
        res.append((p, COLOR.sub(lambda m: fn(m.group(0)), v)))
    return res

def split(sel):
    parts, depth, cur = [], 0, ""
    for ch in sel:
        depth += ch in "(["; depth -= ch in ")]"
        if ch == "," and not depth: parts.append(cur.strip()); cur = ""
        else: cur += ch
    return [*parts, cur.strip()]
def prefix(s):
    if re.match(r":root|html", s): return re.sub(r"^(:root|html)", P, s, count=1)
    return f"{P} {s}"

def decl_list(body):
    items, depth, cur, quote = [], 0, "", ""
    for ch in body:
        if quote: quote = "" if ch == quote else quote
        elif ch in "\"'": quote = ch
        depth += ch == "("; depth -= ch == ")"
        if ch == ";" and not depth and not quote: items.append(cur); cur = ""
        else: cur += ch
    items.append(cur)
    return [(p.strip().lower(), v.strip()) for p, _, v in (i.partition(":") for i in items) if v]

def rules(css):
    """Trả về CSS tối cho một khối (đệ quy qua @media/@supports)."""
    res, i = [], 0
    while (j := css.find("{", i)) >= 0:
        head = css[i:j].rsplit(";", 1)[-1].strip()
        depth, k = 1, j + 1
        while depth: depth += css[k] == "{"; depth -= css[k] == "}"; k += 1
        body, i = css[j + 1:k - 1], k
        if head.startswith("@"):
            if head.startswith(("@media", "@supports")) and "print" not in head:
                inner = rules(body)
                if inner: res.append(head + "{" + "".join(inner) + "}")
            continue
        sels = [prefix(s) for s in split(head) if not SCENE.search(s)]
        ds = convert(decl_list(body)) if sels else []
        if ds: res.append(",".join(sels) + "{" + ";".join(f"{p}:{v}" for p, v in ds) + "}\n")
    return res

EXTRA = """
html[data-theme=dark] .vn-say b{color:color-mix(in oklab,var(--guide) 50%,#fff)}
/* ---------- chỉnh tay ---------- */
html[data-theme=dark]{color-scheme:dark;background:#08151c}
html[data-theme=dark] :is(body,.auth){background:radial-gradient(ellipse at 12% 0%,#0c2c38,transparent 58%),#08151c}
html[data-theme=dark] #chat .messages{background:#0b1a21}
html[data-theme=dark] #chat .msg.bot .bubble{background:#17303b}
html[data-theme=dark] .tabs .tab.active{background:#154a56!important;color:#b9f1f3!important}
html[data-theme=dark] .seg{background:#0c2029}
html[data-theme=dark] .seg button[aria-pressed=true]{background:#1c5866;color:#e6fbfd}
html[data-theme=dark] .auth-tabs{background:#0c2029}
html[data-theme=dark] .auth-tabs .tab-pill{background:#1c5866}
html[data-theme=dark] .auth-tabs .auth-tab.active{color:#e6fbfd}
html[data-theme=dark] .switch{background:#36515c}
html[data-theme=dark] .leader :checked+.switch{background:#d9921d}
html[data-theme=dark] .switch::after{background:#f4fbfc}
html[data-theme=dark] .login-agent-speech{color:#12324a!important}
html[data-theme=dark] .postcard .tag{color:#12324a!important}
html[data-theme=dark] .postcard .headline{color:#12324a}
html[data-theme=dark] .set-actions button,html[data-theme=dark] .chip{background:#143640;color:#bfeaf0;border-color:#2c5662}
html[data-theme=dark] .set-actions button.danger{color:#ffb4ae}
html[data-theme=dark] #overview .overview-details article:not(.fund-sea,.trip-card,.qr-card) button[data-go]{background:#143640;color:#bfeaf0;border-color:#2c5662}
html[data-theme=dark] #overview .fund-sea progress{background:#ffffff40!important}
html[data-theme=dark] #overview .beach-gallery-nav button{background:#073954!important;color:#fff!important}
html[data-theme=dark] #tripDatesInOverview{background:#143640;color:#bfeaf0;border-color:#2c5662}
html[data-theme=dark] :is(img,video){filter:brightness(.94)}
html[data-theme=dark] ::placeholder{color:#8ba6b1;opacity:1}
html[data-theme=dark] :is(input,select,textarea):not([type=checkbox]){background:#0f2832;color:#e3f1f5;border-color:#37535f}
html[data-theme=dark] .drop b,html[data-theme=dark] .field label{color:#a9c3cd}
"""
def build():
    css = "".join("".join(rules(re.sub(r"/\*.*?\*/", "", (APP / f).read_text("utf-8"), flags=re.S))) for f in FILES)
    return "/* Tự sinh bởi scripts/build-dark.py. Đừng sửa tay. */\n" + css + EXTRA

if __name__ == "__main__":
    target, css = APP / "dark.css", build()
    if "--check" in sys.argv:
        sys.exit(0 if target.exists() and target.read_text("utf-8") == css else "dark.css chưa cập nhật: chạy python3 scripts/build-dark.py")
    target.write_text(css, "utf-8")
    print(f"Đã sinh dark.css ({len(css) // 1024} KB) từ {len(FILES)} file")
