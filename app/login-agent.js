(() => {
  const auth = document.getElementById("auth");
  const agent = document.getElementById("authMascot");
  const speech = document.getElementById("loginAgentSpeech");
  const wink = agent.querySelector(".login-agent-wink");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const hello = "nhớ biển và tôi rồi đúng không";
  const answer = "tôi đang bận tận hưởng, bạn đừng làm phiền tôi";
  let greeted = false, touched = false, poseTimer, speechTimer;
  let utterance = null;

  function speakOnTap() {
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance !== "function" || utterance) return;
    const voice = synth.getVoices().find(item => /^vi(?:[-_]|$)/i.test(item.lang));
    // Use a Vietnamese voice when one is installed. The speech bubble always works.
    if (!voice) return;
    const line = new SpeechSynthesisUtterance(answer);
    line.lang = "vi-VN";
    line.voice = voice;
    line.rate = .95;
    line.onend = line.onerror = () => { utterance = null; };
    utterance = line;
    synth.speak(line);
  }

  function showLine(line, duration) {
    clearTimeout(speechTimer);
    speech.textContent = line;
    speechTimer = setTimeout(() => { speech.textContent = ""; }, duration);
  }

  function pose(name, duration) {
    clearTimeout(poseTimer);
    agent.dataset.agentPose = name;
    poseTimer = setTimeout(() => { delete agent.dataset.agentPose; }, duration);
  }

  function greet() {
    if (greeted || touched || auth.hidden || document.hidden) return;
    greeted = true;
    showLine(hello, 5200);
    if (!reduced.matches) pose("greet", 3600);
  }

  // Prepare the face layer before the glasses move. A slow image cannot delay the greeting.
  wink.addEventListener("load", () => { agent.dataset.winkReady = ""; }, {once:true});
  if (wink.complete && wink.naturalWidth) agent.dataset.winkReady = "";
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || document.hidden) return;
      observer.disconnect();
      setTimeout(greet, 450);
    },{threshold:.45});
    observer.observe(agent);
  } else setTimeout(greet, 450);
  document.addEventListener("visibilitychange", greet);

  let pointerOrigin, dragged = false;
  agent.addEventListener("pointerdown", event => {
    pointerOrigin = {x:event.clientX, y:event.clientY};
    dragged = false;
  });
  agent.addEventListener("pointermove", event => {
    if (pointerOrigin && Math.hypot(event.clientX-pointerOrigin.x,event.clientY-pointerOrigin.y)>8) dragged = true;
  }, {passive:true});
  agent.addEventListener("pointerup", () => { pointerOrigin = null; });
  agent.addEventListener("pointercancel", () => { pointerOrigin = null; dragged = true; });
  agent.addEventListener("click", event => {
    if (event.detail && dragged) return;
    touched = true;
    showLine(answer, 5200);
    if (!reduced.matches) pose("sip", 1900);
    speakOnTap();
  });

  new MutationObserver(() => {
    if (!auth.hidden) return;
    clearTimeout(speechTimer);
    clearTimeout(poseTimer);
    speech.textContent = "";
    delete agent.dataset.agentPose;
  }).observe(auth, {attributes:true,attributeFilter:["hidden"]});
})();
