/* Nút chọn phiên bản "Bảo" và mức nỗ lực trên thanh chat (giống thanh chọn mô hình của Claude).
   Lựa chọn lưu trên máy này và gửi kèm mỗi câu hỏi AI (xem SongAI.pref trong ai.js). */
(() => {
  if (typeof SongAI === "undefined") return;
  const form = document.getElementById("composer");
  if (!form) return;

  const pill = document.createElement("button");
  pill.type = "button";
  pill.className = "model-pick";
  pill.id = "modelPick";
  pill.setAttribute("aria-haspopup", "dialog");
  form.appendChild(pill);

  const sheet = document.createElement("div");
  sheet.className = "model-sheet";
  sheet.id = "modelSheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-label", "Chọn phiên bản Sóng");
  sheet.hidden = true;
  document.body.appendChild(sheet);

  const paintPill = () => {
    pill.innerHTML = `<span class="mp-spark">✦</span>${esc(SongAI.labelOf())}<span class="mp-caret" aria-hidden="true">⌄</span>`;
    pill.setAttribute("aria-label", "Phiên bản AI: " + SongAI.labelOf() + ". Bấm để đổi");
  };

  function paintSheet() {
    const v = SongAI.pref();
    sheet.innerHTML = `
      <div class="ms-head"><b>Phiên bản Sóng</b><button type="button" class="ms-close" aria-label="Đóng">✕</button></div>
      <div class="ms-list" role="radiogroup" aria-label="Phiên bản">
        ${SongAI.MODELS.map((m) => `<button type="button" role="radio" class="ms-model${m.id === v.model ? " on" : ""}" aria-checked="${m.id === v.model}" data-model="${m.id}">
          <span class="ms-name">${esc(m.label)}</span><span class="ms-desc">${esc(m.desc)}</span><span class="ms-check" aria-hidden="true">✓</span></button>`).join("")}
      </div>
      <div class="ms-sub">Mức nỗ lực</div>
      <div class="ms-effort" role="radiogroup" aria-label="Mức nỗ lực">
        ${SongAI.EFFORTS.map((e) => `<button type="button" role="radio" class="${e.id === v.effort ? "on" : ""}" aria-checked="${e.id === v.effort}" data-effort="${e.id}">${esc(e.label)}</button>`).join("")}
      </div>
      <p class="ms-note">${esc(SongAI.EFFORTS.find((e) => e.id === v.effort).desc)}</p>
      <p class="ms-foot">Chỉ dùng khi Sóng cần AI để trả lời. Góp tiền, lịch, giá… vẫn do Sóng tính, không tốn lượt.</p>`;
  }

  const open = () => {
    paintSheet();
    sheet.hidden = false;
    const r = form.getBoundingClientRect();
    sheet.style.bottom = Math.max(8, window.innerHeight - r.top + 8) + "px";
    pill.setAttribute("aria-expanded", "true");
    sheet.querySelector(".ms-model.on")?.focus();
  };
  const close = () => { sheet.hidden = true; pill.setAttribute("aria-expanded", "false"); };

  pill.addEventListener("click", (e) => { e.preventDefault(); sheet.hidden ? open() : close(); });
  sheet.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.classList.contains("ms-close")) return close(), pill.focus();
    if (b.dataset.model) { SongAI.setPref({ model: b.dataset.model }); paintSheet(); }
    if (b.dataset.effort) { SongAI.setPref({ effort: b.dataset.effort }); paintSheet(); }
  });
  document.addEventListener("pointerdown", (e) => { if (!sheet.hidden && !sheet.contains(e.target) && !pill.contains(e.target)) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !sheet.hidden) { close(); pill.focus(); } });
  document.addEventListener("song-ai-pref", paintPill);
  paintPill();
})();
