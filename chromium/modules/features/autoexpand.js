let autoExpandStyleElement = null;

export function applyAutoExpandCSS(isEnabled) {
  if (isEnabled) {
    if (!autoExpandStyleElement) {
      autoExpandStyleElement = document.createElement("style");
      autoExpandStyleElement.id = "eksi-auto-expand-style";
      document.head.appendChild(autoExpandStyleElement);
    }
    autoExpandStyleElement.textContent = `
      #entry-item-list .content,
      #pinned-entry .content {
        max-height: none !important;
        overflow: visible !important;
      }
      .read-more-link-wrapper {
        display: none !important;
      }
    `;
  } else {
    if (autoExpandStyleElement) {
      autoExpandStyleElement.remove();
      autoExpandStyleElement = null;
    }
  }
}

export function clickReadMoreButtonsInScope(node) {
  node
    .querySelectorAll(".read-more-link-wrapper a")
    .forEach((link) => link.click());
}
