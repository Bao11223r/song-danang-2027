/* Mở thẳng app ngân hàng của người chuyển, điền sẵn tài khoản nhận, số tiền và nội dung (iOS và Android).
   Dùng liên kết mở app của VietQR (dl.vietqr.io/pay): app=<mã app>, ba=<số TK>@<mã ngân hàng>, am=<số tiền>, tn=<nội dung>.
   Danh sách app lấy từ api.vietqr.io/v2/ios-app-deeplinks. Một số app chỉ mở được app, người dùng vẫn phải kiểm tra lại số tiền. */
const BankLink = (() => {
  const APPS = [
    ["vcb", "Vietcombank"], ["tcb", "Techcombank"], ["mb", "MB Bank"], ["bidv", "BIDV"], ["icb", "VietinBank"],
    ["vba", "Agribank"], ["acb", "ACB"], ["vpb", "VPBank"], ["tpb", "TPBank"], ["vib-2", "VIB"], ["shb", "SHB"],
    ["hdb", "HDBank"], ["ocb", "OCB"], ["lpb", "LPBank"], ["seab", "SeABank"], ["eib", "Eximbank"], ["scb", "SCB"],
    ["cake", "Cake"], ["timo", "Timo"], ["ncb", "NCB"], ["abb", "ABBank"], ["shbvn", "Shinhan"], ["wvn", "Woori"],
    ["cimb", "CIMB"], ["pvcb", "PVcomBank"], ["mbv", "MBV"], ["klb", "KienlongBank"], ["bvb", "BaoViet Bank"],
    ["sgicb", "Saigonbank"], ["vab", "VietABank"], ["coopbank", "Co-opBank"], ["pbvn", "Public Bank"],
  ];
  // Mã ngân hàng nhận (theo BIN) dùng trong tham số ba=
  const CODE = { "970436": "vcb", "970415": "icb", "970418": "bidv", "970405": "vba", "970407": "tcb", "970422": "mb",
    "970416": "acb", "970432": "vpb", "970423": "tpb", "970403": "stb", "970437": "hdb", "970441": "vib", "970443": "shb",
    "970426": "msb", "970448": "ocb", "970440": "seab", "970449": "lpb", "970431": "eib", "970419": "ncb" };
  const KEY = "song.bankApp";
  const mine = () => { try { return localStorage.getItem(KEY) || ""; } catch { return ""; } };
  const mobile = () => /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  function url(app, bank, amount, note) {
    const q = new URLSearchParams({ app, ba: bank.account + "@" + (CODE[bank.bin] || bank.bin), am: String(Math.round(amount)),
      tn: VietQR.plain(note).slice(0, 50), url: location.origin + location.pathname });
    if (bank.holder) q.set("bn", bank.holder);
    return "https://dl.vietqr.io/pay?" + q.toString();
  }
  function html(bank, amount, note) {
    if (!bank || !VietQR.valid(bank) || !(amount > 0)) return "";
    const app = mine();
    const data = esc(JSON.stringify({ b: bank, a: amount, n: note }));
    return `<div class="bank-open" data-pay="${data}">
      <label>App ngân hàng của bạn <select class="bank-app">
        <option value="">Chọn ngân hàng…</option>${APPS.map(([id, name]) => `<option value="${id}" ${id === app ? "selected" : ""}>${esc(name)}</option>`).join("")}
      </select></label>
      <a class="bank-go${app ? "" : " off"}" ${app ? `href="${esc(url(app, bank, amount, note))}"` : ""} target="_blank" rel="noopener noreferrer">📲 Mở app ngân hàng để chuyển</a>
      <small class="hint">${mobile() ? "App mở ra với số tài khoản, số tiền và nội dung đã điền sẵn. Kiểm tra lại rồi xác nhận trong app ngân hàng." : "Mở app Việt Nam trên điện thoại để chuyển thẳng sang app ngân hàng; trên máy tính hãy quét mã QR."}</small>
    </div>`;
  }
  document.addEventListener("change", (e) => {
    const sel = e.target.closest?.(".bank-open .bank-app");
    if (!sel) return;
    try { localStorage.setItem(KEY, sel.value); } catch {}
    document.querySelectorAll(".bank-open").forEach((box) => {
      const { b, a, n } = JSON.parse(box.dataset.pay), go = box.querySelector(".bank-go");
      box.querySelector(".bank-app").value = sel.value;
      if (sel.value) { go.href = url(sel.value, b, a, n); go.classList.remove("off"); }
      else { go.removeAttribute("href"); go.classList.add("off"); }
    });
  });
  document.addEventListener("click", (e) => {
    const go = e.target.closest?.(".bank-go.off");
    if (go) { e.preventDefault(); go.closest(".bank-open").querySelector(".bank-app").focus(); }
  });
  return { html, url, APPS, CODE };
})();
