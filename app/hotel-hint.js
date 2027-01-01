/* Sóng chủ động tư vấn chỗ ở:
   1. Lúc khảo sát: mỗi câu hỏi khách sạn có sẵn gợi ý hợp với người dùng (đánh dấu "· gợi ý" + lý do),
      thêm nút "✨ Để Sóng chọn giúp" điền luôn hạng sao, khu ở, tiện ích. Người dùng vẫn bấm chọn khác được.
   2. Bước chọn phòng: đưa 3 phòng hợp nhất kèm lý do, không chỉ liệt kê tên.
   3. Sau khảo sát: khi đang dùng giá dự trù, hoặc vừa đổi thu nhập/số người, Sóng tự mời xem phòng hợp. */
const HotelHint = (() => {
  const team = () => typeof Team !== "undefined";
  const couple = () => team() && Team.isCouple && Team.isCouple();

  function suggest(p) {
    const styles = p.styles || [], inc = p.income || 0, student = p.occupation === "student";
    const why = [];
    let stars = student || (inc && inc < 8e6) ? 2 : inc >= 25e6 ? 4 : 3;
    if (student) why.push("bạn còn đi học");
    else if (inc) why.push(`thu nhập khoảng ${short(inc)}/tháng`);
    if (p.budget === "save") stars = Math.min(stars, 2);
    if (p.budget === "comfy" && !inc) stars = Math.max(stars, 4); // có thu nhập thì theo thu nhập, tránh vòng lặp “đã chọn 4 sao nên gợi ý 4 sao”
    if (couple() && !student && stars < 4) { stars++; why.push("đi cặp đôi nên ở xinh hơn chút"); }
    let area = "beach", areaWhy = "ra biển chỉ vài bước, đi đâu cũng tiện";
    if (styles.includes("party")) { area = "river"; areaWhy = "gần Cầu Rồng, phố đêm Bạch Đằng, đi chơi tối tiện"; }
    else if (styles.includes("food") && !styles.includes("chill")) { area = "center"; areaWhy = "gần chợ Hàn, chợ Cồn, nhiều quán ngon"; }
    else if (styles.includes("explore") && !styles.includes("chill")) { area = "center"; areaWhy = "ở giữa thành phố, đi Sơn Trà, Ngũ Hành Sơn đều gần"; }
    else if (styles.includes("chill") && stars >= 4) { area = "resort"; areaWhy = "khu nghỉ dưỡng yên tĩnh ven biển"; }
    else if (styles.includes("chill")) areaWhy = "khu An Thượng yên mà gần biển";
    // Chỉ gợi ý khu có phòng đã tra giá ở hạng sao đó, tránh gợi ý mà không có phòng nào để chọn
    const priced = (st, ar) => HOTEL_DATA.hotels.some((h) => h.stars === st && HotelChat.matchesArea(ar, h.area) && h.rooms.some((r) => r.rate));
    if (!priced(stars, area)) {
      const alt = ["beach", "center", "river"].find((a) => priced(stars, a));
      if (alt) { area = alt; areaWhy = alt === "beach" ? "gần biển, hạng này có sẵn nhiều phòng đã tra giá" : "hạng này có sẵn phòng đã tra giá, đi đâu cũng tiện"; }
    }
    const services = [];
    if (student || p.budget === "save") services.push("breakfast");
    if (styles.includes("chill") || couple()) services.push("pool");
    if (styles.includes("photo") && stars >= 3) services.push("view"); // phòng hướng biển hạng thấp hiếm, không ép
    const svcWhy = { breakfast: "có bữa sáng cho đỡ tốn tiền ăn", pool: "có hồ bơi để thư giãn", view: "hướng biển để chụp ảnh" };
    return { stars, area, services: [...new Set(services)], why, areaWhy, svcWhy };
  }

  const tip = (html, line) => `${html}<br><span class="hint">💡 ${line}</span>`;
  const mark = (chips, value) => chips.map((c) => c.value === value ? { ...c, label: c.label + " · gợi ý" } : c);

  // Gói lại câu hỏi khảo sát của HotelChat
  const ask0 = HotelChat.ask, answer0 = HotelChat.answer;
  HotelChat.ask = function (step, q) {
    const p = surveyUser().profile, s = suggest(p);
    if (step === "hotelStars") return ask0(step, (html, chips) => q(
      tip(html, `Sóng gợi ý <b>${s.stars} sao</b>${s.why.length ? ` vì ${s.why.join(", ")}` : ""}. Bấm “Để Sóng chọn giúp” là mình chọn luôn khu ở và tiện ích hợp với bạn.`),
      [{ label: "✨ Để Sóng chọn giúp", value: "__hotel:auto" }, ...mark(chips || [], "__hotel:" + s.stars)]));
    if (step === "hotelArea") return ask0(step, (html, chips) => q(
      tip(html, `Với kiểu chơi của bạn, Sóng nghĩ <b>${esc(HOTEL_DATA.areas[s.area])}</b> hợp nhất: ${s.areaWhy}.`),
      mark(chips || [], "__hotel:" + s.area)));
    if (step === "hotelServices") return ask0(step, (html, chips) => {
      // Bật sẵn các tiện ích gợi ý, người dùng bấm để bỏ hoặc thêm
      let h = html;
      for (const id of s.services) h = h.replace(`data-id="${id}" aria-pressed="false"`, `data-id="${id}" aria-pressed="true"`).replace(`class="toggle" data-id="${id}"`, `class="toggle on" data-id="${id}"`);
      return q(s.services.length ? tip(h, `Sóng đã chọn sẵn: ${s.services.map((id) => s.svcWhy[id]).join(", ")}. Bấm vào để bỏ hoặc thêm, rồi bấm Tiếp tục.`) : h, chips);
    });
    if (step === "hotelPick") {
      const l = p.lodging || {}, sum = (l.groups || []).reduce((a, b) => a + b, 0);
      const prefs = { stars: l.stars || 0, area: l.area, services: l.services || [], guests: sum || null,
        ...(l.sharing === "separate" && l.groups?.length === 2 ? { separate: true, groups: [...l.groups] } : {}),
        ...(l.limit && l.limit < 16 ? { limit: l.limit } : {}),
        style: couple() ? "pair" : sum === 1 ? "solo" : sum >= 2 ? "friends" : undefined, cheap: p.budget === "save" };
      const best = HotelAdvice.top(prefs, 3);
      if (!best.length) return ask0(step, q);
      return q(`${best.some((b) => b.exact) ? "Sóng chọn ra 3 phòng hợp với bạn nhất nè 🏨" : "Chưa có phòng khớp hết yêu cầu, Sóng chọn 3 phòng gần nhất nè 🏨"}` +
        `<ol class="hotel-advice-results">${best.map((b) => b.html).join("")}</ol>` +
        `<span class="hint">Chọn một phòng để Sóng tính dự toán. Chưa ưng thì xem thêm hoặc dùng giá dự trù, chọn lại sau cũng được.</span>`,
        [...best.map((b, i) => ({ label: `${i === 0 ? "⭐ " : ""}Chọn ${i + 1}: ${b.label}`, value: "__hotel:" + b.id })),
          { label: "Xem khách sạn", value: "__hotel:browse" }, { label: "Dùng dự trù tạm", value: "__hotel:estimate" }]);
    }
    return ask0(step, q);
  };
  HotelChat.answer = function (step, text, profile) {
    const t = normalized(text);
    const auto = /^(__hotel:auto|(de )?song chon( giup)?( di| nha| luon)?|chon giup( minh| toi| em)?( di| nha)?|nghe (theo )?song|theo (goi y|y) (cua )?song|theo goi y|lay goi y|goi y di|song quyet( di)?)[.!?]*$/.test(t.replace(/^__/, "__"));
    // Gõ "theo gợi ý" ở câu khu ở hoặc tiện ích: lấy luôn gợi ý của Sóng
    if (auto && step === "hotelArea") return answer0(step, "__hotel:" + suggest(profile).area, profile);
    if (auto && step === "hotelServices") {
      const s = suggest(profile);
      (profile.lodging ||= {}).services = s.services;
      msgs.querySelector(".hotel-chat-services:not(.done)")?.classList.add("done");
      return {};
    }
    if (step === "hotelStars" && auto) {
      const s = suggest(profile), l = profile.lodging ||= {};
      Object.assign(l, { stars: s.stars, area: s.area, services: s.services });
      profile.budget ||= s.stars >= 4 ? "comfy" : s.stars === 3 ? "normal" : "save";
      return { intro: `✨ Sóng chọn giúp: <b>${s.stars} sao</b> · ${esc(HOTEL_DATA.areas[s.area])}` +
        (s.services.length ? ` · ${s.services.map((id) => HOTEL_DATA.services[id].toLowerCase()).join(", ")}` : "") +
        `. Muốn đổi thì nhắn “ở 3 sao”, “ở trung tâm”… bất cứ lúc nào nha.` };
    }
    return answer0(step, text, profile);
  };

  // Sau khảo sát: chủ động mời xem phòng hợp
  const invite = (lead) => SongTrip.place() ? null : bot(`🏨 ${lead}`, [{ label: "🏨 Xem phòng hợp với mình", value: "__advice:start" }, { label: "Để sau", value: "__hotel_later" }]);
  const DAY = 864e5;
  const greet0 = greet;
  greet = function () {
    greet0();
    const u = U(), p = u && u.profile;
    if (!p?.onboarded || SongTrip.place() || p.lodging?.selection || Date.now() - (p.hotelNudgeAt || 0) < 3 * DAY) return;
    p.hotelNudgeAt = Date.now(); saveDb();
    setTimeout(() => invite("Bạn đang tính chỗ ở theo giá dự trù. Sóng đã lọc sẵn vài phòng hợp với bạn rồi, xem thử không?"), 2600);
  };
  const finish0 = finishEdit;
  finishEdit = function (intro) {
    const key = editing?.key, before = U() && { ...U().profile };
    const r = finish0(intro);
    const p = P();
    if (["income", "work", "budget", "styles"].includes(key) && before && (before.income !== p.income || before.budget !== p.budget || String(before.styles) !== String(p.styles)))
      setTimeout(() => invite(`Thông tin vừa đổi, chỗ ở hiện tại có thể không còn hợp nhất. Sóng tìm lại phòng cho vừa túi tiền và kiểu chơi mới nha?`), 900);
    return r;
  };
  const commit0 = commitAction;
  commitAction = function (msg, ...rest) {
    const r = commit0(msg, ...rest);
    if (/^Mình cập nhật thu nhập/.test(String(msg)) && P().lodging)
      setTimeout(() => invite("Thu nhập vừa đổi, Sóng xem lại giúp bạn chỗ ở cho vừa túi tiền nha?"), 900);
    return r;
  };
  const route0 = route;
  route = function (text) {
    if (text === "__hotel_later") return bot("Ok nha 😊 Lúc nào cần cứ nhắn “tư vấn khách sạn”, Sóng tìm ngay.", menuChips());
    return route0(text);
  };
  return { suggest };
})();
