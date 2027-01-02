/* Nhân vật của chuyến trên ảnh bìa Tổng quan: Mây, Phố, Đèn, Sen, Lá. Chỉ nhân vật là hình vẽ, phong cảnh là ảnh thật (ov-photos.js).
   FundSea (fund-sea.js) lo giờ, dừng khi khuất màn hình và phát màn mừng; tệp này chỉ vẽ. Chuyển động ở guide-scene.css và guide-act.css.
   Khung 1100×363. Nhân vật vẽ trong khung riêng 400×300 (giống login-cast.js), đặt vào khung bằng at(). */
const GuideScene = (() => {
  const L = (vi, en) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? en : vi;
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const line = (d, c, w = 9, more = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const dot = (x, y, r, c, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${more}/>`;
  const at = (x, y, s, body, cx = 320, cy = 288) => `<g transform="translate(${(x - cx * s).toFixed(1)} ${(y - cy * s).toFixed(1)}) scale(${s})">${body}</g>`;
  const move = (cls, body, o = "50% 50%", i = 0) => `<g class="gs-a ${cls}" style="--o:${o};--i:${i}">${body}</g>`;
  const layer = (cls, body) => `<svg class="gs-l ${cls}" viewBox="0 0 1100 363" preserveAspectRatio="xMidYMid slice">${body}</svg>`;
  const bloom = (x, y, c, r = 4) => `<g transform="translate(${x} ${y})">${many(5, (i) => `<circle r="${(r * .62).toFixed(1)}" cx="${(Math.cos(i * 1.257) * r * .8).toFixed(1)}" cy="${(Math.sin(i * 1.257) * r * .8).toFixed(1)}" fill="${c}"/>`)}${dot(0, 0, (r * .45).toFixed(1), "#ffe27a")}</g>`;
  const wheel = (x, y, r, spoke = "#8c7b80") => move("gs-spin", `${dot(x, y, r, "#2e262b")}${dot(x, y, r * .62, "#e9e2df")}<path d="M${x} ${y - r * .6}v${r * 1.2}M${x - r * .6} ${y}h${r * 1.2}" stroke="${spoke}" stroke-width="2"/>${dot(x, y, r * .2, "#2e262b")}`);
  let count = 0;

  /* ---------- nhân vật (khung 400×300) ---------- */
  // Mặt: liếc, chớp mắt, đổi miệng theo nhịp; ban đêm lim dim rồi ngáp. joy: mắt cười, miệng mở
  function face(x, y, { k = "#21324a", cheek = "#ff8fa0", s = 1, gap = 14, joy = false, acts = true } = {}) {
    const eyes = joy ? line(`M${-gap - 6} 2q6-9 12 0M${gap - 6} 2q6-9 12 0`, k, 3.2)
      : move("gs-blink", move("gs-look", [-gap, gap].map((e) => `<ellipse cx="${e}" rx="6.2" ry="7.8" fill="${k}"/><ellipse cx="${e}" cy="3.6" rx="3.8" ry="2.8" fill="#fff" opacity=".22"/>${dot(e + 2.2, -3, 2.5, "#fff")}${dot(e - 2.2, 2.4, 1.2, "#fff")}`).join("")));
    const open = `<path d="M-8 11h16q-1 12-8 12t-8-12z" fill="${k}"/><path d="M-4.500 19.500q4.500-4 9 0-4.500 5-9 0z" fill="#ff7f8e"/>`;
    const cheeks = (r = 1) => `<ellipse cx="${-gap - 9}" cy="9" rx="${5.6 * r}" ry="${3.6 * r}" fill="${cheek}" opacity=".75"/><ellipse cx="${gap + 9}" cy="9" rx="${5.6 * r}" ry="${3.6 * r}" fill="${cheek}" opacity=".75"/>`;
    const brows = (d = 0) => line(`M${-gap - 6} ${-12 - d}q6-6 12-1M${gap + 6} ${-12 - d}q-6-6-12-1`, k, 2.2), arc = (e) => line(`M${e - 6} 2q6-9 12 0`, k, 3.2);
    const eye = (e, r = 1) => `<ellipse cx="${e}" rx="${6.2 * r}" ry="${7.8 * r}" fill="${k}"/><ellipse cx="${e}" cy="3.6" rx="${3.8 * r}" ry="${2.8 * r}" fill="#fff" opacity=".25"/>${dot(e + 2.2, -3, 2.6 * r, "#fff")}${dot(e - 2.2, 2.4, 1.3 * r, "#fff")}`;
    const base = `${move("gs-brow", brows())}${eyes}${cheeks()}
      ${joy ? open : `<g class="gs-smile">${line("M-7 12q7 8 14 0", k, 2.6)}</g><g class="gs-grin">${open}</g>${move("gs-yawn", `<ellipse cy="16" rx="6" ry="7.5" fill="${k}"/><ellipse cy="20" rx="3.6" ry="2.6" fill="#ff7f8e"/>`)}`}`;
    // Nét mặt theo hành động (guide-act.css chọn nét nào hiện)
    const more = joy || !acts ? "" : [["joy", brows(3) + arc(-gap) + arc(gap) + move("gf-cheek", cheeks(1.2)) + open], ["wink", brows(2) + eye(-gap) + arc(gap) + cheeks(1.1) + `<path d="M-8 11h16q-1 12-8 12t-8-12z" fill="${k}"/><path d="M-2 19h8q0 7-4 7t-4-7z" fill="#ff7f8e"/>`], ["wow", brows(7) + eye(-gap, 1.16) + eye(gap, 1.16) + cheeks() + move("gf-mouth", `<ellipse cy="17" rx="6" ry="7.5" fill="${k}"/><ellipse cy="20" rx="3.4" ry="3" fill="#ff7f8e"/>`)],
      ["puff", brows(3) + line(`M${-gap - 6} 0q6 5 12 0M${gap - 6} 0q6 5 12 0`, k, 3) + move("gf-cheek", cheeks(1.5)) + dot(0, 15, 3.6, k)], ["calm", brows(1) + line(`M${-gap - 6} 0q6 6 12 0M${gap - 6} 0q6 6 12 0`, k, 3) + cheeks(1.15) + line("M-6 13q6 6 12 0", k, 2.6)], ["talk", brows(2) + move("gs-blink", eye(-gap) + eye(gap)) + cheeks() + move("gf-mouth", open, "50% 0")], ["look", move("gs-brow", brows(2)) + move("gf-eyes", eye(-gap) + eye(gap)) + cheeks() + line("M-5 13q5 5 10 0", k, 2.6)]]
      .map(([n, b]) => `<g class="gf gf-${n}">${b}</g>`).join("");
    return `<g transform="translate(${x} ${y}) scale(${s})"><g class="gf-base">${base}</g>${more}</g>`;
  }
  const hand = (x, y, skin, edge) => dot(x, y, 6.8, skin, `stroke="${edge}" stroke-width="1.5"`);
  const WHO = {
    may: {
      skin: ["#dfe7ff", "#92a8e6", "#a9bcf2"], ink: { cheek: "#ff9db0" }, mid: 318,
      legs: `${line("M306 256v20M336 256v20", "#9db2ec", 8)}<path d="M294 282q0-9 9-9h6v9zM330 282v-9h6q9 0 9 9z" fill="#b5532e"/>`,
      body: (f, c) => `${move("gs-sway", `<path d="M352 244q18-4 24 8l-6 3 7 5-8 2 4 6q-16-2-24-14z" fill="${c("wool")}"/><path d="M360 247l10 12M366 246l8 8" stroke="#ffe08a" stroke-width="2"/>`, "0 0")}
        <path d="M276 254c-16 0-22-16-15-28-6-18 10-32 26-28 6-18 34-26 50-10 20-7 38 8 34 24 16 8 14 36-9 42-14 10-72 10-86 0z" fill="${c("may")}" stroke="#92a8e6" stroke-width="2"/><path d="M268 218q-2-10 10-13M344 250q12 0 17-10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/>
        <path d="M280 246q36 14 76-2l2 10q-40 18-80 2z" fill="${c("wool")}"/><path d="M284 252l5 5 5-4 5 5 5-4 5 5 5-5 5 4 5-5 5 4 5-5 5 3 5-5 5 2 4-5" fill="none" stroke="#ffe08a" stroke-width="2"/>
        <path d="M284 200q2-32 36-32t34 30q-34-15-70 2z" fill="${c("wool")}"/><path d="M281 203q37-20 76-3l1-9q-38-16-78 3z" fill="#fff3dc"/><path d="M291 190l6-7 6 6 6-8 6 7 6-8 6 7 6-7 6 8 6-6" fill="none" stroke="#ffe08a" stroke-width="2.5" stroke-linejoin="round"/>${move("gs-sway", dot(320, 165, 9, "#fff") + dot(317, 162, 4, "#fff3dc"), "50% 100%")}<path d="M281 200l-4 16q8 3 10-4v-15zM357 198l5 15q-7 4-11-3l-1-14z" fill="#e2603b"/>${face(314, 219, f)}`,
      up: [[268, 236, 250, 206], [366, 234, 384, 204]],
    },
    pho: {
      skin: ["#ffdb9c", "#c96a2b", "#f0a052"], ink: { s: .92, gap: 13 }, mid: 303,
      legs: `${line("M292 236v38M314 236v38", "#f0a052", 9)}<path d="M279 284q-1-11 9-11h10v11zM308 284v-11h10q10 0 9 11z" fill="#fff" stroke="#ef5a3c" stroke-width="2"/>`,
      body: (f, c) => `<path d="M270 184L302 156l34 28z" fill="${c("roof")}" stroke="#7c2c14" stroke-width="1.5"/><path d="M276 180h54M284 172h37M292 165h20" stroke="#f08a5e" stroke-width="2" opacity=".7"/><rect x="316" y="156" width="9" height="15" rx="2" fill="#8a3217"/>
        <rect x="274" y="183" width="58" height="57" rx="12" fill="${c("wall")}" stroke="#c96a2b" stroke-width="1.5"/><path d="M272 186q30-11 62 0" fill="none" stroke="#3a2f36" stroke-width="4"/><rect x="284" y="175" width="18" height="12" rx="6" fill="#bff0f2" stroke="#3a2f36" stroke-width="2.5"/><rect x="306" y="175" width="18" height="12" rx="6" fill="#bff0f2" stroke="#3a2f36" stroke-width="2.5"/><path d="M288 180l5-3m17 3l5-3" stroke="#fff" stroke-width="2"/>
        ${face(303, 205, f)}<path d="M274 226q30 9 58 0v7q-28 9-58 0z" fill="#3b6fb8"/><path d="M280 229l4 6m7-5l4 6m8-6l2 6m9-6l1 6m9-7l2 5" stroke="#fff" stroke-width="2"/>`,
      up: [[277, 220, 259, 194], [329, 220, 347, 194]],
    },
    den: {
      skin: ["#ffc3a8", "#9c1f28", "#d84236"], ink: { k: "#3a1010", cheek: "#ffd0b5" }, mid: 320,
      legs: `${line("M306 252v18M334 252v18", "#f2efe6", 10)}<path d="M292 279q0-8 9-8h10v8zM329 279v-8h10q9 0 9 8z" fill="#7a2e22"/>`,
      body: (f, c) => `<path d="M286 236q34 14 68 0l8 24q-42 12-84 0z" fill="${c("dress")}"/><path d="M281 255q39 12 78 0" fill="none" stroke="#ffe08a" stroke-width="2.5"/>${bloom(300, 249, "#ffe08a")}${bloom(340, 249, "#ffe08a")}${bloom(320, 253, "#ffb0d0")}
        <ellipse class="gs-glow" cx="320" cy="210" rx="66" ry="54" fill="${c("halo")}"/><ellipse cx="320" cy="210" rx="46" ry="35" fill="${c("den")}" stroke="#9c1f28" stroke-width="2"/><path d="M320 176v69M297 181q-18 29 0 58M343 181q18 29 0 58M282 190q-8 20 0 40M358 190q8 20 0 40" fill="none" stroke="#ffc3a8" stroke-width="2" opacity=".5"/><path d="M286 194q7-11 20-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>
        <path d="M298 239h44v7h-44z" fill="#eeb43c"/><path d="M294 183q-3-25 26-25t26 25q-26-11-52 0z" fill="#234f96"/>${[["M292 182q28-14 56 0", "#3f7fd0"], ["M294 175q26-13 52 0", "#2c61b2"], ["M297 168q23-12 46 0", "#3f7fd0"]].map(([d, k]) => line(d, k, 7.5)).join("")}<path d="M293 179q27-13 54 0M295 172q25-12 50 0" fill="none" stroke="#ffe08a" stroke-width="1.3"/>${bloom(320, 172, "#ffe08a", 5)}${face(319, 210, f)}`,
      up: [[280, 224, 260, 194], [360, 224, 380, 194]],
    },
    sen: {
      skin: ["#ffe3f0", "#d2609a", "#ee8fbb"], ink: { k: "#4a1f38", s: .95 }, mid: 326,
      legs: `${line("M312 242v32M340 242v32", "#ee8fbb", 9)}<path d="M298 284q0-10 10-10h10v10zM334 284v-10h10q10 0 10 10z" fill="#3d9a58"/>`,
      body: (f, c) => `<path d="M298 244q28 8 56 0l4 18h-64z" fill="#3d9a58"/>
        <path d="M276 226q2-26 20-31l8 44q-22 3-28-13zM376 226q-2-26-20-31l-8 44q22 3 28-13z" fill="${c("petal")}" stroke="#c94f8c" stroke-width="1.2"/><path d="M288 206q6-20 20-26l8 52zM364 206q-6-20-20-26l-8 52z" fill="${c("petal")}" stroke="#c94f8c" stroke-width="1.2"/>
        <path d="M326 168q32 30 28 52-4 24-28 24t-28-24q-4-22 28-52z" fill="${c("sen")}" stroke="#d2609a" stroke-width="1.5"/>${face(325, 214, f)}
        <path d="M301 234q25 12 50 0l2 8q-27 13-54 0z" fill="#fff"/><path d="M303 237l5 7m4-5l4 7m5-6l3 7m6-7l1 7m8-8v7m9-9l-1 7M301 239q25 11 51 0" fill="none" stroke="#2c2c3c" stroke-width="1.8"/>
        ${move("gs-hat", `<path d="M326 156l42 36q-42 14-84 0z" fill="${c("straw")}" stroke="#b98638" stroke-width="1.5"/><path d="M310 170q16 6 32 0M297 181q29 10 58 0" fill="none" stroke="#c4913f" stroke-width="1.5"/><path d="M326 158l-22 36M326 158l22 36M326 158v40" stroke="#c4913f" stroke-width="1" opacity=".6"/>`, "50% 90%")}<path d="M300 194q-1 32 24 38M352 194q1 32-24 38" fill="none" stroke="#d8468a" stroke-width="2"/>`,
      up: [[298, 236, 268, 212], [354, 236, 384, 212]],
    },
    la: {
      skin: ["#d3f28b", "#2f7d45", "#57b05f"], ink: { k: "#173a24" }, mid: 320,
      back: (c) => `<path d="M340 206q34-8 40 12v28q-2 12-16 12h-24z" fill="${c("pack")}" stroke="#a8431d" stroke-width="1.5"/><rect x="356" y="228" width="20" height="18" rx="5" fill="#ffc078"/><path d="M356 234h20" stroke="#a8431d" stroke-width="2"/><rect x="338" y="192" width="42" height="13" rx="6.5" fill="#3b6fb8"/><path d="M350 192v13m18-13v13" stroke="#ffe08a" stroke-width="3"/>`,
      legs: `${line("M308 250v24M334 250v24", "#3f9150", 9)}<path d="M292 286q-1-13 9-13h12v13zM329 286v-13h12q10 0 9 13z" fill="#8a5734"/><path d="M291 284h23v4h-23zM328 284h23v4h-23z" fill="#43281a"/>`,
      body: (f, c) => `<path d="M320 156q48 24 42 64-5 34-42 36-37-2-42-36-6-40 42-64z" fill="${c("la")}" stroke="#2f7d45" stroke-width="2"/><path d="M320 162v22M320 178l-15 9M320 178l15 9M320 254v-10M320 250l-18-9M320 250l18-9M284 222q-2-16 5-26" fill="none" stroke="#2f7d45" stroke-width="2.2" stroke-linecap="round" opacity=".5"/><path d="M288 200q4-14 16-22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/>
        <path d="M293 236q27 11 54 0v7q-27 11-54 0z" fill="#ef5a3c"/><path d="M314 242l-6 13 9-3 5 7 2-16z" fill="#d8432b"/>${[300, 312, 328, 340].map((x) => dot(x, 241.5, 1.5, "#fff")).join("")}
        <path d="M283 194q37-18 74 0l-3 8q-34-15-68 0z" fill="#8a5734"/>${dot(320, 190, 8.5, "#ffe08a", 'stroke="#43281a" stroke-width="2.5"')}${dot(318, 188, 3.4, "#fff")}${face(320, 218, f)}`,
      up: [[282, 232, 262, 204], [358, 232, 378, 204]],
    },
  };
  const DEFS = (c) => [["may", "#ffffff", "#b4c5f6"], ["wool", "#ff9f5c", "#e2603b"], ["wall", "#ffdb9c", "#f0883e"], ["roof", "#d9603a", "#96371b"], ["bike", "#3fc4b6", "#16887f"], ["den", "#ff8a66", "#c22b30"], ["dress", "#3f7fd0", "#234f96"], ["sen", "#ffe3f0", "#ef7fb3"], ["petal", "#ffbfdc", "#dc5f9c"], ["straw", "#fff0c2", "#dca850"], ["wood", "#b67a45", "#7a4a26"], ["la", "#d3f28b", "#43a053"], ["pack", "#ff9f4d", "#d4582a"]]
    .map(([k, a, b]) => `<linearGradient id="${c(k, 1)}" x2=".3" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join("")
    + [["halo", "#ffcf6b", .85], ["sun", "#ffe9a8", .9], ["moon", "#dcecff", .55]].map(([k, v, o]) => `<radialGradient id="${c(k, 1)}"><stop stop-color="${v}" stop-opacity="${o}"/><stop offset="1" stop-color="${v}" stop-opacity="0"/></radialGradient>`).join("");

  const arm = (w, [x, y, X, Y]) => { const [skin, edge, sleeve] = WHO[w].skin; return line(`M${x} ${y}Q${(x + X) / 2 + (X < x ? -7 : 7)} ${y} ${X} ${Y + 4}`, sleeve, 9) + hand(X, Y, skin, edge); };
  const figure = (w, c, { joy = false, legs = true, arms = true } = {}) => { const a = WHO[w]; return `${a.back?.(c) || ""}${legs ? a.legs : ""}${a.body({ ...a.ink, joy }, c)}${arms ? move("gs-armup", arm(w, a.up[0]), "100% 100%") + move("gs-armup", arm(w, a.up[1]), "0 100%", 1) : ""}`; };
  const TINT = { may: "#e2603b", pho: "#2aa9a0", den: "#d8433a", sen: "#e0569a", la: "#3f9a4c" };
  const zzz = (x, y) => `<g class="gs-on gs-night">${[0, 1, 2].map((i) => move("gs-z", line(`M${x + i * 17} ${y - i * 15}h${9 + i * 3}l-${9 + i * 3} ${10 + i * 3}h${9 + i * 3}`, "#e8f0ff", 3.4), "50% 50%", i)).join("")}</g>`;

  /* ---------- màn mừng đủ quỹ của từng nhân vật: xe, thuyền, khinh khí cầu. stand: chỗ đứng [x, y, cỡ] trong khung ---------- */
  const lamp = (x, y, r, k, i = 0) => `<g transform="translate(${x} ${y})">${move("gs-hang", `${line(`M0 ${-r * 1.5}v${r * .6}`, "#7c5a2e", 2)}<path d="M${-r * .4} ${-r}h${r * .8}v${r * .25}h-${r * .8}z" fill="#dd9a1f"/><ellipse rx="${r}" ry="${r * .85}" fill="${k}"/><ellipse class="gs-lit" rx="${r}" ry="${r * .85}" fill="#fff2b8" fill-opacity=".38"/><path d="M0-${r * .8}v${r * 1.6}M-${r * .45}-${r * .74}q-${r * .5} ${r * .74} 0 ${r * 1.48}M${r * .45}-${r * .74}q${r * .5} ${r * .74} 0 ${r * 1.48}" fill="none" stroke="#fff" stroke-width="1.5" opacity=".5"/><path d="M${-r * .4} ${r * .76}h${r * .8}v${r * .22}h-${r * .8}z" fill="#dd9a1f"/>${line(`M-3 ${r * 1.1}v${r * .5}M3 ${r * 1.1}v${r * .5}`, "#dd9a1f", 2)}`, "50% 0", i)}</g>`;
  const WORLD = {
    may: {
      ride: (c) => at(550, 346, .88, `${line("M496 196L528 268M604 196L572 268M550 206v62", "#8a5a33", 3)}<path d="M550 2q92 0 92 88 0 62-66 112h-52q-66-50-66-112 0-88 92-88z" fill="#ef5a3c"/><path d="M550 2q-34 0-34 88 0 66 20 112h28q20-46 20-112 0-88-34-88z" fill="#ffc94d"/><path d="M550 2q-66 6-72 88 0 62 46 112h-0q-66-50-66-112 0-88 92-88z" fill="#2aa9a0"/><path d="M550 2q66 6 72 88 0 62-46 112 66-50 66-112 0-88-92-88z" fill="#2aa9a0"/><path d="M461 110q89 34 178 0" fill="none" stroke="#fff3dc" stroke-width="9"/><path d="M466 116l12 6 11-4 11 9 12-5 12 7 13-5 13 6 13-6 13 5 12-7 12 5 11-9 11 4 12-6" fill="none" stroke="#e2603b" stroke-width="3"/>${move("gs-flame", '<path d="M550 204q12 14 0 30-12-16 0-30z" fill="#ffd34d"/>', "50% 100%")}
        ${at(550, 336, .98, figure("may", c, { joy: true, legs: false }))}<path d="M502 288h96l-9 56q-39 9-78 0z" fill="#c98f4f"/><path d="M500 282h100v12h-100z" fill="#7a4a26"/><path d="M504 306h92M507 322h86M524 294l4 50M550 294v54M576 294l-4 50" stroke="#94622f" stroke-width="3"/>${line("M500 292q-16 14-10 34", "#ffc94d", 4)}<path d="M484 322l14 2-9 14z" fill="#ef5a3c"/>`, 550, 352),
      stand: [300, 292, 1.72],
    },
    pho: {
      ride: (c) => at(550, 346, 1.32, `${move("gs-dust", dot(212, 276, 6, "#fff") + dot(200, 270, 8, "#fff") + dot(188, 276, 5, "#fff"), "100% 100%")}<rect x="220" y="212" width="36" height="30" rx="5" fill="#ef5a3c"/><rect x="220" y="212" width="36" height="8" rx="4" fill="#ff8a66"/>${dot(238, 231, 7.5, "#fff3dc")}<path d="M224 198h28v14h-28z" fill="#e9a326"/>
        ${move("gs-sway", '<path d="M268 222q-18-8-26 3l7 2-7 6 9 1q12 4 20-4z" fill="#3b6fb8"/>', "100% 0")}${WHO.pho.body({ ...WHO.pho.ink, joy: true }, c)}
        <path d="M232 262q2-20 24-20h54q8 0 12 10l3 10h10l4-36 10 1 6 35q2 12-9 12h-30q-8-16-22-16h-20q-12 0-14 16h-28z" fill="${c("bike")}"/><path d="M258 239h52q3 7-4 7h-50q-5-4 2-7z" fill="#5a3a2a"/>${dot(354, 236, 6, "#fff3b8", 'stroke="#fff" stroke-width="2"')}<path class="gs-lit" d="M358 232l64 30-64-14z" fill="#ffefae" fill-opacity=".6"/>${line("M296 240q16 2 18 18", "#f0a052", 9)}<path d="M308 268q-2-9 6-9h8q6 2 7 9z" fill="#fff" stroke="#ef5a3c" stroke-width="2"/>${line("M346 232l-5-22-9-3", "#3a2f36", 4)}
        <path d="M352 222l-3-15 8 6h9l8-6-2 15z" fill="#f7a94b"/><path d="M350 213q12-7 24 1 2 15-12 15t-12-16z" fill="#f7a94b"/>${dot(357, 217, 1.8, "#43281a")}${dot(367, 217, 1.8, "#43281a")}<path d="M347 226h31l-4 18h-22z" fill="#d9a86a"/>${line("M322 222q9 2 12-13", "#f0a052", 8.5)}${hand(334, 208, "#ffdb9c", "#c96a2b")}${move("gs-armup", line("M278 222q-14-2-15-20", "#f0a052", 8.5) + hand(263, 199, "#ffdb9c", "#c96a2b"), "100% 100%")}${wheel(252, 274, 16)}${wheel(350, 274, 16)}`, 300, 290),
      stand: [290, 292, 1.86],
    },
    den: {
      sky: () => many(7, (i) => `<g transform="translate(${[120, 250, 380, 560, 700, 850, 990][i]} ${[300, 330, 290, 320, 300, 335, 310][i]}) scale(${[.8, 1, .65, .9, .7, 1, .8][i]})">${move("gs-rise", `<ellipse cy="-20" rx="44" ry="46" fill="#ffb547" opacity=".35"/><path d="M-20 0q-8-44 4-52h32q12 8 4 52z" fill="#ffb04d"/><path d="M-10 0q-4-40 2-50h16q6 10 2 50z" fill="#ffe39a"/><path d="M-20 0h40v5h-40z" fill="#c9702a"/>`, "50% 50%", i)}</g>`),
      ride: (c) => at(560, 352, 1.3, `<path d="M212 196q6-52 60-46l12 10-16 62h-50z" fill="#2c61b2"/><path d="M212 196q6-52 60-46" fill="none" stroke="#ffe08a" stroke-width="4"/>${move("gs-wave2", `${dot(366, 168, 10, "#f4c99a")}<path d="M346 166l20-20 20 20q-20 7-40 0z" fill="#e6c27a"/><path d="M352 180q14-7 27 0l5 34h-36z" fill="#8a4a30"/>${line("M354 190l-26 12", "#f4c99a", 6)}`, "50% 100%")}
        <g transform="translate(-58 -16)">${figure("den", c, { joy: true, legs: false })}</g><path d="M208 236q50 14 100-4l8-16 12 4-12 38q-60 12-104-2z" fill="#d8432b"/><path d="M210 240q50 12 98 0" fill="none" stroke="#ffe08a" stroke-width="3"/>${line("M314 238l46 34M314 250l-20 22M344 210l20 62M328 212h20", "#2f8f88", 6)}<path d="M344 206h30v8h-30z" fill="#3a2f36"/>${line("M360 214l-6 30 12 18", "#4b5560", 7)}${wheel(238, 268, 24)}${wheel(366, 268, 24)}${lamp(330, 226, 12, "#ffb52e")}`, 302, 292),
      stand: [294, 292, 1.78],
    },
    sen: {
      boat: (c, fruit = true) => `${fruit ? `${[[236, 250, 10, "#f6a623"], [255, 249, 11, "#e2483d"], [245, 234, 9, "#7cb342"], [276, 250, 9, "#8e4cb5"], [222, 251, 8, "#ffd84d"]].map(([x, y, r, k]) => dot(x, y, r, k)).join("")}<path d="M260 240q8-9 15 0l-3 13h-9z" fill="#e7b34a"/><path d="M267 236q-8-7-5-11 5 2 5 11 0-10 6-12 2 6-6 12z" fill="#3d9a58"/>` : ""}<path d="M184 246q10 32 42 34h118q38-2 52-36-20 10-46 10H232q-28 0-48-8z" fill="${c("wood")}"/><path d="M196 260q12 6 32 6h116q24 0 40-8" fill="none" stroke="#dba36b" stroke-width="3" stroke-linecap="round"/>${dot(196, 254, 3.6, "#fff")}${dot(196, 254, 1.8, "#2c2c3c")}`,
      // Bán trái cây trên xuồng: giơ trái mời khách, vịt con ngồi mũi
      ride(c) {
        const oar = (i) => move("gs-oar", `${line("M344 214l-36 72", "#8a5a33", 5)}<path d="M312 276l-15 23h17l8-20z" fill="#c8935c"/>${line("M352 238q-10 4-20 0M304 238q12 8 18 4", "#ee8fbb", 8.5)}${hand(332, 238, "#ffe3f0", "#d2609a")}`, "80% 0", i);
        return `${at(430, 300, .9, `${dot(300, 212, 17, "#ffd84d")}<path d="M316 210l15 5-14 6z" fill="#f2863a"/>${dot(305, 207, 2.8, "#3a2a10")}<path d="M282 190q18-16 36 0z" fill="#ef5a3c"/><path d="M276 250q0-28 26-28t26 28z" fill="#ffd84d"/>${this.boat(c, false)}${line("M240 246v-66", "#8a5a33", 3)}<path d="M240 182l-34 9 34 12z" fill="#2aa9a0"/>`, 290, 284)}
          ${at(590, 352, 1.38, `${move("gs-splash", [[396, 262, 5], [408, 254, 4], [412, 268, 3.5], [170, 262, 4.5], [158, 256, 3.5], [160, 270, 3]].map(([x, y, k]) => dot(x, y, k, "#e5fbff")).join(""), "50% 100%")}${figure("sen", c, { joy: true, arms: false, legs: false })}${line("M216 246v-82", "#8a5a33", 3.5)}${move("gs-sway", '<path d="M216 164l-40 10 40 15z" fill="#ef5a3c"/>', "100% 50%")}${this.boat(c)}${oar(0)}`, 290, 284)}`;
      },
      stand: [298, 292, 1.78],
    },
    la: {
      ride: (c) => at(550, 352, 1.3, `${move("gs-dust", dot(204, 270, 7, "#cdbb8a") + dot(190, 264, 9, "#cdbb8a") + dot(178, 272, 6, "#cdbb8a"), "100% 100%")}${dot(244, 196, 13, "#9c6640")}<path d="M244 190q9-4 10 5 0 10-10 10t-10-10q1-9 10-5z" fill="#f6d3aa"/>${dot(240, 196, 1.9, "#43281a")}${dot(248, 196, 1.9, "#43281a")}<ellipse cx="244" cy="220" rx="13" ry="15" fill="#9c6640"/>
        <g transform="translate(-20 -22)">${figure("la", c, { joy: true, legs: false })}</g>${line("M352 218l-16-40", "#3a2f36", 5)}<path d="M338 182l15 36" stroke="#bff0f2" stroke-width="7" opacity=".6"/><path d="M212 224h62v12h64l8-14 44 4q18 2 18 18v20H206q-4-40 6-40z" fill="#5f9a3f"/><path d="M212 224h62v12h64l8-14 44 4" fill="none" stroke="#a8d977" stroke-width="4" stroke-linejoin="round"/><path d="M276 238h56v24h-56z" fill="#4c8032"/>${dot(396, 242, 7, "#fff3b8", 'stroke="#fff" stroke-width="2"')}<path class="gs-lit" d="M402 238l60 26-60-12z" fill="#ffefae" fill-opacity=".6"/><path d="M400 256h16v10h-16z" fill="#3a2f36"/>${dot(206, 242, 14, "#2e262b")}${dot(206, 242, 6, "#8c7b80")}<path d="M296 244q14-6 16 8-12 4-16-8z" fill="#d3f28b"/>${wheel(246, 270, 20)}${wheel(364, 270, 20)}`, 306, 292),
      stand: [300, 292, 1.7],
    },
  };
  const TEXT = {
    may: ["Lên núi thôi! ⛰️", "Off to the mountains! ⛰️"], pho: ["Xuống phố thôi! 🛵", "Hit the town! 🛵"], den: ["Đi thắp đèn thôi! 🏮", "Let's light the lanterns! 🏮"],
    sen: ["Về miền Tây thôi! 🛶", "Down to the delta! 🛶"], la: ["Vào rừng thôi! 🌿", "Into the wild! 🌿"],
    pay: ["Mong tới ngày lương để góp tiếp!", "Can't wait for payday to save more!"], full: ["Đủ quỹ rồi! 🎉", "Fully funded! 🎉"],
  };
  const text = (k, tag = "span") => `<${tag} data-gs-text="${k}" data-no-i18n data-keep>${L(...TEXT[k])}</${tag}>`;

  /* ---------- ghép cảnh ---------- */
  const shade = (x, y, s) => `<ellipse cx="${x}" cy="${y}" rx="${(62 * s).toFixed(1)}" ry="${(7 * s).toFixed(1)}" fill="#041420" opacity=".3"/>`;
  function html(p) {
    const g = p.guide, w = WORLD[g], a = WHO[g], n = ++count, c = (k, id) => id ? `gs${n}-${k}` : `url(#gs${n}-${k})`, [x, y, s] = w.stand; // mã màu riêng cho từng lần vẽ
    const acts = GuideAct.draw(a, c, TINT[g], ["idle", "hi", "love", "wow", "dance", ...GuideAct.OWN[g]]);
    return `<div class="gs gs-${g}" data-at="${p.id}" data-no-i18n data-keep><svg class="gs-defs" width="0" height="0"><defs>${DEFS(c)}</defs></svg>
      <div class="fund-sea-work">${layer("gs-work", `${shade(x, y, s)}${at(x, y, s, move("gs-breathe", figure(g, c, { arms: false }) + acts, "50% 100%") + zzz(a.mid + 48, 176), a.mid)}`)}</div>
      <div class="gs-joy">${layer("", `${shade(x, y, s)}<g class="gs-a gs-jump" style="--o:50% 100%">${at(x, y, s, figure(g, c, { joy: true }), a.mid)}</g>`)}</div>
      <div class="fund-sea-payday"><span>📅</span> ${text("pay", "b")}</div>
      <div class="fund-sea-party">${w.sky ? layer("gs-lanterns", w.sky()) : ""}<div class="fund-sea-confetti">${"<i></i>".repeat(9)}</div>
        <div class="fund-sea-car gs-ride">${layer("gs-roll", w.ride(c))}</div>
        <div class="fund-sea-party-caption">${text("full")}${text(g)}</div></div></div>`;
  }
  // Nhân vật đứng riêng, có đủ chân tay: dùng ở đầu trang, thẻ nhắc, thanh bên, khung trò chuyện. names: các hành động có thể diễn
  function actor(g, act = "idle", names = [act]) {
    const all = [...new Set([...names, act])];
    if (!(g in WHO)) return `<span class="actor sea-actor" data-act="${act}" aria-hidden="true"><img src="media/${{ list: "song-fund-point", flag: "song-fund-cheer", love: "song-fund-cheer", dance: "song-fund-cheer", wow: "song-fund-cheer", sun: "song-lounge" }[act] || "song"}.webp" alt="" decoding="async"><svg viewBox="0 0 200 200">${GuideAct.bits(act)}</svg></span>`;
    const n = ++count, c = (k, id) => id ? `gs${n}-${k}` : `url(#gs${n}-${k})`, a = WHO[g];
    return `<span class="actor" data-act="${act}" aria-hidden="true"><svg viewBox="${a.mid - 98} 118 196 178"><defs>${DEFS(c)}</defs><ellipse cx="${a.mid}" cy="287" rx="46" ry="6" fill="#0b2035" opacity=".16"/>${move("gs-breathe", `${a.back?.(c) || ""}${a.legs}${a.body({ ...a.ink }, c)}${GuideAct.draw(a, c, TINT[g], all)}`, "50% 100%")}</svg></span>`;
  }
  document.addEventListener("song-lang", () => document.querySelectorAll("[data-gs-text]").forEach((el) => { el.textContent = L(...TEXT[el.dataset.gsText]); }));
  return { has: (g) => g in WORLD, html, actor };
})();
