// Khi bàn phím thu nhỏ vùng đang thấy, giữ ô gửi tin nhắn trong vùng đó.
(() => {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const app = document.querySelector(".app");
  const chat = document.getElementById("chat");
  const compact = matchMedia("(max-width: 999px) and (pointer: coarse)");
  let frame = 0;
  function sync() {
    frame = 0;
    const field = document.activeElement;
    const typing = compact.matches && field?.matches("#composer input") && chat.classList.contains("active")
      && viewport.scale === 1 && document.documentElement.clientHeight - viewport.height > 100;
    app.toggleAttribute("data-chat-keyboard", typing);
    if (typing) {
      app.style.setProperty("--chat-height", Math.floor(viewport.height) + "px");
    } else {
      app.style.removeProperty("--chat-height");
    }
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(sync);
  }
  viewport.addEventListener("resize", queue);
  document.addEventListener("focusin", queue);
  document.addEventListener("focusout", queue);
  compact.addEventListener?.("change", queue);
})();
