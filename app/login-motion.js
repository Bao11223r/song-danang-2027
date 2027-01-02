(() => {
  const auth = document.getElementById("auth");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let modeAnimations = [];

  auth.addEventListener("click", event => {
    if (!event.target.closest(".auth-tab") || reducedMotion.matches || !Element.prototype.animate) return;
    modeAnimations.forEach(animation => animation.cancel());
    modeAnimations = ["authTitle", "authLead"].map(id => {
      const element = document.getElementById(id);
      return element.animate(
        [{ opacity:.62, transform:"translateY(4px)" }, { opacity:1, transform:"translateY(0)" }],
        { duration:200, easing:"ease-out" }
      );
    });
  });

  // Chỉ hiện lời chào sau khi hồ sơ cũ đã được mở.
  const loginObserver = new MutationObserver(() => {
    if (!auth.hidden) return;
    loginObserver.disconnect();
    const profile = U()?.profile;
    if (!profile?.onboarded || !profile.name) return;

    const greeting = document.createElement("div");
    greeting.className = "return-greeting";
    greeting.setAttribute("role", "status");
    document.body.appendChild(greeting);

    // Đúng nhân vật của chuyến đang mở; nằm dưới thẻ tên để không đè tiêu đề
    const guide = typeof SongTrip === "undefined" ? "song" : SongTrip.guide(), en = typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi";
    const { name, icon } = typeof VN_GUIDES === "undefined" ? { name:"Sóng", icon:"🌊" } : VN_GUIDES[guide];
    greeting.setAttribute("data-no-i18n", "");
    if (typeof vnGuideArt !== "undefined") greeting.innerHTML = vnGuideArt(guide, 46);
    const words = document.createElement("span");
    const title = document.createElement("b");
    title.textContent = `${en ? "Hi" : "Xin chào"} ${profile.name}! 👋`;
    words.append(title, `${en ? `Welcome back to ${name}` : `Chào mừng bạn quay lại với ${name}`} ${icon}`);
    greeting.append(words);
    const hero = document.querySelector(".app > .hero")?.getBoundingClientRect();
    if (hero?.height) greeting.style.top = `${Math.round(hero.bottom + 8)}px`;
    else greeting.classList.add("at-bottom");

    setTimeout(() => {
      greeting.classList.add("leaving");
      setTimeout(() => greeting.remove(), reducedMotion.matches ? 0 : 200);
    }, 2100);
  });
  loginObserver.observe(auth, { attributes:true, attributeFilter:["hidden"] });
})();
