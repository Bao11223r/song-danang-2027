// Theo cả kích thước lẫn độ lệch của vùng nhìn thấy khi bàn phím mở.
(() => {
  const viewport = window.visualViewport;
  if (!viewport) return;

  const root = document.documentElement;
  const app = document.querySelector(".app");
  const chat = document.getElementById("chat");
  const input = document.getElementById("input");
  const messages = document.getElementById("messages");
  const compact = matchMedia("(max-width: 999px) and (pointer: coarse)");
  let layoutWidth = root.clientWidth;
  let restingHeight = viewport.height;
  let frame = 0;
  let height = 0;
  let offset = 0;
  let closing = 0;
  let followEnd;

  const atEnd = () => messages.scrollHeight - messages.scrollTop - messages.clientHeight <= 24;

  function sync() {
    frame = 0;
    const focused = document.activeElement === input;
    const chatVisible = compact.matches && !app.inert && chat.classList.contains("active");
    const unzoomed = Math.abs(viewport.scale - 1) < 0.02;
    const visibleHeight = Math.floor(viewport.height);
    if (root.clientWidth !== layoutWidth) {
      layoutWidth = root.clientWidth;
      restingHeight = root.clientHeight;
    }
    if (!focused && !closing && unzoomed && visibleHeight > 0) restingHeight = visibleHeight;

    const keyboard = chatVisible && unzoomed && visibleHeight > 0 && (focused || Boolean(closing))
      && Math.max(root.clientHeight, restingHeight) - visibleHeight > 100;
    const nextHeight = keyboard ? visibleHeight : 0;
    const nextOffset = keyboard ? Math.max(0, Math.round(viewport.offsetTop)) : 0;
    if (height === nextHeight && offset === nextOffset) return;

    const heightChanged = height !== nextHeight;
    const keepEnd = heightChanged && chatVisible && (followEnd ?? atEnd());
    const wasOpen = height > 0;
    height = nextHeight;
    offset = nextOffset;
    app.toggleAttribute("data-chat-keyboard", keyboard);
    app.toggleAttribute("data-chat-short", keyboard && height < 245);

    if (keyboard) {
      app.style.setProperty("--chat-height", height + "px");
      app.style.setProperty("--chat-top", offset + "px");
    } else {
      app.style.removeProperty("--chat-height");
      app.style.removeProperty("--chat-top");
      // WebKit có thể đã cuộn cả trang để đưa ô nhập lên khi lấy tiêu điểm.
      if (wasOpen && unzoomed && compact.matches && window.scrollY) window.scrollTo(0, 0);
    }
    if (heightChanged) followEnd = undefined;
    if (keepEnd) messages.scrollTop = messages.scrollHeight;
  }

  function queue() {
    if (!frame) frame = requestAnimationFrame(sync);
  }

  input.addEventListener("focus", () => {
    clearTimeout(closing);
    closing = 0;
    followEnd = atEnd();
    queue();
  });
  input.addEventListener("blur", () => {
    // Chờ hết chuyển động bàn phím để nút Gửi không đổi chỗ giữa một lần chạm.
    if (height) closing = setTimeout(() => { closing = 0; queue(); }, 500);
    else followEnd = undefined;
    queue();
  });
  viewport.addEventListener("resize", queue);
  viewport.addEventListener("scroll", queue, {passive:true});
  window.addEventListener("resize", queue);
  window.addEventListener("pageshow", queue);
  compact.addEventListener?.("change", queue);
  const observer = new MutationObserver(queue);
  observer.observe(chat, {attributes:true, attributeFilter:["class"]});
  observer.observe(app, {attributes:true, attributeFilter:["inert"]});
  queue();
})();
