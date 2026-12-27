(() => {
  const cinemaAspectRatio = 2.4;
  const minimumScreenAspectRatio = 2;
  const modeAttribute = "data-vk-ultrawide-mode";
  const expandedAttribute = "data-vk-ultrawide-expanded";
  const insetProperty = "--vk-ultrawide-inset";
  const mediaEvents = ["loadedmetadata", "emptied", "play", "pause", "resize"];

  let fullscreenRoot = null;
  let styledVideo = null;
  let observedScopes = [];
  let selectedMode = null;
  let frameRequest = 0;
  let notice = null;
  let noticeTimeout = 0;

  const observer = new MutationObserver((changes) => {
    if (changes.some(({ addedNodes, removedNodes }) =>
      [...addedNodes, ...removedNodes].some((node) => node instanceof Element))) {
      scheduleUpdate();
    }
  });

  function isWideFullscreen() {
    return fullscreenRoot && window.innerHeight > 0 &&
      window.innerWidth / window.innerHeight >= minimumScreenAspectRatio;
  }

  function findVideo() {
    if (fullscreenRoot instanceof HTMLVideoElement) {
      observeScopes([fullscreenRoot]);
      return fullscreenRoot;
    }

    const scopes = [fullscreenRoot];
    if (fullscreenRoot.shadowRoot) scopes.push(fullscreenRoot.shadowRoot);

    let largestVideo = null;
    let highestScore = 0;

    // Shadow roots discovered during the scan are visited by the same loop.
    for (const scope of scopes) {
      for (const element of scope.querySelectorAll("*")) {
        if (element.shadowRoot) scopes.push(element.shadowRoot);
        if (!(element instanceof HTMLVideoElement) || !element.videoWidth || !element.videoHeight) continue;

        const score = videoScore(element);
        if (score > highestScore) {
          largestVideo = element;
          highestScore = score;
        }
      }
    }

    observeScopes(scopes);
    return largestVideo;
  }

  function videoScore(video) {
    const bounds = video.getBoundingClientRect();
    const visibleWidth = Math.min(bounds.right, window.innerWidth) - Math.max(bounds.left, 0);
    const visibleHeight = Math.min(bounds.bottom, window.innerHeight) - Math.max(bounds.top, 0);
    if (visibleWidth <= 0 || visibleHeight <= 0) return 0;

    const style = getComputedStyle(video);
    if (style.visibility !== "visible" || style.opacity === "0") return 0;
    return visibleWidth * visibleHeight * (video.paused ? 1 : 1.5);
  }

  function onMediaChange(event) {
    if (event.target instanceof HTMLVideoElement) scheduleUpdate();
  }

  function observeScopes(scopes) {
    if (scopes.length === observedScopes.length && scopes.every((scope, index) => scope === observedScopes[index])) {
      return;
    }

    observer.disconnect();
    for (const scope of observedScopes) {
      for (const name of mediaEvents) scope.removeEventListener(name, onMediaChange, true);
    }
    for (const scope of scopes) {
      observer.observe(scope, { childList: true, subtree: true });
      for (const name of mediaEvents) scope.addEventListener(name, onMediaChange, true);
    }
    observedScopes = scopes;
  }

  function installStyles(scope) {
    if (!scope.adoptedStyleSheets.includes(playerStyles)) {
      scope.adoptedStyleSheets = [...scope.adoptedStyleSheets, playerStyles];
    }
  }

  function resetVideo() {
    if (!styledVideo) return;
    styledVideo.removeAttribute(modeAttribute);
    styledVideo.removeAttribute(expandedAttribute);
    styledVideo.style.removeProperty(insetProperty);
    styledVideo = null;
  }

  function update() {
    frameRequest = 0;
    if (!isWideFullscreen() || !selectedMode || selectedMode === "original") {
      resetVideo();
      return;
    }

    const video = findVideo();
    if (video !== styledVideo) resetVideo();
    if (!video?.videoWidth || !video.videoHeight) {
      resetVideo();
      return;
    }

    installStyles(video.getRootNode());
    if (video !== fullscreenRoot && !video.hasAttribute(expandedAttribute)) {
      const bounds = video.getBoundingClientRect();
      const coversViewport = bounds.left <= 2 && bounds.top <= 2 &&
        bounds.right >= window.innerWidth - 2 && bounds.bottom >= window.innerHeight - 2;
      if (!coversViewport) video.setAttribute(expandedAttribute, "");
    }

    if (selectedMode === "cinema") {
      // The preset assumes a centered 2.40:1 image inside the encoded frame.
      const sourceAspectRatio = video.videoWidth / video.videoHeight;
      const inset = Math.max(0, (1 - sourceAspectRatio / cinemaAspectRatio) * 50);
      video.style.setProperty(insetProperty, `${inset}%`);
    } else {
      video.style.removeProperty(insetProperty);
    }

    video.setAttribute(modeAttribute, selectedMode);
    styledVideo = video;
  }

  function scheduleUpdate() {
    if (fullscreenRoot && !frameRequest) frameRequest = requestAnimationFrame(update);
  }

  function removeNotice() {
    clearTimeout(noticeTimeout);
    notice?.remove();
    notice = null;
  }

  function showNotice(label) {
    if (fullscreenRoot instanceof HTMLVideoElement) return;

    if (!notice?.isConnected) {
      const container = fullscreenRoot === document.documentElement
        ? document.body
        : fullscreenRoot.shadowRoot ?? fullscreenRoot;
      installStyles(container.getRootNode());
      notice = document.createElement("div");
      notice.setAttribute("data-vk-ultrawide-notice", "");
      notice.setAttribute("role", "status");
      container.append(notice);
    }
    notice.textContent = label;
    clearTimeout(noticeTimeout);
    noticeTimeout = setTimeout(removeNotice, 1400);
  }

  function updateFullscreenRoot() {
    let nextRoot = document.fullscreenElement;
    while (nextRoot?.shadowRoot?.fullscreenElement) nextRoot = nextRoot.shadowRoot.fullscreenElement;

    if (fullscreenRoot !== nextRoot) {
      observeScopes([]);
      resetVideo();
      removeNotice();
      fullscreenRoot = nextRoot;
    }
    scheduleUpdate();
  }

  window.addEventListener("keydown", (event) => {
    if (!event.isTrusted || event.code !== "KeyU" || !event.shiftKey || event.altKey || event.ctrlKey || event.metaKey ||
        event.isComposing || !selectedMode || !isWideFullscreen() ||
        event.composedPath().some((element) => element instanceof HTMLElement &&
          (element.isContentEditable || element.matches("input, textarea, select, [role='textbox']"))) ||
        !findVideo()) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    if (event.repeat) return;

    const index = viewingModes.findIndex((mode) => mode.id === selectedMode);
    const nextMode = viewingModes[(index + 1) % viewingModes.length];
    selectedMode = nextMode.id;
    scheduleUpdate();
    showNotice(nextMode.label);
    chrome.storage.local.set({ mode: nextMode.id }).catch(() => {});
  }, true);

  window.addEventListener("fullscreenchange", updateFullscreenRoot, true);
  window.addEventListener("resize", scheduleUpdate);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.mode) {
      selectedMode = normalizeMode(changes.mode.newValue);
      scheduleUpdate();
    }
  });

  chrome.storage.local.get("mode").then(({ mode }) => {
    selectedMode ??= normalizeMode(mode);
  }).catch(() => {
    selectedMode ??= defaultMode;
  }).finally(scheduleUpdate);

  updateFullscreenRoot();
})();
