// Khám phá tại chỗ: tìm trong cẩm nang và hỏi Sóng mà không cần đổi tab.
const Discovery = (() => {
  const menu = $("#menu");
  const query = $("#discoveryQuery");
  const dock = $(".discovery-collections");
  const launcher = $("#discoveryAsk");
  const guide = $("#discoveryGuide");
  const form = $("#discoveryQuestion");
  const input = form.querySelector("input");
  const answer = $("#discoveryAnswer");
  const prompts = guide.querySelector(".discovery-prompt-list");
  const collections = {
    coast: {label:"🌊 Biển & thiên nhiên", lead:"Bãi biển, bán đảo và suối cho nhóm thích thiên nhiên.", ids:["mykhe","sontra","namo","suoiluong","haivan","tiensa","phamvandong"], pattern:/bien|thien nhien|son tra|hai van|bo bien|mep nuoc/},
    culture: {label:"🏛️ Văn hóa & trong nhà", lead:"Trời mưa, thử ghé bảo tàng hoặc xem tranh nha.", ids:["danangmuseum","finearts","dongdinh","cham","hoangsa","art3d","chohan"], pattern:/trong nha|troi mua|mua|bao tang|van hoa|nghe thuat/},
    night: {label:"🌃 Đi chơi tối", lead:"Dạo sông Hàn, đi du thuyền hoặc ghé chợ đêm.", ids:["dragon","cruise","helio","chodemst","songhan","loveb","rooftop"], pattern:/buoi toi|di toi|ve dem|di dem|cho dem|hoang hon|len den/},
    free: {label:"⭐ Miễn phí", lead:"Miễn vé vào. Chi phí đi lại và dịch vụ tính riêng.", ids:["mykhe","dragon","hoangsa","apec","sontra","conga","namo","loveb","songhan","phamvandong"], pattern:/mien phi|khong mat phi|khong ton tien|it ton/},
  };
  const aliases = {
    danangmuseum:["bảo tàng thành phố","bảo tàng lịch sử","31 trần phú","42 bạch đằng"],
    finearts:["bảo tàng mỹ thuật","bảo tàng tranh", "mỹ thuật"],
    hoangsa:["bảo tàng hoàng sa","nhà trưng bày hoàng sa","hoàng sa"],
    suoiluong:["suối lương","khu sinh thái suối lương"],
    mykhe:["mỹ khê"], mikazuki:["mikazuki", "công viên nước mikazuki"], dragon:["cầu rồng"], cruise:["du thuyền"], conga:["con gà"],
    cham:["bảo tàng chăm","điêu khắc chăm"], dongdinh:["đồng đình"], stmarina:["marina","santorini"],
    apec:["apec","cánh diều"], namo:["nam ô"], haivan:["đèo hải vân","hải vân quan"],
    nuocdua:["nước dừa","dừa lạnh"], phamvandong:["phạm văn đồng"],
  };
  const tips = {
    mykhe:{best:"Đón bình minh lúc sáng sớm hoặc dạo biển khi chiều mát.", near:["phamvandong","nuocdua"]},
    dragon:{best:"Ghé lúc chạng vạng để ngắm cầu lên đèn. Xem lịch phun lửa trước khi đi.", near:["loveb","cruise"]},
    dongdinh:{best:"Đi ban ngày và dành thời gian cho cả khu nhà rường lẫn lối đi dưới tán cây.", near:["sontra","stmarina"]},
    namo:{best:"Chọn lúc trời sáng và kiểm tra thủy triều trước khi xuống bãi đá.", near:["haivan","goica"]},
    apec:{best:"Một điểm dừng ngắn vào chiều muộn, tiện ghép với các điểm ven sông trung tâm.", near:["cham","dragon"]},
  };
  let collection = "";
  let profile;
  let selected;
  let queryTimer;

  const find = id => CATALOG.find(item => item.id === id);
  const words = value => normalized(value).replace(/[^a-z0-9]+/g, " ").trim();
  const more = item => SongTrip.place() ? VNInfo.item(item.id) : null; // mô tả, giá, lúc nên đi của nơi ngoài Đà Nẵng
  const searchText = item => words([item.name, item.area, item.desc, more(item)?.desc, ...(more(item) ? SongExplore.kind(item.id) || [] : []), ...(aliases[item.id] || [])].filter(Boolean).join(" "));
  const mapUrl = item => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(item.name + (item.area ? " " + item.area : "") + " " + SongTrip.name());

  function syncProfile() {
    if (profile === db.session) return;
    profile = db.session;
    query.value = "";
    collection = "";
    selected = null;
    if (guide.open) guide.close();
  }

  function current() {
    syncProfile();
    for (const button of dock.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.collection === collection));
    }
    const term = words(query.value);
    return {
      active: Boolean(term || collection),
      matches: (item) => (!collection || collections[collection].ids.includes(item.id))
        && (!term || term.split(" ").every(word => searchText(item).includes(word))),
    };
  }

  function chips(labels) {
    prompts.replaceChildren(...labels.map(label => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.dataset.guidePrompt = label;
      return button;
    }));
  }
  const generalPrompts = ["Đi đâu khi trời mưa?", "Đi chơi buổi tối", "Đi đâu miễn phí?"];
  const placePrompts = ["Đi lúc nào?", "Nên ghép với đâu?", "Giá bao nhiêu?"];

  function suggestions(items, lead) {
    answer.innerHTML = `<p>${lead}</p><div class="discovery-guide-list">${items.map(item =>
      `<button type="button" data-guide-place="${item.id}">${item.emoji} ${esc(item.name)}</button>`).join("")}</div>`;
    chips(generalPrompts);
  }

  function placeAnswer(item, intent = "") {
    selected = item;
    const info = more(item), details = tips[item.id] || (info?.when ? {best: info.when} : item);
    const best = info?.when ? ` data-keep data-no-i18n lang="${info.lang}"` : "";
    const nearby = (details.near || []).map(find).filter(Boolean);
    const place = item.area ? `<p class="discovery-area">${esc(item.area)}</p>` : "";
    const price = info ? `<span data-no-i18n>${SongExplore.priceHtml(item.id)}</span>` : item.priceNote ? "Chưa có giá, bạn xem tại nơi bán nhé." : item.price ? `${catalogPrice(item)} / ${esc(item.unit)} (tham khảo)` : "Miễn phí";
    const lead = intent === "price" ? `<p><strong>${price}</strong>${item.price ? " · Kiểm tra giá trước ngày đi nha." : ""}</p>`
      : intent === "when" ? `<p${best}>${esc(details.best || (item.cat === "food" || item.cat === "drink"
        ? "Chọn theo giờ ăn hoặc giờ nghỉ của nhóm. Kiểm tra giờ mở cửa nếu bạn đã nhắm một quán cụ thể."
        : "Chọn lúc cả nhóm có thời gian thong thả. Kiểm tra giờ mở cửa và điều kiện tại chỗ trước khi đi."))}</p>`
      : intent === "pair" ? `<p>${nearby.length ? "Các điểm dễ ghép cùng buổi." : "Xem thêm điểm cùng chủ đề trong Khám phá."}</p>`
      : `<p${info?.desc ? ` data-keep data-no-i18n lang="${info.lang}"` : ""}>${esc(info?.desc || item.desc || (item.cat === "food" ? "Món nên thử ở " : "Điểm nên ghé ở ") + SongTrip.name() + ".")}</p>${details.best ? `<p${best}>${esc(details.best)}</p>` : ""}`;
    answer.innerHTML = `<h3>${item.emoji} ${esc(item.name)}</h3>${place}${lead}
      ${intent === "pair" && nearby.length ? `<div class="discovery-guide-list">${nearby.map(other => `<button type="button" data-guide-place="${other.id}">${esc(other.name)}</button>`).join("")}</div>` : ""}
      <div class="discovery-guide-links"><button type="button" data-guide-locate="${item.id}">Xem thẻ</button>
      <a href="${esc(mapUrl(item))}" target="_blank" rel="noopener noreferrer">Bản đồ ↗</a>
      ${item.sourceUrl ? `<a href="${esc(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">Thông tin điểm đến ↗</a>` : ""}</div>`;
    chips(placePrompts);
  }

  function open(id) {
    syncProfile();
    input.value = "";
    const item = id && find(id);
    if (item) placeAnswer(item);
    else {
      selected = null;
      answer.innerHTML = "<p>Bạn muốn tìm chỗ chơi, món ăn hay khách sạn?</p>";
      chips(generalPrompts);
    }
    if (!guide.open) guide.showModal();
  }

  function openLodging(value = "") {
    guide.close();
    if (SongTrip.place()) { menuFilter = "stay"; return refreshPanels("menu"); }
    if (value) addMsg(esc(value), "user");
    HotelAdvice.start(value);
  }

  function respond(value) {
    const phrase = words(value);
    if (!phrase) return;
    const lodging = /\b(khach san|cho o|cho nghi|phong doi|phong khach san|resort|homestay|can ho|villa)\b/;
    if (lodging.test(phrase) && !/\b(ve vao|cong vien nuoc)\b/.test(phrase))
      return openLodging(value.trim());
    const padded = " " + phrase + " ";
    let best;
    let length = 0;
    for (const item of CATALOG) {
      const names = [item.name, ...(aliases[item.id] || [])].map(words);
      for (const name of names) {
        if (name.length > length && padded.includes(" " + name + " ")) {
          best = item;
          length = name.length;
        }
      }
    }
    const price = / (gia|bao nhieu|may tien|mat phi|tien ve) /.test(padded) && !/ mien phi | khong mat phi | it ton | gia dinh /.test(padded);
    const intent = price ? "price" : / (luc nao|buoi nao|gio nao|khi nao|mat troi|buoi sang|buoi chieu|sang som) /.test(padded) ? "when"
      : / (ghep|gan dau|ket hop|gan cho) /.test(padded) ? "pair" : "";
    if (best || (selected && intent)) return placeAnswer(best || selected, intent);
    const group = ["free","night","culture","coast"].map(key => collections[key]).find(item => item.pattern.test(phrase));
    if (group) {
      selected = null;
      const ranked = group.ids.map(find).filter(Boolean);
      return suggestions(ranked.slice(0, 4), group.lead);
    }
    selected = null;
    suggestions(CATALOG.filter(item => item.cat === "place" && item.area).slice(0, 4),
      "Sóng chưa tìm thấy điểm này. " + (SongTrip.place() ? "Bạn hỏi trong Trò chuyện, hoặc chọn bên dưới." : "Thử “Mỹ Khê”, “Đồng Đình” hoặc chọn bên dưới."));
  }

  function locate(id) {
    const item = find(id);
    if (!item) return;
    guide.close();
    clearTimeout(queryTimer);
    query.value = "";
    collection = "";
    menuFilter = item.cat;
    refreshPanels("menu");
    const card = document.getElementById("discovery-" + id);
    if (!card) return;
    card.scrollIntoView({block:"nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
    card.querySelector("[data-ask-place]")?.focus({preventScroll:true});
  }

  dock.innerHTML = Object.entries(collections).map(([key, item]) =>
    `<button type="button" data-collection="${key}" aria-pressed="false">${item.label}</button>`).join("");
  dock.addEventListener("click", e => {
    const key = e.target.closest("[data-collection]")?.dataset.collection;
    if (!key) return;
    clearTimeout(queryTimer);
    collection = collection === key ? "" : key;
    menuFilter = "all";
    refreshPanels("menu");
    if (collection) $("#menuBody").scrollIntoView({block:"start"});
  });
  query.addEventListener("input", () => {
    clearTimeout(queryTimer);
    queryTimer = setTimeout(() => {
      if (menuFilter === "stay") HotelCatalog.resetPage();
      else menuFilter = "all";
      collection = "";
      refreshPanels("menu");
    }, 120);
  });
  form.addEventListener("submit", e => {
    e.preventDefault();
    respond(input.value);
    input.value = "";
  });
  launcher.addEventListener("click", () => open());
  menu.addEventListener("click", e => {
    const key = e.target.closest("[data-ask-place]")?.dataset.askPlace;
    if (key) open(key);
  });
  guide.addEventListener("click", e => {
    if (e.target.closest("[data-guide-close]")) return guide.close();
    if (e.target.closest("[data-guide-lodging]")) return openLodging();
    if (e.target.closest("[data-guide-chat]")) {
      guide.close();
      return switchTab("chat");
    }
    const button = e.target.closest("[data-guide-place],[data-guide-locate],[data-guide-prompt]");
    if (!button) return;
    if (button.dataset.guideLocate) return locate(button.dataset.guideLocate);
    if (button.dataset.guidePlace) return placeAnswer(find(button.dataset.guidePlace));
    respond(button.dataset.guidePrompt);
  });

  return { current, mapUrl };
})();
