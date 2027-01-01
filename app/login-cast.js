/* Dàn nhân vật toàn thân ở màn hình đăng nhập: mỗi nhân vật một video thật đúng vùng của mình, một việc và đạo cụ riêng.
   clip: video trên Pixabay (giấy phép Pixabay, cho nhúng video thẳng vào ứng dụng), địa danh theo trang gốc của clip.
   back(): cảnh vẽ, hiện khi chưa có video (mạng yếu, tiết kiệm dữ liệu, giảm chuyển động). front(): nhân vật và tiền cảnh.
   Khung 400×300. Điện thoại thấy y 95–300, máy tính thấy x 110–400; chữ lớn chiếm x < 185 nên việc chính nằm ở x 190–395, y 150–298. */
const LoginCast = (() => {
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const line = (d, c, w = 9, more = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const dot = (x, y, r, c, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${more}/>`;
  const grad = (id, a, b) => `<linearGradient id="lc-${id}" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const MOUTH = {
    smile: (k) => `<path d="M-7 12q7 8 14 0" fill="none" stroke="${k}" stroke-width="2.6" stroke-linecap="round"/>`,
    open: (k) => `<path d="M-8 11h16q-1 12-8 12t-8-12z" fill="${k}"/><path d="M-4.500 19.500q4.500-4 9 0-4.500 5-9 0z" fill="#ff7f8e"/>`,
    blow: (k) => `<ellipse cx="-3" cy="15" rx="4.200" ry="5" fill="${k}"/>`,
  };
  // Mặt: mắt to có hai đốm sáng, lông mày, má hồng; chớp mắt và đổi miệng theo nhịp hành động
  const face = (x, y, { k = "#21324a", cheek = "#ff8fa0", a = "smile", b = "open", s = 1, gap = 14 } = {}) => `<g transform="translate(${x} ${y}) scale(${s})">
    <g class="lc-brow">${line(`M${-gap - 6}-12q6-6 12-1`, k, 2.2)}${line(`M${gap + 6}-12q-6-6-12-1`, k, 2.2)}</g>
    <g class="lc-blink">${[-gap, gap].map((e) => `<ellipse cx="${e}" rx="6.200" ry="7.800" fill="${k}"/><ellipse cx="${e}" cy="3.600" rx="3.800" ry="2.800" fill="#fff" opacity=".22"/>${dot(e + 2.2, -3, 2.5, "#fff")}${dot(e - 2.2, 2.4, 1.2, "#fff")}`).join("")}</g>
    <g class="lc-cheek"><ellipse cx="${-gap - 9}" cy="9" rx="5.600" ry="3.600" fill="${cheek}" opacity=".75"/><ellipse cx="${gap + 9}" cy="9" rx="5.600" ry="3.600" fill="${cheek}" opacity=".75"/></g>
    <g class="lc-mouth-a">${MOUTH[a](k)}</g><g class="lc-mouth-b">${MOUTH[b](k)}</g></g>`;
  const mini = (x, y, s, k = "#4b5f97") => `<g transform="translate(${x} ${y}) scale(${s})">${dot(-6, 0, 2.2, k)}${dot(6, 0, 2.2, k)}${line("M-3 4q3 3 6 0", k, 1.8)}</g>`;
  const bloom = (x, y, c, r = 4) => `<g transform="translate(${x} ${y})">${many(5, (i) => `<circle r="${r * .62}" cx="${(Math.cos(i * 1.257) * r * .8).toFixed(1)}" cy="${(Math.sin(i * 1.257) * r * .8).toFixed(1)}" fill="${c}"/>`)}${dot(0, 0, r * .45, "#ffe27a")}</g>`;
  const steam = (x, y) => `<g class="ls-steam">${line(`M${x} ${y}q-5-5 0-10t0-10`, "#fff", 3)}${line(`M${x + 9} ${y}q-5-5 0-10t0-10`, "#fff", 3)}</g>`;

  return {
    song: { poses: true },

    may: {
      clip: { src: "2026/01/17/328363", page: "sa-pa-mountain-cloud-fog-328363", by: "chảolở", at: ["Biển mây Sa Pa", "Sea of clouds, Sa Pa"] },
      back: () => `${dot(236, 176, 21, "#ffd56b", 'class="ls-sun"')}<path d="M0 262L70 196l44 36 62-62 50 52 34-30 60 62 80-30v76H0z" fill="#8ea4dc"/><path d="M130 300l76-116 36 44 20-22 64 94z" fill="#5a70bd"/><path d="M206 184l-19 29 13-5 9 9 9-10 12 6z" fill="#fff"/><path d="M0 284q60-22 128-8t132-4 140 6v40H0z" fill="#eef2ff"/>`,
      // Hít một hơi, phồng má rồi thổi: gió đẩy mây con dạt đi và nâng con diều lên
      front: () => `<defs>${grad("may", "#ffffff", "#b4c5f6")}${grad("wool", "#ff9f5c", "#e2603b")}</defs>
        <g class="lc-bird">${line("M206 156q5-6 9 0 4-6 9 0", "#35477d", 2.2)}${line("M190 166q4-5 7 0 3-5 7 0", "#35477d", 1.8)}</g>
        <g class="lc-gust" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round"><path d="M276 226q-22 9-44 0t-40 4"/><path d="M274 236q-26 10-52 4t-34 6"/><path d="M276 217q-20 2-34-6-10-5-16 2t4 9"/></g>
        <g class="lc-drift"><path d="M196 262c-9 0-11-10-3-12 0-10 14-12 17-4 8-3 14 4 10 9 5 3 2 7-3 7z" fill="#fff"/>${mini(206, 254, .8)}</g><g class="lc-drift lc-later"><path d="M226 276c-8 0-10-8-3-10 0-9 13-10 15-3 7-2 12 3 9 8 4 2 2 5-3 5z" fill="#f3f6ff"/>${mini(235, 269, .7)}</g>
        <g class="lc-kite">${line("M276 216Q246 214 222 186", "#fff", 1.4)}<g class="lc-kite-top"><path d="M222 186l-20-8 8-22 24 6z" fill="#ef5a3c"/><path d="M222 186l-12-30 24 6z" fill="#ffc94d"/><path d="M222 186l-20-8 32-16z" fill="#2aa9a0" opacity=".55"/>${line("M222 186q6 8 0 15t2 15", "#ffc94d", 2.5)}<path d="M218 200l8-4-1 8zM220 213l8-3-2 8z" fill="#ef5a3c"/></g></g>
        <path d="M110 460q40-150 140-178 30-12 72-8 44-8 78 8v178z" fill="#3f6a58"/><path d="M170 460q40-160 148-172 50-2 82 2v170z" fill="#57896b"/>
        ${[[262, 285], [272, 290], [366, 281], [378, 286], [388, 280]].map(([x, y], i) => bloom(x, y, i % 2 ? "#ff9ec2" : "#f0558f", 5)).join("")}${many(6, (i) => line(`M${244 + i * 26} 294q2-8 -2-12m4 12q4-6 6-9`, "#8cc19a", 2))}
        <g class="ls-flag">${line("M388 280v-62", "#6d4a2c", 3)}<path d="M388 220l-24 7 24 9z" fill="#ef5a3c"/></g>
        <g class="lc-breath"><g class="lc-foot">${line("M308 258l-2 18", "#9db2ec", 8)}<path d="M296 282q0-9 9-9h6v9z" fill="#b5532e"/></g><g class="lc-foot lc-later">${line("M336 258l2 18", "#9db2ec", 8)}<path d="M328 282q0-9 9-9h6v9z" fill="#b5532e"/></g>
          <g class="lc-scarf"><path d="M352 244q18-4 24 8l-6 3 7 5-8 2 4 6q-16-2-24-14z" fill="url(#lc-wool)"/><path d="M360 247l10 12M366 246l8 8" stroke="#ffe08a" stroke-width="2"/></g>
          <path d="M276 254c-16 0-22-16-15-28-6-18 10-32 26-28 6-18 34-26 50-10 20-7 38 8 34 24 16 8 14 36-9 42-14 10-72 10-86 0z" fill="url(#lc-may)" stroke="#92a8e6" stroke-width="2"/><path d="M268 218q-2-10 10-13M344 250q12 0 17-10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/>
          <path d="M280 246q36 14 76-2l2 10q-40 18-80 2z" fill="url(#lc-wool)"/><path d="M284 252l5 5 5-4 5 5 5-4 5 5 5-5 5 4 5-5 5 4 5-5 5 3 5-5 5 2 4-5" fill="none" stroke="#ffe08a" stroke-width="2"/>
          <path d="M284 200q2-32 36-32t34 30q-34-15-70 2z" fill="url(#lc-wool)"/><path d="M281 203q37-20 76-3l1-9q-38-16-78 3z" fill="#fff3dc"/><path d="M291 190l6-7 6 6 6-8 6 7 6-8 6 7 6-7 6 8 6-6" fill="none" stroke="#ffe08a" stroke-width="2.500" stroke-linejoin="round"/><g class="lc-pom">${dot(320, 165, 9, "#fff")}${dot(317, 162, 4, "#fff3dc")}</g><path d="M281 200l-4 16q8 3 10-4v-15zM357 198l5 15q-7 4-11-3l-1-14z" fill="#e2603b"/>
          ${face(312, 217, { b: "blow", cheek: "#ff9db0" })}
          <g class="lc-cup">${line("M268 238q2 2 8-4", "#a9bcf2", 9)}${dot(279, 232, 6.5, "#dfe7ff", 'stroke="#92a8e6" stroke-width="1.500"')}</g><g class="lc-wave">${line("M364 236q12-2 14-16", "#a9bcf2", 9)}${dot(378, 217, 6.5, "#dfe7ff", 'stroke="#92a8e6" stroke-width="1.500"')}</g></g>`,
    },

    pho: {
      clip: { src: "2018/02/19/14385-256955049", page: "ho-chi-minh-city-saigon-vietnam-14385", by: "kieutruongphoto", at: ["Sài Gòn lên đèn", "Saigon at night"] },
      back: () => `<g class="ls-near">${many(2, (k) => `<g transform="translate(${k * 400})">${[["#d9774f", 0, 74, 62], ["#e9a04f", 74, 56, 78], ["#c9603f", 130, 84, 58], ["#e58a55", 214, 62, 84], ["#d06a48", 276, 70, 64], ["#eaa75c", 346, 54, 76]].map(([c, x, w, h]) => `<rect x="${x}" y="${272 - h}" width="${w}" height="${h}" rx="4" fill="${c}"/>${many(Math.floor(w / 20), (i) => `<rect x="${x + 8 + i * 20}" y="${282 - h}" width="10" height="13" rx="2" fill="#ffe9a8"/>`)}`).join("")}</g>`)}</g>`,
      // Phóng xe giao phở: một tay lái, một tay vẫy, mèo con ngồi giỏ trước
      front: () => `<defs>${grad("wall", "#ffdb9c", "#f0883e")}${grad("roof", "#d9603a", "#96371b")}${grad("bike", "#3fc4b6", "#16887f")}</defs>
        <g class="lc-pass">${many(2, (k) => `<g transform="translate(${k * 400})">${[40, 240].map((x) => `${line(`M${x} 284v-74`, "#6d4a2c", 5)}${dot(x - 11, 208, 15, "#3f9160")}${dot(x + 11, 206, 16, "#4ba66d")}${dot(x, 195, 16, "#5cba7c")}${bloom(x - 8, 202, "#ffd24d")}${bloom(x + 10, 198, "#ffd24d")}<path d="M${x - 11} 284l3-12h16l3 12z" fill="#b9502c"/>`).join("")}<g transform="translate(136 0)"><path d="M-30 236q30-30 60 0z" fill="#ef5a3c"/><path d="M-10 236q10-28 20 0z" fill="#fff3dc"/>${line("M0 236v46", "#6b4a33", 3)}<rect x="-24" y="260" width="48" height="22" rx="3" fill="#8a5a33"/>${dot(-12, 257, 6, "#ffb13d")}${dot(0, 256, 7, "#e2483d")}${dot(12, 257, 6, "#8bc34a")}</g></g>`)}</g>
        <path d="M0 282h400v178H0z" fill="#3c3138"/><path d="M0 282h400v3H0z" fill="#8c7b80"/><g class="ls-road">${many(10, (i) => `<rect x="${i * 50}" y="291" width="26" height="3.500" rx="1.700" fill="#ffe2b0"/>`)}</g>
        <g class="lc-wind" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M196 214h22"/><path d="M186 240h30"/><path d="M198 262h16"/></g>
        <g class="ls-ride"><g class="ls-smoke" fill="#fff">${dot(214, 276, 5)}${dot(205, 272, 7)}${dot(194, 275, 4)}</g>
          <g class="lc-pinwheel"><g class="ls-wheel">${many(4, (i) => `<path transform="rotate(${i * 90} 226 176)" d="M226 176q2-15 14-12-2 10-14 12z" fill="${["#ef5a3c", "#ffc94d", "#2aa9a0", "#f58db0"][i]}"/>`)}${dot(226, 176, 2.6, "#fff")}</g></g>${line("M226 178v40", "#8a5a33", 2)}
          <rect x="220" y="212" width="36" height="30" rx="5" fill="#ef5a3c"/><rect x="220" y="212" width="36" height="8" rx="4" fill="#ff8a66"/>${dot(238, 231, 7.5, "#fff3dc")}${line("M233 231q5 5 10 0m-8-4h6", "#ef5a3c", 1.8)}
          <path d="M231 203h26q-2 10-13 10t-13-10z" fill="#fff"/><path d="M233 205h22" stroke="#3b6fb8" stroke-width="2"/>${line("M248 202l12-9m-9 10l13-7", "#8a5a33", 1.8)}${steam(238, 199)}
          <g class="lc-scarf lc-back"><path d="M268 222q-18-8-26 3l7 2-7 6 9 1q12 4 20-4z" fill="#3b6fb8"/><path d="M262 221l-9 11" stroke="#fff" stroke-width="2"/></g>
          <path d="M270 184L302 156l34 28z" fill="url(#lc-roof)" stroke="#7c2c14" stroke-width="1.500"/><path d="M276 180h54M284 172h37M292 165h20" stroke="#f08a5e" stroke-width="2" opacity=".7"/><rect x="316" y="156" width="9" height="15" rx="2" fill="#8a3217"/><g class="ls-smoke lc-chimney" fill="#fff">${dot(320, 152, 3)}${dot(317, 149, 4)}${dot(314, 152, 3)}</g>
          <rect x="274" y="183" width="58" height="56" rx="12" fill="url(#lc-wall)" stroke="#c96a2b" stroke-width="1.500"/><path d="M272 186q30-11 62 0" fill="none" stroke="#3a2f36" stroke-width="4"/><rect x="284" y="175" width="18" height="12" rx="6" fill="#bff0f2" stroke="#3a2f36" stroke-width="2.500"/><rect x="306" y="175" width="18" height="12" rx="6" fill="#bff0f2" stroke="#3a2f36" stroke-width="2.500"/><path d="M288 180l5-3m17 3l5-3" stroke="#fff" stroke-width="2"/>
          ${face(305, 205, { s: .92, gap: 13 })}<path d="M274 226q30 9 58 0v7q-28 9-58 0z" fill="#3b6fb8"/><path d="M280 229l4 6m7-5l4 6m8-6l2 6m9-6l1 6m9-7l2 5" stroke="#fff" stroke-width="2"/>
          <path d="M232 262q2-20 24-20h54q8 0 12 10l3 10h10l4-36 10 1 6 35q2 12-9 12h-30q-8-16-22-16h-20q-12 0-14 16h-28z" fill="url(#lc-bike)"/><path d="M258 239h52q3 7-4 7h-50q-5-4 2-7z" fill="#5a3a2a"/><path d="M238 258q4-8 14-8" fill="none" stroke="#c9f5ee" stroke-width="3" stroke-linecap="round"/>${dot(354, 236, 6, "#fff3b8", 'stroke="#fff" stroke-width="2"')}
          ${line("M296 240q16 2 18 18", "#f0a052", 9)}<path d="M308 268q-2-9 6-9h8q6 2 7 9z" fill="#fff" stroke="#ef5a3c" stroke-width="2"/>
          ${line("M346 232l-5-22-9-3", "#3a2f36", 4)}<path d="M344 200q12-10 17-7l-7 14z" fill="#3a2f36" opacity=".0"/>
          <g class="lc-cat"><path d="M352 222l-3-15 8 6h9l8-6-2 15z" fill="#f7a94b"/><path d="M350 213q12-7 24 1 2 15-12 15t-12-16z" fill="#f7a94b"/><path d="M359 210v5m4-5v5" stroke="#c9702a" stroke-width="2"/>${mini(362, 218, .75, "#43281a")}</g><path d="M347 226h31l-4 18h-22z" fill="#d9a86a"/><path d="M349 232h27m-26 6h25m-20-11l2 17m6-17v17m8-17l-2 17" stroke="#a87438" stroke-width="1.600"/>
          ${line("M322 222q9 2 12-13", "#f0a052", 8.5)}${dot(334, 208, 6, "#ffdb9c", 'stroke="#c96a2b" stroke-width="1.500"')}<g class="lc-wave">${line("M278 222q-14-2-15-20", "#f0a052", 8.5)}${dot(263, 199, 6.5, "#ffdb9c", 'stroke="#c96a2b" stroke-width="1.500"')}</g>
          ${[252, 350].map((x) => `<g class="ls-wheel">${dot(x, 274, 16, "#2e262b")}${dot(x, 274, 9.5, "#e9e2df")}<path d="M${x} 265v18M${x - 9} 274h18" stroke="#8c7b80" stroke-width="2"/>${dot(x, 274, 3, "#2e262b")}</g>`).join("")}</g>`,
    },

    den: {
      clip: { src: "2023/02/22/151766-801443722", page: "hoi-an-vietnam-asia-river-boat-151766", by: "Quankawa", at: ["Hoàng hôn Hội An", "Dusk in Hoi An"] },
      back: () => `${many(14, (i) => dot((i * 67 + 20) % 395, 30 + (i * 43) % 120, 1.6, "#ffe9b0", `class="ls-star" style="--i:${i}"`))}${[[120, 66, 74], [186, 56, 60], [242, 62, 82], [304, 50, 62], [354, 60, 76]].map(([x, w, h], i) => `<rect x="${x}" y="${262 - h}" width="${w}" height="${h}" fill="${i % 2 ? "#b9782f" : "#cf8d38"}"/><path d="M${x - 6} ${264 - h}q${w / 2 + 6}-22 ${w + 12} 0z" fill="#5f2a22"/>${many(2, (k) => `<rect x="${x + 9 + k * (w / 2 - 4)}" y="${278 - h}" width="${w / 2 - 15}" height="21" rx="3" fill="#ffd970"/>`)}`).join("")}`,
      // Nhón chân đưa que lửa thắp từng chiếc đèn trên dây, hoa đăng trôi dưới sông
      front: () => `<defs>${grad("den", "#ff8a66", "#c22b30")}${grad("gold", "#ffe08a", "#dd9a1f")}${grad("dress", "#3f7fd0", "#234f96")}</defs>
        ${many(7, (i) => `<path class="lc-petal" style="--i:${i}" d="M${196 + (i * 47) % 190} ${146 + (i * 23) % 30}q6-5 8 2-4 6-8-2z" fill="${i % 2 ? "#ff7fb6" : "#ffb0d0"}"/>`)}
        ${line("M178 150Q232 166 292 146", "#7c5a2e", 2)}
        ${[[198, 156, "#f2784b", "#ffb36b"], [226, 159, "#c96bd1", "#f3b1ff"], [254, 156, "#2aa9a0", "#9ff0df"]].map(([x, y, c, l], i) => `<g class="lc-lamp" style="--i:${i}">${dot(x, y + 15, 21, l, 'class="lc-halo" opacity=".4"')}<path d="M${x - 5} ${y}h10v4h-10z" fill="#dd9a1f"/><ellipse cx="${x}" cy="${y + 15}" rx="13" ry="12" fill="${c}"/><ellipse class="lc-lit" cx="${x}" cy="${y + 15}" rx="13" ry="12" fill="${l}"/><path d="M${x} ${y + 3}v24m-6-22q-5 10 0 20m12-20q5 10 0 20" fill="none" stroke="#fff" stroke-width="1.300" opacity=".55"/><path d="M${x - 5} ${y + 26}h10v3h-10z" fill="#dd9a1f"/>${line(`M${x - 2} ${y + 30}v8m4-8v8`, "#dd9a1f", 1.8)}</g>`).join("")}
        <path d="M0 274h400v186H0z" fill="#17406a" opacity=".82"/><g class="ls-ripple">${many(10, (i) => line(`M${i * 56} ${282 + (i % 3) * 6}q9-4 18 0t18 0`, "#8fc4e6", 2, 'opacity=".55"'))}</g>
        <path d="M276 276h124v9H276z" fill="#9a6b40"/><path d="M276 276h124v3H276z" fill="#c8935c"/><path d="M290 285h7v60h-7zm84 0h7v60h-7z" fill="#6e4828"/>
        ${many(3, (i) => { const x = 192 + i * 30; return `<g class="ls-float" style="--i:${i}"><ellipse cx="${x}" cy="292" rx="15" ry="3.500" fill="#ffb547" opacity=".45"/><path d="M${x - 12} 281q5 1 6 5 1-7 6-9 5 2 6 9 1-4 6-5-1 9-7 10h-10q-6-1-7-10z" fill="${["#ff7fa6", "#ffc04d", "#d88af0"][i]}"/><path class="lc-flame" d="M${x} 268q5 6 0 11-5-5 0-11z" fill="#fff1b0"/></g>`; })}
        <g class="lc-tiptoe">${line("M306 252l-2 18", "#f2efe6", 10)}${line("M334 252l2 18", "#f2efe6", 10)}<path d="M292 277q0-8 9-8h8v8zM331 277v-8h8q9 0 9 8z" fill="#7a2e22"/>
          <path d="M286 236q34 14 68 0l8 24q-42 12-84 0z" fill="url(#lc-dress)"/><path d="M281 255q39 12 78 0" fill="none" stroke="#ffe08a" stroke-width="2.500"/>${bloom(300, 249, "#ffe08a", 4)}${bloom(340, 249, "#ffe08a", 4)}${bloom(320, 253, "#ffb0d0", 4)}
          <ellipse cx="320" cy="210" rx="46" ry="35" fill="url(#lc-den)" stroke="#9c1f28" stroke-width="2"/><path d="M320 176v69M297 181q-18 29 0 58M343 181q18 29 0 58M282 190q-8 20 0 40M358 190q8 20 0 40" fill="none" stroke="#ffc3a8" stroke-width="2" opacity=".5"/><path d="M286 194q7-11 20-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>
          <path d="M298 239h44v7h-44z" fill="url(#lc-gold)"/><path d="M294 183q-3-25 26-25t26 25q-26-11-52 0z" fill="#234f96"/>${[["M292 182q28-14 56 0", "#3f7fd0"], ["M294 175q26-13 52 0", "#2c61b2"], ["M297 168q23-12 46 0", "#3f7fd0"]].map(([d, c]) => line(d, c, 7.5)).join("")}<path d="M293 179q27-13 54 0M295 172q25-12 50 0" fill="none" stroke="#ffe08a" stroke-width="1.300"/>${bloom(320, 172, "#ffe08a", 5)}
          ${face(319, 209, { k: "#3a1010", cheek: "#ffd0b5" })}
          <g class="lc-pole">${line("M276 222q-10-2-15-10", "#d84236", 9)}${line("M268 226L244 192", "#8a5a33", 3.5)}<path class="lc-flame" d="M243 176q8 9 1 16-9-6-1-16z" fill="#ffd34d"/><path class="lc-flame" d="M243.500 182q4 5 .5 9-5-4-.5-9z" fill="#fff6cf"/>${dot(261, 213, 6.5, "#ffc3a8", 'stroke="#9c1f28" stroke-width="1.500"')}</g>
          <g class="lc-wave">${line("M364 222q12-3 13-17", "#d84236", 9)}${dot(377, 202, 6.5, "#ffc3a8", 'stroke="#9c1f28" stroke-width="1.500"')}</g></g>
        <g class="lc-moth"><path d="M282 176q-7-7-8 0 0 6 8 2 8 4 8-2-1-7-8 0z" fill="#fff3c9"/></g>`,
    },

    sen: {
      clip: { src: "2021/10/29/93764-642181960", page: "sunrise-aerial-view-can-tho-bridge-93764", by: "MingMedia", at: ["Bình minh Cần Thơ", "Sunrise in Can Tho"] },
      back: () => `${dot(232, 172, 24, "#fff0b8")}<g class="ls-bank">${many(2, (k) => `<g transform="translate(${k * 400})"><path d="M0 238q100-22 200-6t200-6v34H0z" fill="#4f9f63"/>${[26, 120, 246, 344].map((x, i) => `<g transform="translate(${x} ${i % 2 ? 228 : 232})"><path d="M0 0q7-32 2-62" fill="none" stroke="#8a6039" stroke-width="5"/><path d="M2-62q-26-14-38 6 20-6 38-6zq26-14 38 6-20-6-38-6zq-10-26-32-20 20 4 32 20zq10-26 32-20-20 4-32 20z" fill="#2f8050"/></g>`).join("")}</g>`)}</g><rect y="250" width="400" height="50" fill="#5fb7b4"/>`,
      // Đội nón lá, quàng khăn rằn, chèo xuồng trái cây; vịt con ngồi mũi xuồng, cá nhảy bên mạn
      front: () => `<defs>${grad("sen", "#ffe3f0", "#ef7fb3")}${grad("petal", "#ffbfdc", "#dc5f9c")}${grad("straw", "#fff0c2", "#dca850")}${grad("wood", "#b67a45", "#7a4a26")}</defs>
        <g class="lc-dragonfly"><path d="M214 176l20 4" stroke="#2f6fb8" stroke-width="3" stroke-linecap="round"/><g class="lc-flutter"><path d="M222 177q-4-14-12-13 0 9 12 13zq6-13 13-11-1 9-13 11z" fill="#d5f4ff" opacity=".9"/></g>${dot(212, 175.500, 3, "#2f6fb8")}</g>
        <g class="lc-fish"><path d="M180 270q10-12 24-4 6-7 11-6-3 6-2 12-6 0-10-4-14 9-23 2z" fill="#ffa23d"/>${dot(187, 268, 1.8, "#43281a")}<path d="M195 264q4 4 0 8" fill="none" stroke="#fff" stroke-width="1.600"/></g><g class="lc-splash" fill="#e5fbff">${dot(188, 274, 3)}${dot(198, 270, 2.4)}${dot(208, 275, 3)}</g>
        <g class="ls-boat"><g class="lc-duck"><path d="M196 250q-2-12 8-13 0-10 10-9 8 1 7 10 8 3 4 12z" fill="#ffd84d"/><path d="M206 231l-9 3 8 4z" fill="#f2863a"/>${dot(211, 232, 1.8, "#3a2a10")}<path d="M209 243q7 5 12-2" fill="none" stroke="#e0aa22" stroke-width="2" stroke-linecap="round"/></g>
          ${dot(236, 250, 9.5, "#f6a623")}${line("M229 246q7-5 14 0", "#ffcf72", 2)}${dot(253, 248, 10.5, "#e2483d")}<path d="M245 249q-1-20 10-21 4 9-2 21z" fill="#ffd84d"/><path d="M252 249q3-19 14-17 1 10-7 18z" fill="#ffc62e"/>${dot(244, 238, 7.5, "#7cb342")}<path d="M260 240q8-9 15 0l-3 13h-9z" fill="#e7b34a"/><path d="M267 236q-8-7-5-11 5 2 5 11 0-10 6-12 2 6-6 12z" fill="#3d9a58"/><path d="M262 243l9 8m0-8l-9 8" stroke="#b57f22" stroke-width="1.300"/>${dot(277, 251, 7, "#8e4cb5")}
          <path d="M300 246q0-10 10-10h32q10 0 10 10v10h-52z" fill="#3d9a58"/>
          <path d="M276 226q2-26 20-31l8 44q-22 3-28-13zM376 226q-2-26-20-31l-8 44q22 3 28-13z" fill="url(#lc-petal)" stroke="#c94f8c" stroke-width="1.200"/><path d="M288 206q6-20 20-26l8 52zM364 206q-6-20-20-26l-8 52z" fill="url(#lc-petal)" stroke="#c94f8c" stroke-width="1.200"/>
          <path d="M326 168q32 30 28 52-4 24-28 24t-28-24q-4-22 28-52z" fill="url(#lc-sen)" stroke="#d2609a" stroke-width="1.500"/>
          ${face(325, 214, { k: "#4a1f38", s: .95 })}
          <path d="M301 234q25 12 50 0l2 8q-27 13-54 0z" fill="#fff"/><path d="M303 237l5 7m4-5l4 7m5-6l3 7m6-7l1 7m8-8v7m9-9l-1 7M301 239q25 11 51 0" fill="none" stroke="#2c2c3c" stroke-width="1.800"/><path class="lc-scarf" d="M347 240q14 2 14 14l-6-2-3 6q-8-6-9-15z" fill="#fff" stroke="#2c2c3c" stroke-width="1.500"/>
          <g class="lc-hat"><path d="M326 156l42 36q-42 14-84 0z" fill="url(#lc-straw)" stroke="#b98638" stroke-width="1.500"/><path d="M310 170q16 6 32 0M297 181q29 10 58 0" fill="none" stroke="#c4913f" stroke-width="1.500"/><path d="M326 158l-22 36M326 158l22 36M326 158v40" stroke="#c4913f" stroke-width="1" opacity=".6"/></g><path d="M300 194q-1 32 24 38M352 194q1 32-24 38" fill="none" stroke="#d8468a" stroke-width="2"/>
          <path d="M184 246q10 32 42 34h118q38-2 52-36-20 10-46 10H232q-28 0-48-8z" fill="url(#lc-wood)"/><path d="M196 260q12 6 32 6h116q24 0 40-8" fill="none" stroke="#dba36b" stroke-width="3" stroke-linecap="round"/><path d="M208 271h160" stroke="#5f381b" stroke-width="1.800" opacity=".6"/>${dot(196, 254, 3.6, "#fff")}${dot(196, 254, 1.8, "#2c2c3c")}
          <g class="ls-oar">${line("M382 206l-32 82", "#8a5a33", 5)}<path d="M352 278l-13 22h15l7-19z" fill="#c8935c"/><g>${line("M352 232q14 2 23-5", "#ee8fbb", 8.5)}${line("M304 236q34 16 62 14", "#ee8fbb", 8.5)}${dot(374, 226, 6.3, "#ffe3f0", 'stroke="#d2609a" stroke-width="1.500"')}${dot(365, 249, 6.3, "#ffe3f0", 'stroke="#d2609a" stroke-width="1.500"')}</g></g></g>
        <path d="M0 276q50-5 100 0t100 0 100 0 100 0v184H0z" fill="#3b9d9b" opacity=".82"/><g class="ls-ripple">${many(10, (i) => line(`M${i * 56} ${283 + (i % 3) * 6}q9-5 18 0t18 0`, "#d9f5ef", 2.5, 'opacity=".8"'))}</g>
        <g class="lc-pads"><ellipse cx="222" cy="294" rx="20" ry="5" fill="#3f9c5b"/><ellipse cx="250" cy="298" rx="16" ry="4" fill="#57b873"/>${line("M232 294v-14", "#3f9c5b", 2.5)}<path d="M232 268q9 8 4 15h-8q-5-7 4-15z" fill="#ff8fc0"/><path d="M224 274q0 9 6 10m10-10q0 9-6 10" fill="none" stroke="#ffbfdc" stroke-width="3.500" stroke-linecap="round"/></g>`,
    },

    la: {
      clip: { src: "2024/06/05/215450", page: "waterfall-aerial-view-drone-forest-215450", by: "Quankawa", at: ["Thác Pa Sỹ, Măng Đen", "Pa Sy Waterfall, Mang Den"] },
      back: () => `<path d="M0 0h400v96q-16 44-26 6-12 74-28 4-12 40-24-4-12 92-28 2-14 52-28-2-14 30-26 2-16 84-32 0-12 40-26 0-16 62-32-2-14 30-30 2-18 50-34 0-60 20-86-4z" fill="#12332c"/>${[[150, 128, 44], [182, 146, 34], [214, 120, 60], [246, 140, 30]].map(([x, y, h], i) => `<path class="ls-stone" style="--i:${i}" d="M${x - 11} ${y}h22l-9 ${h}q-2 5-4 0z" fill="#e0f2c4"/>`).join("")}`,
      // Đeo ba lô, chống gậy băng rừng, vẫy bạn đi theo; khỉ con đu dây, ếch nhảy, bướm lượn
      front: () => `<defs>${grad("la", "#d3f28b", "#43a053")}${grad("pack", "#ff9f4d", "#d4582a")}${grad("fern", "#4fb06a", "#1f6b45")}</defs>
        <g class="ls-cone"><path d="M318 190L150 150v70z" fill="#fff3b0" opacity=".26"/></g>
        <g class="lc-vine">${line("M214 90q-6 30 0 64", "#3d7a45", 4)}<path d="M212 118q-12-4-14 5 9 4 14-5zm2 18q12-5 15 4-9 5-15-4z" fill="#57b873"/>
          ${line("M214 152q2 12-3 20", "#8a5734", 5)}${line("M218 186q16 2 14 16-3 8-9 3", "#8a5734", 4)}<ellipse cx="212" cy="186" rx="11" ry="13" fill="#9c6640"/><ellipse cx="211" cy="189" rx="6.500" ry="8" fill="#f0c89b"/>${line("M204 184q-10 2-12 10", "#8a5734", 5)}${line("M206 197l-5 9m14-9l3 9", "#8a5734", 5)}${dot(199, 168, 4.5, "#9c6640")}${dot(223, 168, 4.5, "#9c6640")}${dot(211, 168, 11.5, "#9c6640")}<path d="M211 162q8-4 9 5 0 9-9 9t-9-9q1-9 9-5z" fill="#f6d3aa"/>${mini(211, 168, .8, "#43281a")}<path d="M187 196q6-7 10-1-2 8-8 6z" fill="#ffd84d"/></g>
        ${many(6, (i) => dot(200 + (i * 53) % 180, 168 + (i * 37) % 84, 2.4, "#f2ff9a", `class="ls-fly" style="--i:${i}"`))}
        ${[[262, 168, "#ff8fc0"], [246, 232, "#ffc94d"]].map(([x, y, c], i) => `<g class="lc-butterfly" style="--i:${i}"><g class="lc-flutter"><path d="M${x} ${y}q-12-12-13-1 1 8 13 4zq12-12 13-1-1 8-13 4z" fill="${c}"/></g>${line(`M${x} ${y - 2}v8`, "#43281a", 2)}</g>`).join("")}
        <path d="M30 460q80-166 212-174 32 0 74-4t84 2v176z" fill="#1f5a3d"/><path d="M100 460q70-162 196-168 54 0 104-4v172z" fill="#2f7a4f"/>
        <g class="lc-frog"><path d="M226 288q0-13 14-13t14 13q-14 5-28 0z" fill="#8fd14f"/>${dot(233, 275, 4.5, "#8fd14f")}${dot(247, 275, 4.5, "#8fd14f")}${dot(233, 274.500, 2.2, "#173a24")}${dot(247, 274.500, 2.2, "#173a24")}${line("M235 283q5 4 10 0", "#173a24", 1.6)}</g>
        <g class="lc-hike"><path d="M340 206q34-8 40 12v28q-2 12-16 12h-24z" fill="url(#lc-pack)" stroke="#a8431d" stroke-width="1.500"/><rect x="356" y="228" width="20" height="18" rx="5" fill="#ffc078"/><path d="M356 234h20" stroke="#a8431d" stroke-width="2"/><rect x="338" y="192" width="42" height="13" rx="6.500" fill="#3b6fb8"/><path d="M350 192v13m18-13v13" stroke="#ffe08a" stroke-width="3"/>
          <g class="lc-step">${line("M308 250l-2 24", "#3f9150", 9)}<path d="M292 286q-1-13 9-13h10v13z" fill="#8a5734"/><path d="M291 285h21v4h-21z" fill="#43281a"/></g><g class="lc-step lc-other">${line("M334 250l2 24", "#3f9150", 9)}<path d="M322 286q-1-13 9-13h10v13z" fill="#8a5734"/><path d="M321 285h21v4h-21z" fill="#43281a"/></g>
          <path d="M320 156q48 24 42 64-5 34-42 36-37-2-42-36-6-40 42-64z" fill="url(#lc-la)" stroke="#2f7d45" stroke-width="2"/><path d="M320 162v22M320 178l-15 9M320 178l15 9M320 254v-10M320 250l-18-9M320 250l18-9M284 222q-2-16 5-26" fill="none" stroke="#2f7d45" stroke-width="2.200" stroke-linecap="round" opacity=".5"/><path d="M288 200q4-14 16-22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/>
          <path d="M293 236q27 11 54 0v7q-27 11-54 0z" fill="#ef5a3c"/><path d="M314 242l-6 13 9-3 5 7 2-16z" fill="#d8432b"/>${[300, 312, 328, 340].map((x) => dot(x, 241.500, 1.5, "#fff")).join("")}
          <path d="M283 194q37-18 74 0l-3 8q-34-15-68 0z" fill="#8a5734"/>${dot(320, 190, 8.5, "#ffe08a", 'stroke="#43281a" stroke-width="2.500"')}${dot(318, 188, 3.4, "#fff")}
          ${face(319, 218, { k: "#173a24" })}
          <g class="lc-stick">${line("M268 198l-6 92", "#8a5734", 4.5)}${line("M282 232q-10 3-16-6", "#57b05f", 9)}${dot(266, 225, 6.5, "#d3f28b", 'stroke="#2f7d45" stroke-width="1.500"')}</g>
          <g class="lc-wave">${line("M358 226q14-2 16-18", "#57b05f", 9)}${dot(374, 205, 6.5, "#d3f28b", 'stroke="#2f7d45" stroke-width="1.500"')}</g></g>
        <path d="M384 300q-4-26-26-34 10 14 10 34zM392 300q-2-34 10-44v44zM196 300q4-22 24-30-8 14-8 30zM190 300q0-22-14-32 2 16 2 32z" fill="url(#lc-fern)"/>${bloom(382, 290, "#ff8fc0", 5)}${bloom(202, 292, "#ffc94d", 4)}`,
    },

    // Bạn bè quanh ghế của Sóng: cua vẫy càng, bóng nảy, hải âu, nốt nhạc
    beach: () => `<svg class="login-song-fun" viewBox="0 0 320 310" aria-hidden="true">
      <g class="lc-bird">${line("M-70 20q13-15 23 0 10-15 23 0", "#fff", 6)}${line("M-20-22q9-11 17 0 8-11 17 0", "#fff", 5)}</g>
      <g class="lc-note"><path d="M58 70v-34l24-6v32" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>${dot(51, 71, 8, "#fff")}${dot(75, 63, 8, "#fff")}</g>
      <g transform="translate(-58 4)"><g class="lc-ball"><circle cx="-58" cy="262" r="24" fill="#fff"/><path d="M-58 238q-26 24 0 48-24 0-24-24t24-24z" fill="#ef5a3c"/><path d="M-58 238q26 24 0 48 24 0 24-24t-24-24z" fill="#2aa9a0"/><circle cx="-58" cy="239" r="5" fill="#ffc94d"/></g></g>
      <g class="lc-crab"><path d="M-4 296l-10 10m16-7l-6 11m42-14l10 10m-16-7l6 11" stroke="#c93f26" stroke-width="5" stroke-linecap="round"/><g class="lc-claw">${line("M-4 282q-16-2-16-16", "#e8573a", 7)}<path d="M-30 256q0-14 12-14l-3 11 10-5q3 14-10 16-9 0-9-8z" fill="#e8573a"/></g><g class="lc-claw lc-other">${line("M44 282q16-2 16-16", "#e8573a", 7)}<path d="M70 256q0-14-12-14l3 11-10-5q-3 14 10 16 9 0 9-8z" fill="#e8573a"/></g><ellipse cx="20" cy="286" rx="27" ry="18" fill="#f26a4b"/>${line("M12 270v-9m16 9v-9", "#e8573a", 4)}${dot(12, 258, 6, "#fff")}${dot(28, 258, 6, "#fff")}${dot(13, 259, 3, "#2b1a14")}${dot(27, 259, 3, "#2b1a14")}${line("M13 288q7 6 14 0", "#7c2414", 3)}</g></svg>`,
  };
})();
