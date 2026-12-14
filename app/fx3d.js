// Preview media loads on request and pauses outside the active panel.
(() => {
  const playing = new Set();
  const videoObserver = "IntersectionObserver" in window
    ? new IntersectionObserver(entries => {
        for (const {target, isIntersecting} of entries) {
          if (!isIntersecting && playing.has(target)) target.pause();
        }
      })
    : null;

  document.addEventListener("click", async event => {
    const button = event.target.closest(".beach-toggle");
    if (!button) return;
    const video = button.parentElement.querySelector("video");
    if (!video) return;
    if (playing.has(video)) {
      video.pause();
      return;
    }
    const reset = () => {
      playing.delete(video);
      videoObserver?.unobserve(video);
      button.setAttribute("aria-pressed", "false");
      button.textContent = "Phát video biển";
    };
    if (!video.dataset.loaded) {
      for (const source of video.querySelectorAll("[data-src]")) source.src = source.dataset.src;
      video.dataset.loaded = "1";
      video.load();
    }
    playing.add(video);
    button.setAttribute("aria-pressed", "true");
    button.textContent = "Dừng video biển";
    videoObserver?.observe(video);
    video.addEventListener("pause", reset, {once:true});
    try {
      await video.play();
    } catch {
      video.removeEventListener("pause", reset);
      reset();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) for (const video of playing) video.pause();
  });
  const syncPlayback = () => {
    for (const video of playing) {
      if (video.closest("[hidden]") || video.closest(".panel:not(.active)")) video.pause();
    }
  };
  const visibilityObserver = new MutationObserver(syncPlayback);
  visibilityObserver.observe(document.getElementById("auth"), { attributes:true, attributeFilter:["hidden"] });
  visibilityObserver.observe(document.getElementById("overview"), { attributes:true, attributeFilter:["class"] });
})();
