/* Bản cài về máy: dựng cảnh ở đầu trang theo nhân vật đang mở và hàng "việc hay làm". Kiểu dáng ở native.css, hình vẽ ở launch.js (AppScene). */
(() => {
  if (!document.documentElement.classList.contains("is-app")) return;
  const app = document.querySelector(".app"), hero = app.querySelector(".hero"), root = document.documentElement;
  const L = (vi, en) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? en : vi;
  const scene = Object.assign(document.createElement("div"), { id: "appScene" }); scene.setAttribute("aria-hidden", "true"); app.prepend(scene);
  const quick = Object.assign(document.createElement("nav"), { id: "appQuick" }); quick.setAttribute("data-no-i18n", ""); quick.setAttribute("data-keep", ""); hero.after(quick);

  let land = "";
  const draw = () => { const g = app.dataset.trip === "none" ? "all" : app.dataset.g || "song"; if (g === land) return; land = g; scene.innerHTML = `<div class="sc">${AppScene.html(g)}</div>`; };
  const ACTS = { pay: ["💰", "Góp tiền", "Add money"], plan: ["🗓️", "Lịch trình", "Itinerary"], price: ["🔎", "Hỏi giá", "Ask prices"], trip: ["🧭", "Đổi chuyến", "Switch trip"] };
  const label = () => { quick.setAttribute("aria-label", L("Việc hay làm", "Quick actions")); quick.innerHTML = Object.entries(ACTS).map(([k, [icon, vi, en]]) => `<button type="button" data-quick="${k}"><i aria-hidden="true">${icon}</i>${L(vi, en)}</button>`).join(""); };
  quick.addEventListener("click", (e) => {
    const k = e.target.closest("[data-quick]")?.dataset.quick; if (!k) return;
    if (k === "pay") { const b = document.querySelector("#overview .fund-sea-pay"); if (b) b.click(); else switchTab("chat"); }
    else if (k === "plan") switchTab("explore");
    else if (k === "trip") document.getElementById("goAnywhere").click();
    else { switchTab("chat"); const i = document.getElementById("input"); i.value = L("Giá các món ăn và điểm chơi ở đây bao nhiêu?", "How much do the food and sights here cost?"); i.focus(); }
  });
  // Lối tắt khi giữ biểu tượng app: mở đúng mục ngay sau khi vào tài khoản
  let goal = new URLSearchParams(location.search).get("tab"); if (!["chat", "menu", "explore"].includes(goal)) goal = "";
  const follow = () => { if (!goal || app.inert) return; const t = goal; goal = ""; history.replaceState(null, "", location.pathname + location.hash); setTimeout(() => { if (typeof U === "function" && U()) switchTab(t); }, 700); };
  const rest = () => root.toggleAttribute("data-rest", document.hidden || app.inert || matchMedia("(min-width:1000px)").matches);
  new MutationObserver(() => { draw(); rest(); follow(); }).observe(app, { attributes: true, attributeFilter: ["data-g", "data-trip", "inert"] });
  document.addEventListener("visibilitychange", rest); document.addEventListener("song-lang", label); addEventListener("resize", rest);
  draw(); label(); rest();
})();
