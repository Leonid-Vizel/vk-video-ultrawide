const playerStyles = new CSSStyleSheet();
playerStyles.replaceSync(`
video[data-vk-ultrawide-mode] {
  object-position: center !important;
  overflow: clip !important;
  object-fit: cover !important;
  object-view-box: none !important;
}

@supports (object-view-box: inset(1%)) {
  video[data-vk-ultrawide-mode="cinema"] {
    object-fit: contain !important;
    object-view-box: inset(var(--vk-ultrawide-inset, 0%) 0) !important;
  }
}

video[data-vk-ultrawide-expanded] {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  min-width: 0 !important;
  min-height: 0 !important;
  max-width: none !important;
  max-height: none !important;
  box-sizing: border-box !important;
  margin: 0 !important;
  transform: none !important;
  translate: none !important;
  scale: none !important;
}

[data-vk-ultrawide-notice] {
  position: fixed !important;
  top: 56px !important;
  right: 24px !important;
  z-index: 2147483647 !important;
  padding: 8px 14px !important;
  border-radius: 8px !important;
  background: #17191e !important;
  color: #fff !important;
  font: 500 14px/1.4 system-ui, sans-serif !important;
  pointer-events: none !important;
}
`);
