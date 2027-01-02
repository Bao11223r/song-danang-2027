/* Vẽ biểu tượng app "Việt Nam" → icons/icon.svg (bản chi tiết) và icons/icon-small.svg (bản gọn cho cỡ dưới 48px).
   Khung 1024. Mọi chi tiết chính nằm trong vòng tròn bán kính 400 quanh tâm để Android cắt tròn cũng không mất.
   Chạy: node scripts/build-icon.mjs, rồi xuất PNG (xem ARCHITECTURE.md). */
import fs from "node:fs";
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(""), r1 = (n) => Math.round(n * 10) / 10;
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const grad = (id, stops, more = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${more}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</linearGradient>`;
const rad = (id, stops) => `<radialGradient id="${id}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;

const DEFS = `<defs>
${grad("sky", [[0, "#0a3d7c"], [.3, "#1f7fb6"], [.52, "#7cc4cf"], [.68, "#ffd9a0"], [.76, "#ffb877"]])}
${rad("halo", [[0, "#fff3c4", .95], [.42, "#ffe39a", .55], [1, "#ffd27a", 0]])}${grad("sun", [[0, "#fff6cf"], [1, "#ffc45c"]])}
${grad("k0", [[0, "#8fb9cb"], [1, "#d9cfc0"]])}${grad("k1", [[0, "#3f8f95"], [1, "#8fc0b8"]])}
${grad("k2", [[0, "#3db07c"], [.45, "#1c7d68"], [1, "#0c4f5a"]])}${grad("k3", [[0, "#57c389"], [.4, "#22876c"], [1, "#0d5560"]])}
${grad("rock", [[0, "#fff2cf", .55], [1, "#fff2cf", 0]], 'x1="1" y1="0" x2="0" y2="0"')}
${grad("mist", [[0, "#fff1d8", 0], [.5, "#fff1d8", 1], [1, "#fff1d8", 0]])}${grad("sea", [[0, "#3cc4bf"], [.3, "#169aa6"], [1, "#064a68"]])}${grad("w1", [[0, "#1fa9b0"], [1, "#0b6c84"]])}${grad("w2", [[0, "#138a9b"], [1, "#07536f"]])}${grad("w3", [[0, "#0c6c86"], [1, "#043a57"]])}
${grad("sailA", [[0, "#ffb04e"], [.5, "#f2603a"], [1, "#c93a26"]], 'x1="0" y1="0" x2="1" y2="1"')}${grad("sailB", [[0, "#ffd36e"], [.6, "#f6873f"], [1, "#db5130"]], 'x1="0" y1="0" x2="1" y2="1"')}
${grad("hull", [[0, "#a8612f"], [.5, "#7b3f20"], [1, "#4b2213"]])}${rad("lamp", [[0, "#ffe9a0", .95], [1, "#ffb648", 0]])}
${grad("petal", [[0, "#ff8db4"], [1, "#ffe3ec"]])}${grad("leaf", [[0, "#3fae74"], [1, "#0f6a58"]])}
<clipPath id="sky-c"><path d="M0 0h1024v700H0z"/></clipPath></defs>`;

// Núi đá vôi: thân, mảng sáng bên có nắng, khe đá dọc, cụm cây trên đỉnh và chân
function karst(x, base, w, h, fill, { light = 1, tree = "#1f8a5f", detail = true } = {}) {
  const L = x - w / 2, R = x + w / 2, top = base - h;
  const body = `M${L} ${base}C${L + w * .02} ${base - h * .5} ${L + w * .08} ${base - h * .74} ${L + w * .22} ${base - h * .84}C${L + w * .32} ${top - h * .02} ${L + w * .5} ${top - h * .04} ${L + w * .6} ${base - h * .9}C${L + w * .72} ${base - h * .86} ${L + w * .8} ${base - h * .68} ${L + w * .84} ${base - h * .5}C${L + w * .93} ${base - h * .4} ${R} ${base - h * .2} ${R} ${base}Z`;
  const id = `c${r1(x)}-${r1(h)}`.replace(/\./g, "_");
  if (!detail) return `<path d="${body}" fill="url(#${fill})"/>`;
  const cracks = many(7, (i) => { const cx = L + w * (.16 + i * .105), y0 = base - h * (.72 - Math.abs(i - 2.6) * .07), len = h * (.24 + rnd() * .26); return `<path d="M${r1(cx)} ${r1(y0)}q${r1(-5 + rnd() * 12)} ${r1(len * .4)} ${r1(-4 + rnd() * 8)} ${r1(len)}" stroke="#06343d" stroke-width="${r1(3 + rnd() * 3)}" opacity=".26" fill="none" stroke-linecap="round"/><path d="M${r1(cx + 7)} ${r1(y0 + 12)}q${r1(-4 + rnd() * 10)} ${r1(len * .35)} 1 ${r1(len * .8)}" stroke="#fff3cf" stroke-width="2.600" opacity=".3" fill="none" stroke-linecap="round"/>`; });
  const bush = (n, y0, spread, size, o) => many(n, (i) => { const t = (i + .5) / n; if (y0(t) > .2 && y0(t) < .52) return ""; const px = L + w * (.5 + (t - .5) * spread), py = base - h * y0(t); return `<circle cx="${r1(px)}" cy="${r1(py)}" r="${r1(size * (.7 + rnd() * .7))}" fill="${i % 3 ? tree : "#58c98d"}" opacity="${o}"/>`; });
  return `<clipPath id="${id}"><path d="${body}"/></clipPath><path d="${body}" fill="url(#${fill})"/><g clip-path="url(#${id})"><path d="M${light > 0 ? R : L} ${top - 10}v${h + 20}H${x + light * w * .02}q${light * w * .09}-${h * .5} ${light * -w * .04}-${h}z" fill="url(#rock)"${light > 0 ? "" : ` transform="translate(${2 * x} 0) scale(-1 1)"`} opacity=".62"/>${cracks}${bush(26, (t) => .87 - Math.pow(Math.abs(t - .42) * 1.55, 2.2), .86, h * .036, .95)}${bush(18, () => .03 + rnd() * .08, 1, h * .038, .9)}</g>`;
}
// Dải sóng: nét lượn đều, viền bọt sáng và vảy sóng bên trong
function wave(y, amp, n, fill, foam, dx = 0) {
  const s = 1224 / n, d = `M${-100 + dx} ${y}` + many(n, () => `q${r1(s * .25)}-${amp} ${r1(s * .5)} 0t${r1(s * .5)} 0`);
  return `<path d="${d}V1030H-200z" fill="url(#${fill})"/><path d="${d}" fill="none" stroke="#e9fffb" stroke-width="${foam}" opacity=".85" stroke-linecap="round"/><path d="${d}" transform="translate(0 ${foam * 2.6})" fill="none" stroke="#bff3ee" stroke-width="${r1(foam * .45)}" opacity=".5"/>`;
}
const scale = (x, y, s, o) => `<path d="M${x - s} ${y}q${s}-${r1(s * .9)} ${s * 2} 0M${r1(x - s * .55)} ${r1(y + 2)}q${r1(s * .55)}-${r1(s * .5)} ${r1(s * 1.1)} 0" fill="none" stroke="#aef0ea" stroke-width="5" stroke-linecap="round" opacity="${o}"/>`;

// Cánh buồm nan: mép cong, nan tre, đường may và mảng sáng
function sail(pts, fill, n) {
  const [[ax, ay], [bx, by], [cx, cy], [dx, dy]] = pts, id = `s${ax}`, lerp = (p, q, t) => p + (q - p) * t;
  const outline = `M${ax} ${ay}Q${bx + (dx < ax ? -18 : 22)} ${(by + ay) / 2 - 14} ${bx} ${by}Q${dx < ax ? dx - 34 : dx + 36} ${(by + dy) / 2 + 6} ${dx} ${dy}Q${(dx + cx) / 2} ${cy + 20} ${cx} ${cy}Z`;
  const ribs = many(n, (i) => { const t = (i + 1) / (n + 1), x1 = lerp(ax, cx, t), y1 = lerp(ay, cy, t), side = t < .42 ? [lerp(ax, bx, t / .42), lerp(ay, by, t / .42)] : [lerp(bx, dx, (t - .42) / .58), lerp(by, dy, (t - .42) / .58)], ex = side[0] + (dx < ax ? -16 : 18) * Math.sin(Math.PI * t), ey = side[1]; return `<path d="M${r1(x1)} ${r1(y1)}Q${r1((x1 + ex) / 2)} ${r1((y1 + ey) / 2 + 9)} ${r1(ex)} ${r1(ey)}" stroke="#7f2317" stroke-width="6" fill="none" opacity=".72"/><path d="M${r1(x1)} ${r1(y1 - 5)}Q${r1((x1 + ex) / 2)} ${r1((y1 + ey) / 2 + 4)} ${r1(ex)} ${r1(ey - 5)}" stroke="#ffe2a6" stroke-width="2.500" fill="none" opacity=".7"/>`; });
  return `<clipPath id="${id}"><path d="${outline}"/></clipPath><path d="${outline}" fill="url(#${fill})"/><g clip-path="url(#${id})"><path d="M${ax} ${ay}L${cx} ${cy}h${dx < ax ? -34 : 34}L${ax + (dx < ax ? -6 : 6)} ${ay}z" fill="#fff" opacity=".2"/>${ribs}</g><path d="${outline}" fill="none" stroke="#6b1d14" stroke-width="5" stroke-linejoin="round" opacity=".75"/>`;
}
const boat = `<g>
<path d="M500 668V302" stroke="#4b2213" stroke-width="13" stroke-linecap="round"/><path d="M496 668V310" stroke="#b97a45" stroke-width="3.500"/><path d="M636 676V408" stroke="#4b2213" stroke-width="10" stroke-linecap="round"/>
<path d="M500 312L306 690M500 312L726 676M636 414L742 664" stroke="#5a3320" stroke-width="3" opacity=".75"/>
${sail([[490, 334], [372, 408], [490, 646], [344, 622]], "sailA", 6)}${sail([[512, 348], [614, 420], [512, 648], [622, 630]], "sailB", 5)}${sail([[644, 432], [704, 486], [644, 650], [716, 636]], "sailA", 4)}
<path d="M500 302q26-20 50-4t44-8q-10 24-46 24t-48 6z" fill="#e5322d"/><path d="M500 302q26-20 50-4t44-8" fill="none" stroke="#ff9a7d" stroke-width="3.500"/><circle cx="500" cy="298" r="8" fill="#ffd36e"/>
<path d="M288 664C360 640 430 650 512 650S690 640 762 640C704 696 604 706 512 706S352 700 288 664Z" fill="#5a2c17"/><path d="M322 664C400 650 620 662 724 650M336 676C420 664 600 674 706 664" fill="none" stroke="#a5673a" stroke-width="4" opacity=".7"/>
<path d="M288 664C352 700 420 706 512 706S704 696 762 640C758 706 716 778 660 786H384C330 776 296 722 288 664Z" fill="url(#hull)"/>
<path d="M288 664C352 700 420 706 512 706S704 696 762 640" fill="none" stroke="#f0b56a" stroke-width="10" stroke-linecap="round"/><path d="M300 694C364 726 430 732 512 732S690 724 752 676M316 724C378 750 440 756 512 756S672 750 736 712" fill="none" stroke="#3a180c" stroke-width="4" opacity=".65"/><path d="M302 688C364 720 430 725 512 725S690 717 752 669" fill="none" stroke="#d48f54" stroke-width="2.500" opacity=".8"/>
${many(9, (i) => `<circle cx="${352 + i * 40}" cy="${r1(741 - Math.pow(i - 4, 2) * .9)}" r="4" fill="#f0c282" opacity=".85"/>`)}
<path d="M716 690q18-4 28-18-2 20-20 30z" fill="#fff6df"/><circle cx="728" cy="689" r="5" fill="#1c1410"/><path d="M320 700q-14-6-20-20 2 20 14 30z" fill="#fff6df"/><circle cx="312" cy="697" r="4.500" fill="#1c1410"/>
<path d="M548 694v-34q0-20 34-20t34 20v32z" fill="#8a4a26"/><path d="M540 662q8-32 42-32t42 32q-42-15-84 0z" fill="#d79a55"/><path d="M548 656q34-20 68 0M556 648q26-14 52 0" stroke="#8a5327" stroke-width="3" fill="none"/>
<g><path d="M428 700l6-44q2-14 14-14t14 14l6 44z" fill="#1d6f8a"/><path d="M434 668l-16 20M462 668l20 12" stroke="#f0bf8f" stroke-width="8" stroke-linecap="round"/><path d="M484 612L414 716" stroke="#c48a4e" stroke-width="5" stroke-linecap="round"/><path d="M437 662h22" stroke="#9fd3de" stroke-width="3"/><circle cx="448" cy="632" r="13" fill="#f0bf8f"/><path d="M416 634q20-8 32-36 12 28 32 36-32 11-64 0z" fill="#ffe3a3"/><path d="M416 634q20-8 32-36 12 28 32 36M428 629q20 7 40 0M436 620q12 5 24 0" fill="none" stroke="#b9843c" stroke-width="3"/></g>
<circle cx="352" cy="640" r="46" fill="url(#lamp)"/><path d="M352 600v14M352 664v16" stroke="#8b2a1a" stroke-width="4"/><ellipse cx="352" cy="639" rx="21" ry="24" fill="#e8372c"/><path d="M343 618q-8 21 0 42M352 616v46M361 618q8 21 0 42" stroke="#ffb29a" stroke-width="2.600" fill="none" opacity=".85"/><path d="M341 616h22M341 663h22" stroke="#ffd36e" stroke-width="7" stroke-linecap="round"/></g>`;

const lotus = (x, y, s, flip = 1) => `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})"><ellipse cx="-62" cy="30" rx="82" ry="23" fill="url(#leaf)"/><path d="M-62 30l-76-4M-62 30l-46-15M-62 30l-6-22M-62 30l44-15M-62 30l76-2M-62 30l-34 17M-62 30l36 17" stroke="#9fe3b6" stroke-width="2.800" opacity=".65"/><ellipse cx="74" cy="42" rx="62" ry="17" fill="url(#leaf)"/><path d="M74 42l-56-2M74 42l-22-12M74 42l30-11M74 42l54 3" stroke="#9fe3b6" stroke-width="2.600" opacity=".6"/>
${[[-74, 62], [74, 62], [-50, 78], [50, 78], [-25, 92], [25, 92], [0, 98]].map(([a, h]) => `<path transform="rotate(${a * .86} 0 30)" d="M0 30C-27 ${30 - h * .4} -19 ${30 - h * .82} 0 ${30 - h}C19 ${30 - h * .82} 27 ${30 - h * .4} 0 30Z" fill="url(#petal)" stroke="#e85f93" stroke-width="2.800"/><path transform="rotate(${a * .86} 0 30)" d="M0 24V${r1(40 - h)}" stroke="#ff9dbf" stroke-width="2.400" opacity=".8"/>`).join("")}</g>`;
const bird = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-34-6Q-16-24 0 0 16-24 34-6 16-12 0 10-16-12-34-6z" fill="#fff" opacity=".95"/>`;
const mist = (y, o, h = 26) => `<rect x="-20" y="${y - h}" width="1064" height="${h * 3}" fill="url(#mist)" opacity="${o}"/>`;

const full = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">${DEFS}
<path fill="url(#sky)" d="M0 0h1024v1024H0z"/>
<g clip-path="url(#sky-c)">${many(16, (i) => `<path d="M512 400L${r1(512 + Math.cos(i * Math.PI / 8 + .1) * 900)} ${r1(400 + Math.sin(i * Math.PI / 8 + .1) * 900)}L${r1(512 + Math.cos(i * Math.PI / 8 + .27) * 900)} ${r1(400 + Math.sin(i * Math.PI / 8 + .27) * 900)}z" fill="#fff0c0" opacity=".09"/>`)}</g>
<circle cx="512" cy="400" r="330" fill="url(#halo)"/><circle cx="512" cy="390" r="176" fill="url(#sun)"/><circle cx="512" cy="390" r="176" fill="none" stroke="#fffbe6" stroke-width="5" opacity=".7"/>
<g fill="#fff" opacity=".82"><path d="M150 232q-34 0-34-22t30-26q8-34 46-34 30 0 42 24 12-8 26-6 24 4 26 28 26 2 26 20t-22 16z"/><path d="M742 176q-26 0-26-17t23-20q6-26 35-26 23 0 32 18 9-6 20-5 19 3 20 22 20 1 20 15t-17 13z" opacity=".85"/></g>
${bird(300, 300, 1.05)}${bird(238, 344, .72)}${bird(742, 292, .85)}
${karst(60, 700, 250, 250, "k0", { detail: false })}${karst(960, 700, 260, 280, "k0", { detail: false })}${karst(610, 690, 200, 120, "k0", { detail: false })}${mist(640, .42)}
${karst(160, 712, 250, 330, "k1", { light: 1, tree: "#3a9a80" })}${karst(872, 712, 250, 350, "k1", { light: -1, tree: "#3a9a80" })}${mist(672, .38, 22)}
${karst(262, 726, 236, 372, "k2", { light: 1 })}${karst(776, 726, 220, 318, "k3", { light: -1 })}${mist(700, .34, 20)}
<path d="M-10 704h1044v330H-10z" fill="url(#sea)"/><path d="M420 712h184l60 130H360z" fill="#ffe3a0" opacity=".3"/>${many(7, (i) => `<path d="M${452 - i * 9 + i % 2 * 18} ${722 + i * 11}h${120 + i * 14}" stroke="#fff0bd" stroke-width="5" stroke-linecap="round" opacity="${r1(.75 - i * .07)}"/>`)}
${[[232, 210], [800, 200]].map(([x, w]) => many(6, (i) => `<path d="M${r1(x - w / 2 + i * 13)} ${724 + i * 10}h${r1(w - i * 26)}" stroke="#0a5a5f" stroke-width="6" stroke-linecap="round" opacity="${r1(.5 - i * .07)}"/>`)).join("")}
${boat}
${wave(776, 30, 7, "w1", 8, -20)}${[[120, 828], [300, 836], [716, 832], [900, 826]].map(([x, y]) => scale(x, y, 30, .55)).join("")}
${wave(856, 34, 6, "w2", 9, -96)}${[[92, 912], [232, 924], [420, 918], [600, 924], [940, 914]].map(([x, y]) => scale(x, y, 34, .5)).join("")}
${wave(944, 34, 5, "w3", 9, -30)}${lotus(716, 858, 1.02)}${lotus(286, 884, .74, -1)}
</svg>`;

// Bản gọn: bỏ chi tiết li ti, nét to, vẫn cùng bố cục
const small = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">${DEFS}<path fill="url(#sky)" d="M0 0h1024v1024H0z"/><circle cx="512" cy="390" r="215" fill="url(#sun)"/>
${karst(215, 740, 400, 440, "k2", { detail: false })}${karst(820, 740, 380, 390, "k3", { detail: false })}<path d="M-10 720h1044v320H-10z" fill="url(#w1)"/>
<path d="M494 232L272 676h222z" fill="#f2532f"/><path d="M530 270L764 676H530z" fill="#ffb14a"/><path d="M220 700h600q-24 128-130 142H352Q246 826 220 700z" fill="#6d3419"/><path d="M220 700h600" stroke="#f0b56a" stroke-width="26"/>
<path d="M-60 856q72-52 144 0t144 0 144 0 144 0 144 0 144 0 144 0 144 0V1040H-60z" fill="url(#w3)"/><path d="M-60 856q72-52 144 0t144 0 144 0 144 0 144 0 144 0 144 0 144 0" fill="none" stroke="#dffaf6" stroke-width="24"/></svg>`;
fs.writeFileSync(new URL("../icons/icon.svg", import.meta.url), full); fs.writeFileSync(new URL("../icons/icon-small.svg", import.meta.url), small);
console.log("icon.svg", full.length, "· icon-small.svg", small.length);
