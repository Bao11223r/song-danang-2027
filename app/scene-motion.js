(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const auth = document.getElementById("auth");
  const overview = document.getElementById("overview");
  const canAutoPlay = () => !reduced.matches && !navigator.connection?.saveData && !document.hidden;

  function autoPlay(button) {
    if (canAutoPlay() && !button.disabled && button.getAttribute("aria-pressed") !== "true") button.click();
  }

  const loginVideo = auth.querySelector(".beach-video");
  const loginVideoButton = auth.querySelector(".beach-toggle");
  let loginVideoChosen = false;
  loginVideoButton.addEventListener("click", () => { loginVideoChosen = true; });
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || document.hidden || !canAutoPlay()) return;
      observer.disconnect();
      setTimeout(() => {
        if (!loginVideoChosen && !auth.hidden && loginVideo.getBoundingClientRect().bottom > 0) autoPlay(loginVideoButton);
      }, 650);
    }, { threshold:.35 });
    observer.observe(loginVideo);
  }

  // Gắn hiệu ứng nghiêng lên thẻ đang tương tác trên thiết bị dùng chuột.
  function enableTilt(root, selector) {
    let active, frame = 0;
    function reset() {
      cancelAnimationFrame(frame);
      active?.classList.remove("scene-tilted");
      active = null;
    }
    root.addEventListener("pointermove", event => {
      if (!finePointer.matches || reduced.matches) return;
      const target = event.target.closest(selector);
      if (!target || event.target.closest("button, input, select, textarea, a")) {
        reset();
        return;
      }
      if (target !== active) reset();
      active = target;
      const {clientX,clientY} = event;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = target.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = Math.max(-.5,Math.min(.5,(clientX-rect.left)/rect.width-.5));
        const y = Math.max(-.5,Math.min(.5,(clientY-rect.top)/rect.height-.5));
        target.style.setProperty("--scene-rx", -y*5 + "deg");
        target.style.setProperty("--scene-ry", x*6 + "deg");
        target.classList.add("scene-tilted");
      });
    }, {passive:true});
    root.addEventListener("pointerleave", reset);
    reduced.addEventListener?.("change", reset);
  }
  enableTilt(auth, ".postcard");
  enableTilt(overview, ".board article");

  const scenes = [
    {label:"Video biển Đà Nẵng"},
    {label:"Sơn Trà về đêm", key:"sontranight"},
    {label:"Đỉnh Bàn Cờ", key:"banco"},
    {label:"Rạn Nam Ô", key:"namo"},
    {label:"Du thuyền sông Hàn", key:"cruise"}
  ];
  let observedHero;
  let disconnectScene;
  function setupGallery() {
    const hero = overview.querySelector(".beach-hero");
    if (hero === observedHero) return;
    disconnectScene?.();
    observedHero = hero;
    if (!hero) return;
    const caption = hero.querySelector(".hero-copy span");
    const play = hero.querySelector(".beach-toggle");
    const video = hero.querySelector("video");
    const photo = document.createElement("img");
    photo.alt = "";
    photo.className = "beach-gallery-photo";
    photo.hidden = true;
    photo.decoding = "async";
    hero.append(photo);
    const nav = document.createElement("div");
    nav.className = "beach-gallery-nav";
    nav.setAttribute("aria-label","Ảnh Tổng quan");
    function button(text,label) {
      const item = document.createElement("button");
      item.type = "button";
      item.textContent = text;
      item.setAttribute("aria-label",label);
      nav.append(item);
      return item;
    }
    const prev = button("‹","Ảnh trước"), next = button("›","Ảnh sau");
    hero.append(nav);
    let current = 0, selected = 0, request = 0, timer = 0, visible = false;
    let autoTurns = 2, playedOnce = false;
    function cancelTimer() { clearTimeout(timer); timer = 0; }
    function queue() {
      cancelTimer();
      if (autoTurns && visible && canAutoPlay() && overview.classList.contains("active")) {
        timer = setTimeout(() => {
          timer = 0;
          if (!visible || !canAutoPlay()) return;
          autoTurns--;
          show(selected+1);
        }, 5100);
      }
    }
    function show(index) {
      selected = (index+scenes.length)%scenes.length;
      const id = ++request, scene = scenes[selected];
      if (!scene.key) {
        current = 0;
        photo.hidden = true;
        play.hidden = false;
        caption.textContent = scene.label;
        queue();
        return;
      }
      const file = MEDIA[scene.key]?.[0];
      if (!file) { queue(); return; }
      const image = new Image();
      image.onload = () => {
        if (id !== request || !hero.isConnected) return;
        current = selected;
        video.pause();
        play.hidden = true;
        photo.src = image.src;
        photo.hidden = false;
        caption.textContent = scene.label;
        queue();
      };
      image.onerror = () => {
        if (id !== request || !hero.isConnected) return;
        caption.textContent = scenes[current].label + " · Không tải được ảnh";
        queue();
      };
      image.src = fileUrl(file, 640);
    }
    function browse(direction) {
      autoTurns = 0;
      cancelTimer();
      show(selected+direction);
    }
    prev.addEventListener("click", () => browse(-1));
    next.addEventListener("click", () => browse(1));
    play.addEventListener("click", event => {
      if (!event.isTrusted) return;
      autoTurns = 0;
      cancelTimer();
    });
    const intersection = "IntersectionObserver" in window ? new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !playedOnce && !selected && canAutoPlay()) {
        playedOnce = true;
        autoPlay(play);
      }
      queue();
    },{threshold:.45}) : null;
    intersection?.observe(hero);
    document.addEventListener("visibilitychange", queue);
    reduced.addEventListener?.("change", queue);
    disconnectScene = () => {
      cancelTimer();
      intersection?.disconnect();
      document.removeEventListener("visibilitychange", queue);
      reduced.removeEventListener?.("change", queue);
    };
  }
  new MutationObserver(setupGallery).observe(overview,{childList:true});
  setupGallery();

  // Tin nhắn đã có sẵn. Dấu ba chấm chỉ là chuyển động ngắn lúc hiện bong bóng.
  const messages = document.getElementById("messages");
  new MutationObserver(records => {
    if (reduced.matches || !document.getElementById("chat").classList.contains("active")) return;
    for (const record of records) for (const item of record.addedNodes) {
      if (item.nodeType === Node.ELEMENT_NODE && item.matches(".msg.bot")) item.classList.add("chat-response-in");
    }
  }).observe(messages,{childList:true});
})();
