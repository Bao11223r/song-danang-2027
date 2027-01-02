/* Cử chỉ của Mây, Phố, Đèn, Sen, Lá: tay hai khúc có khuỷu, bàn tay có ngón, đạo cụ và hạt bay. guide-scene.js gọi để vẽ, guide-act.css làm chuyển động.
   Mỗi hành động là một lớp "ga ga-<tên>", chỉ hiện khi khung ngoài có data-act="<tên>". Thêm hành động: thêm một hàm vào ACT và (nếu cần) nét mặt trong guide-act.css.
   Góc tay: 0 là buông xuống, tay trái dang ra là số dương, tay phải dang ra là số âm, 180 là giơ thẳng lên. */
const GuideAct = (() => {
  const line = (d, c, w = 4, more = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const dot = (x, y, r, c, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${more}/>`;
  const fx = (cls, body, i = 0, o = "50% 50%") => `<g class="gs-a ${cls}" style="--i:${i};--o:${o}">${body}</g>`;
  const at = (x, y, body, s = 1, r = 0) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r}) scale(${s})">${body}</g>`;
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const heart = (k = "#ff5c7c") => `<path d="M0 9C-16-2-12-15-4-14-1-14 0-11 0-9 0-11 1-14 4-14 12-15 16-2 0 9z" fill="${k}"/><path d="M-7-7q1-3 4-3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`;
  const star = (k = "#ffd84d") => `<path d="M0-9q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9z" fill="${k}"/>`;
  const note = (k) => `<ellipse cx="-3" cy="6" rx="4" ry="3" fill="${k}"/>${line("M1 6V-8l8 3", k, 2.4)}`;
  const petal = (k) => `<path d="M0-6q7 5 0 12-7-7 0-12z" fill="${k}"/>`;

  /* ---------- bàn tay ---------- */
  const palm = (skin, edge, kind = "open", flip = 1) => {
    const s = `stroke="${edge}" stroke-width="1.3"`, finger = (x, y, r) => `<rect x="-2.3" y="-7.5" width="4.6" height="9" rx="2.3" transform="translate(${x} ${y}) rotate(${r})" fill="${skin}" ${s}/>`;
    const thumb = `<rect x="-2.2" y="-6.5" width="4.4" height="8" rx="2.2" transform="translate(${5.2 * flip} 1) rotate(${62 * flip})" fill="${skin}" ${s}/>`;
    if (kind === "open") return `<g transform="rotate(180)">${finger(-4, -4, -20)}${finger(0, -5.4, 0)}${finger(4, -4, 20)}${thumb}<circle r="6.3" fill="${skin}" ${s}/><circle r="5" fill="${skin}"/><path d="M-2.5 1.5q2.5 2 5 0" fill="none" stroke="${edge}" stroke-width="1" opacity=".6"/></g>`;
    if (kind === "point") return `<g transform="rotate(180)"><rect x="-2.2" y="-13" width="4.4" height="13" rx="2.2" fill="${skin}" ${s}/>${thumb}<circle r="6.2" fill="${skin}" ${s}/></g>`;
    return `<circle r="6.6" fill="${skin}" ${s}/><path d="M-3.5 2.5q1.7 2 3.5 0 1.7 2 3.5 0" fill="none" stroke="${edge}" stroke-width="1.1" opacity=".7"/>${thumb}`; // nắm
  };
  const UP = 15, LOW = 16;
  // Một cánh tay. u, f: góc bắp tay và cẳng tay; uc, fc: kiểu chuyển động; prop, back: vật cầm trước và sau bàn tay, luôn đứng thẳng theo màn hình
  function limb(who, side, u, f, { hand = "open", prop = "", uc = "", fc = "", tilt = 0, back = "" } = {}) {
    const [x, y] = who.up[side], [skin, edge, sleeve] = who.skin, flip = side ? -1 : 1, held = (b) => b ? `<g transform="rotate(${-u - f + tilt})">${b}</g>` : "";
    return `<g transform="translate(${x} ${y})"><g class="ga-j ${uc}" style="--r:${u}deg">${line(`M0 0V${UP}`, sleeve, 9)}<g transform="translate(0 ${UP})"><g class="ga-j ${fc}" style="--r:${f}deg">${line(`M0 0V${LOW - 3}`, sleeve, 8.4)}${line("M-3.6 9.5h7.2", edge, 1.4, 'opacity=".45"')}<g transform="translate(0 ${LOW})">${held(back)}${palm(skin, edge, hand, flip)}${held(prop)}</g></g></g></g></g>`;
  }
  const tip = (who, side, u, f) => { const [x, y] = who.up[side], a = u * Math.PI / 180, b = (u + f) * Math.PI / 180; return [x - UP * Math.sin(a) - LOW * Math.sin(b), y + UP * Math.cos(a) + LOW * Math.cos(b)]; };
  const center = (who) => [(who.up[0][0] + who.up[1][0]) / 2, (who.up[0][1] + who.up[1][1]) / 2];

  /* ---------- đạo cụ ---------- */
  const cup = (k, drink, straw) => `<g transform="scale(1.35)"><path d="M-8-15H8L6 3q-6 3-12 0z" fill="${k}" stroke="#0002"/><path d="M-7-11H7L5.6 1q-5.6 3-11.2 0z" fill="${drink}"/>${straw ? line("M2-12L7-25h5", "#ef5a3c", 2.4) : `<path d="M8-11q7 0 6 6t-7 5" fill="none" stroke="${k}" stroke-width="3"/>`}<path d="M-5-9v8" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round"/></g>`;
  const camera = `<path d="M-22-13h10l4-6h16l4 6h10q3 0 3 3v21q0 3-3 3h-44q-3 0-3-3v-21q0-3 3-3z" fill="#3a2f36"/><path d="M-25-7h50v5h-50z" fill="#ef5a3c"/>${dot(0, 1, 11, "#dfe7ec")}${dot(0, 1, 8.5, "#24405c")}${dot(-3, -2, 3, "#8fd0f2")}${dot(18, -10, 2.5, "#ffe08a")}`;
  const flower = (k1, k2) => `<path d="M-15 2q-12-8-9-20 14 2 15 16zM15 2q12-8 9-20-14 2-15 16z" fill="${k2}"/><path d="M-10 4q-10-14-2-27 12 8 10 24zM10 4q10-14 2-27-12 8-10 24z" fill="${k1}"/><path d="M0 7q-13-17 0-35 13 18 0 35z" fill="#ffe3f0" stroke="${k2}" stroke-width="1"/><path d="M-13 3q13 9 26 0l-4 6q-9 4-18 0z" fill="#4da55f"/>`;
  const binoc = `<path d="M-19-9h15v19h-17zM19-9H4v19h17z" fill="#3a2f36"/><path d="M-4-5h8v9h-8z" fill="#6a4630"/><ellipse cx="-12.5" cy="10" rx="9" ry="6" fill="#24405c"/><ellipse cx="12.5" cy="10" rx="9" ry="6" fill="#24405c"/><path d="M-17 8q2-3 5-3M8 8q2-3 5-3" stroke="#9fdcff" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M-19-9h15v4h-15zM4-9h15v4H4z" fill="#e9a326"/>`;
  const mapSheet = `<path d="M-33-19l22-5 22 5 22-5v37l-22 5-22-5-22 5z" fill="#fff6df" stroke="#b9a37a" stroke-width="1.5"/><path d="M-11-24v37M11-19v37" stroke="#d8c7a0" stroke-width="1.5"/><path d="M-29-4q9-12 18-4t13 3 12-11 15 2v14l-21 8-20-6-17 4z" fill="#bfe3b5" opacity=".8"/>${line("M-26 7q8-14 18-8t14-4 18-4", "#e4543a", 2.6, 'stroke-dasharray="1 6" class="ga-route"')}${fx("ga-pin", '<path d="M25-10q-7-8-7-13a7 7 0 0 1 14 0q0 5-7 13z" fill="#e4543a"/><circle cx="25" cy="-23" r="2.6" fill="#fff"/>', 0, "50% 100%")}`;
  const lantern = (c) => `${line("M0 0L16-40", "#8a5a33", 3.4)}<g transform="translate(16 -40)"><g class="ga-j ga-swing" style="--r:0deg">${line("M0 0v9", "#7c5a2e", 1.8)}<circle class="ga-glow" cy="26" r="36" fill="${c("halo")}"/><path d="M-6 9h12v4H-6z" fill="#dd9a1f"/><ellipse cy="26" rx="17" ry="14" fill="#ff6a4d"/><ellipse cy="26" rx="10" ry="14" fill="#ffb04d" opacity=".9"/><path d="M0 12v28M-9 14q-8 12 0 24M9 14q8 12 0 24" stroke="#ffe3a8" stroke-width="1.3" fill="none" opacity=".8"/><path d="M-6 39h12v3.5H-6z" fill="#dd9a1f"/>${line("M-2 43v8M2 43v8", "#dd9a1f", 1.8)}</g></g>`;
  const fan = `<g class="ga-fan">${many(7, (i) => `<path d="M0 0L-6-34q6-4 12 0z" transform="rotate(${-54 + i * 18})" fill="${i % 2 ? "#ffd9a0" : "#ef5a4c"}" stroke="#b5302a" stroke-width=".8"/>`)}${dot(0, 0, 3, "#8a5a33")}</g>`;
  const flag = (k) => `${line("M0 10V-46", "#8a5a33", 3.2)}<g class="ga-flag"><path d="M1-46q12-7 22 0t20-1v22q-10 7-20 1t-22 0z" fill="${k}"/><path d="M1-46q12-7 22 0t20-1" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/>${at(21, -35, star("#ffe27a"), .8)}</g>`;
  const board = `<path d="M-17-24h34v44h-34z" fill="#b67a45"/><path d="M-14-20h28v37h-28z" fill="#fffdf4"/><path d="M-6-28H6v7H-6z" fill="#8c98a0"/>${many(3, (i) => `<path d="M-10 ${-12 + i * 10}h6v6h-6z" fill="none" stroke="#9aa7ad" stroke-width="1.5"/>${line(`M0 ${-9 + i * 10}h10`, "#b9c4c9", 2)}<path class="ga-tick" style="--i:${i}" pathLength="1" d="M-10 ${-10 + i * 10}l3 4 6-8" fill="none" stroke="#2c9a5b" stroke-width="2.8" stroke-linecap="round"/>`)}`;
  const coin = `${dot(0, 0, 9, "#f2b52c")}${dot(0, 0, 6.5, "#ffd968")}<path d="M-1-4h3v8h-3z" fill="#c98a14"/>`;
  const fruit = [`${dot(0, 0, 9, "#ff9f2e")}<path d="M0-9q5-6 9-3-2 5-9 3z" fill="#4da55f"/>${dot(-3, -3, 2, "#ffd49a")}`, `<path d="M-8 2q-2-12 8-12t8 12q-2 9-8 9t-8-9z" fill="#e2483d"/>${line("M0-10v-5", "#4da55f", 2.5)}${dot(-3, -3, 2, "#ffb0a8")}`, `<path d="M-9 5Q-10-9 3-10q9 1 7 9Q5 12-9 5z" fill="#ffcf3f"/><path d="M3-10q3-5 7-4" stroke="#4da55f" stroke-width="2.5" fill="none"/>`];
  const butterfly = fx("gs-flap", `<path d="M0 0q-16-16-18-2 2 11 18 6zq16-16 18-2-2 11-18 6z" fill="#ffc94d"/>`) + line("M0-3v10", "#43281a", 2.4);

  /* ---------- hành động ---------- */
  const rest = (w, side) => limb(w, side, side ? -24 : 24, side ? -12 : 12, { uc: "ga-idle" }), hip = (w) => limb(w, 0, 42, -78, { hand: "fist" });
  const ACT = {
    idle: (w) => rest(w, 0) + rest(w, 1),
    hi: (w) => limb(w, 0, 42, -78, { hand: "fist", uc: "ga-idle" }) + limb(w, 1, -128, -34, { fc: "ga-wave" }) + at(...tip(w, 1, -128, -52), many(2, (i) => fx("ga-whoosh", line(`M${12 + i * 6}-10q6 8 2 18`, "#fff", 2.6), i))),
    love: (w) => { const [x, y] = center(w); return limb(w, 0, 34, -92, { hand: "fist" }) + limb(w, 1, -34, 92, { hand: "fist" }) + at(x, y + 17, fx("ga-beat", heart()), 1.15) + [[-44, -26, .8], [40, -38, 1], [-26, -66, .65], [58, -6, .6], [12, -84, .75]].map(([a, b, s], i) => at(x + a, y + b, fx("ga-float", heart(i % 2 ? "#ff8fab" : "#ff5c7c"), i), s)).join(""); },
    wow: (w) => { const [x, y] = center(w); return limb(w, 0, 146, 18, { uc: "ga-shake" }) + limb(w, 1, -146, -18, { uc: "ga-shake" }) + many(7, (i) => { const a = -2.75 + i * .4; return at(x + Math.cos(a) * 88, y - 14 + Math.sin(a) * 76, fx("ga-burst", star(["#ffd84d", "#fff", "#ff9db8"][i % 3]), i), i % 2 ? .8 : 1.2); }); },
    dance: (w) => { const [x, y] = center(w); return limb(w, 0, 120, 26, { uc: "ga-groove", hand: "fist" }) + limb(w, 1, -60, -60, { uc: "ga-groove2", hand: "point" }) + [[-62, -30, "#ff5c7c"], [60, -46, "#ffc53d"], [-40, -72, "#5ab4ff"], [74, -8, "#7ed06f"]].map(([a, b, k], i) => at(x + a, y + b, fx("ga-float", note(k), i), 1.15)).join(""); },
    think: (w) => { const [x, y] = center(w); return limb(w, 0, 46, -96, { hand: "fist" }) + limb(w, 1, -22, 172, { hand: "point" }) + [[46, -46, 3.4], [56, -58, 5], [72, -74, 8]].map(([a, b, r], i) => at(x + a, y + b, fx("ga-pop", dot(0, 0, r, "#fff"), i))).join(""); },
    talk: (w) => limb(w, 0, 40, 46, { fc: "ga-tell" }) + limb(w, 1, -40, -46, { fc: "ga-tell2" }),
    list: (w) => limb(w, 0, 44, -96, { hand: "fist", back: at(4, -6, board, .95, -6) }) + limb(w, 1, -30, 96, { hand: "fist", fc: "ga-write", prop: line("M-3 3L-11-13", "#ffb52e", 4) + line("M-11-13l-1.5-3", "#43281a", 3) }),
    flag: (w, c, k) => limb(w, 0, 48, -84, { hand: "fist" }) + limb(w, 1, -132, -24, { hand: "fist", uc: "ga-cheer", back: flag(k) }),
    coin: (w) => hip(w) + limb(w, 1, -58, -66, { uc: "ga-idle", prop: fx("ga-toss", fx("ga-flip", coin)) }),
    /* việc riêng của từng nhân vật */
    blow: (w) => { const [x, y] = center(w); return limb(w, 0, 40, -80, { hand: "fist" }) + limb(w, 1, -26, 148) + [0, 1, 2, 3].map((i) => at(x + 30, y - 10, fx("ga-puff", `<path d="M-15 5q-7 0-7-6t7-6q2-8 11-8 7 0 9 6 9-1 9 7 0 7-8 7z" fill="#fff"/><path d="M-10 1q5 3 10 0" stroke="#b9c9f6" stroke-width="2" fill="none"/>`, i), .8)).join("") + [0, 1, 2].map((i) => at(x + 54, y - 34 + i * 20, fx("ga-puff", line("M-4 0h8M0-4v8M-3-3l6 6M3-3l-6 6", "#e9f1ff", 1.6), i + 1))).join(""); },
    tea: (w) => hip(w) + limb(w, 1, -40, 128, { hand: "fist", uc: "ga-sip", back: cup("#fff3dc", "#b9793c") + [0, 1].map((i) => fx("gs-steam", line(`M${i * 8 - 4}-22q-5-5 0-10t0-10`, "#fff", 2.4), i)).join("") }),
    coffee: (w) => hip(w) + limb(w, 1, -40, 128, { hand: "fist", uc: "ga-sip", back: cup("#e8f6f7", "#6b3d25", true) }),
    photo: (w) => { const [x, y] = center(w); return at(x, y - 15, fx("ga-aim", camera)) + limb(w, 0, 62, -152, { hand: "fist" }) + limb(w, 1, -62, 152, { hand: "fist" }) + at(x, y - 15, fx("ga-flash", dot(0, 0, 34, "#fff", 'opacity=".75"') + `<path d="M0-58L7-9 58 0 7 9 0 58-7 9-58 0-7-9z" fill="#fff"/>`)) + at(x + 50, y - 34, fx("ga-print", `<path d="M-15-18h30v37h-30z" fill="#fff" stroke="#0002"/><path d="M-12-15h24v23h-24z" fill="#8fd0f2"/><path d="M-12 8l9-12 7 8 4-4 4 8z" fill="#5aa35a"/>${dot(6, -9, 3, "#ffe27a")}`)); },
    light: (w, c) => hip(w) + limb(w, 1, -96, -46, { hand: "fist", uc: "ga-lift", back: lantern(c) }) + many(5, (i) => at(center(w)[0] + 62 + (i * 23) % 46, center(w)[1] - 20 - (i * 31) % 50, fx("ga-float", dot(0, 0, 2.8, "#ffe9a0"), i))),
    fan: (w) => limb(w, 0, 128, 20, { uc: "ga-groove" }) + limb(w, 1, -74, -50, { hand: "fist", uc: "ga-groove2", back: fan }) + many(6, (i) => at(center(w)[0] - 70 + i * 28, center(w)[1] - 70, fx("ga-fall", petal(i % 2 ? "#ffb0c8" : "#ffd27a"), i), 1.1)),
    lotus: (w) => { const [x, y] = center(w); return at(x + 4, y + 26, fx("ga-bloom", flower("#ffb3d3", "#e46aa4"), 0, "50% 100%"), .78) + limb(w, 0, 36, -94, { hand: "fist" }) + limb(w, 1, -36, 94, { hand: "fist" }) + many(7, (i) => at(x - 60 + i * 20, y - 66 - (i % 3) * 8, fx("ga-fall", petal(i % 2 ? "#ff9cc6" : "#ffe3f0"), i), 1.2)); },
    juggle: (w) => { const [x, y] = center(w); return limb(w, 0, 62, 62, { uc: "ga-catch" }) + limb(w, 1, -62, -62, { uc: "ga-catch2" }) + fruit.map((b, i) => `<g transform="translate(${x} ${y})"><g class="ga-orbit" style="--i:${i}">${b}</g></g>`).join(""); },
    binoc: (w) => { const [x, y] = center(w); return at(x, y - 17, fx("ga-scan", binoc)) + limb(w, 0, 66, -158, { hand: "fist" }) + limb(w, 1, -66, 158, { hand: "fist" }) + at(x + 12, y - 12, fx("ga-glint", star("#fff"))) + at(x + 62, y - 40, fx("ga-visit", butterfly)); },
    map: (w) => { const [x, y] = center(w); return limb(w, 0, 30, -66, { hand: "fist" }) + limb(w, 1, -30, 66, { hand: "fist" }) + at(x, y + 12, fx("ga-open", mapSheet), 1.05); },
  };
  const OWN = { may: ["blow", "tea"], pho: ["photo", "coffee"], den: ["light", "fan"], sen: ["juggle", "lotus"], la: ["binoc", "map"], song: ["surf", "sun"] };
  const draw = (who, c, tint, names) => names.map((n) => `<g class="ga ga-${n}${/^(idle|flag|fan)$/.test(n) ? 0 : ""}">${ACT[n](who, c, tint)}</g>`).join(""); // ba tên này trùng lớp chuyển động nên thêm số 0

  /* ---------- Sóng ----------
     Sóng là hình 3D nên đổi hình và bay hạt quanh người. Khung hạt 200×200 */
  const ring = (fn, list) => list.map(([x, y, s], i) => at(x, y, fx("ga-float", fn(i), i), s)).join("");
  const BITS = {
    hi: () => many(3, (i) => at(176, 62, fx("ga-whoosh", line(`M${i * 9}-14q8 13 2 28`, "#fff", 4), i))),
    love: () => ring((i) => heart(i % 2 ? "#ff8fab" : "#ff5c7c"), [[22, 70, 1.3], [180, 58, 1.6], [56, 18, 1.1], [150, 14, 1.3], [100, 2, 1.5]]),
    wow: () => many(8, (i) => { const a = -3 + i * .41; return at(100 + Math.cos(a) * 98, 84 + Math.sin(a) * 84, fx("ga-burst", star(["#ffd84d", "#fff", "#ff9db8"][i % 3]), i), 1.5); }),
    dance: () => ring((i) => note(["#ff5c7c", "#ffc53d", "#fff", "#7ed06f"][i]), [[20, 60, 1.8], [182, 70, 1.8], [50, 12, 1.6], [156, 18, 1.7]]),
    think: () => [[158, 46, 5], [172, 28, 8], [192, 4, 13]].map(([x, y, r], i) => at(x, y, fx("ga-pop", dot(0, 0, r, "#fff"), i))).join(""),
    talk: () => many(3, (i) => at(172, 84, fx("ga-whoosh", line(`M${i * 9}-10q6 10 0 20`, "#fff", 4), i))),
    list: () => at(34, 128, fx("ga-rockit", board), 1.7, -8), flag: () => at(174, 92, flag("#0f8f98"), 1.9, 12), coin: () => at(30, 96, fx("ga-toss", fx("ga-flip", coin)), 1.9), binoc: () => at(176, 40, fx("ga-visit", butterfly), 1.6),
  };
  const bits = (n) => BITS[n]?.() || "";
  const sea = () => { // các lớp hành động của Sóng trên ảnh bìa; hình chỉ tải khi bắt đầu diễn
    const img = (f) => `<img data-act-src="media/${f}.webp" alt="" decoding="async">`, act = (n, ...f) => `<div class="sea-act sea-${n}">${f.map(img).join("")}<svg viewBox="0 0 200 200">${bits(n)}</svg></div>`;
    const wave = `<div class="sea-act sea-surf"><svg viewBox="0 0 200 200"><path class="sa-wave" d="M-90 214q40-64 96-62 20-46 66-44-26 18-10 40 60-10 150 30l40 36z" fill="#37b8d6" opacity=".95"/><path class="sa-wave" d="M-70 214q50-42 104-40 70-8 190 40z" fill="#1c94bb"/><path class="sa-wave" d="M4 152q20-46 66-44-10 6-13 13-28 2-40 34z" fill="#e9fbff"/></svg>${img("song")}<svg viewBox="0 0 200 200"><g class="sa-board"><path d="M18 184q66-22 166-6-16 20-84 20-62 0-82-14z" fill="#ffd34d"/><path d="M30 184q66-12 142-5" fill="none" stroke="#e4543a" stroke-width="5"/></g>${many(9, (i) => `<circle class="sa-spray" style="--i:${i}" cx="${14 + (i * 17) % 60}" cy="${176 + (i * 7) % 20}" r="${3 + i % 3 * 1.6}" fill="#f4fdff"/>`)}<path class="sa-wave" d="M-90 222q60-34 130-24t110 2 90 22z" fill="#6fd6ea" opacity=".85"/></svg></div>`;
    return `<div class="sea-acts">${(act("idle", "song") + act("hi", "song") + act("love", "song-fund-cheer") + act("wow", "song-fund-cheer") + act("dance", "song-fund-cheer") + act("sun", "song-lounge", "song-lounge-wink") + wave).replaceAll("gs-a ", "sa-a ").replace("data-act-src", "src")}</div>`;
  };

  /* ---------- lời nói theo hành động ---------- */
  const SAY = {
    hi: ["Chào bạn nha! 👋", "Hi there! 👋"], love: ["Thương bạn nhiều! ❤️", "You're the best! ❤️"], wow: ["Oa, thích quá!", "Wow, love it!"], dance: ["Nhảy cùng mình nào! 🎵", "Dance with me! 🎵"],
    blow: ["Mình thổi mây cho bạn nè!", "Blowing you a cloud!"], tea: ["Lạnh thì uống trà nóng ha.", "Hot tea for chilly air."], photo: ["Cười lên nào… tách! 📸", "Smile… click! 📸"], coffee: ["Làm ly cà phê đã!", "Coffee first!"],
    light: ["Để mình soi đường cho!", "I'll light the way!"], fan: ["Múa quạt cho vui nha!", "A little fan dance!"], juggle: ["Trái cây tươi đây!", "Fresh fruit here!"], lotus: ["Tặng bạn bông sen nè.", "A lotus for you."],
    binoc: ["Để xem trong rừng có gì…", "Let's see what's out there…"], map: ["Đường này đi được nè!", "This is the way!"], surf: ["Lướt sóng nào! 🏄", "Surf's up! 🏄"], sun: ["Nằm nghỉ chút đã nha.", "Time to chill."],
  };
  const say = (n) => { const t = SAY[n]; return t ? (typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? t[1] : t[0]) : ""; };
  const TIME = { hi: 3600, love: 4000, wow: 2600, dance: 5000, blow: 5600, tea: 5600, coffee: 5600, photo: 5200, light: 5600, fan: 5400, juggle: 5600, lotus: 5600, binoc: 6000, map: 6000, surf: 6000, sun: 6400 };

  /* ---------- đạo diễn: đứng chơi, rồi xen từng hành động ----------
     play(el, tên): diễn ngay, dùng khi chạm vào nhân vật hay có tin vui. direct() tắt khi khung khuất màn hình, ẩn tab, ban đêm hoặc giảm chuyển động. */
  const state = new WeakMap(), images = (el) => { for (const i of el.querySelectorAll("img[data-act-src]:not([src])")) i.src = i.dataset.actSrc; };
  const of = (el) => { let s = state.get(el); if (!s) state.set(el, s = { n: 0 }); return s; };
  function stop(el) { clearTimeout(of(el).t); el.removeAttribute("data-act"); el.querySelector(".ga-say")?.classList.remove("on"); }
  function play(el, name, after) {
    const s = of(el); clearTimeout(s.t); images(el); el.removeAttribute("data-act"); void el.offsetWidth; el.setAttribute("data-act", name);
    const b = el.querySelector(".ga-say"); if (b) { b.textContent = say(name); b.classList.toggle("on", Boolean(b.textContent)); }
    s.t = setTimeout(() => { stop(el); if (after) after(); else if (s.on) s.next();  }, TIME[name] || 4000);
  }
  function direct(el, guide, on) {
    const s = of(el); if (s.on === on && s.guide === guide) return; stop(el); s.on = on; s.guide = guide; if (!on) return; images(el);
    const list = ["hi", OWN[guide][0], "love", OWN[guide][1], "dance"], live = () => s.on && s.guide === guide;
    s.next = () => { if (live()) s.t = setTimeout(() => { if (live()) play(el, list[s.n++ % list.length]); }, s.n ? 3200 : 1000); }; s.next();
  }
  const poke = (el) => { const pool = ["hi", "wow", "love", "dance", ...OWN[of(el).guide || "song"]].filter((x) => x !== el.dataset.act); play(el, pool[Math.floor(Math.random() * pool.length)]); };
  return { draw, bits, sea, direct, play, stop, poke, say, OWN, TIME };
})();
