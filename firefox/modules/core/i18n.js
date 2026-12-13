export function i18n(key, substitutions) {
  return browser.i18n.getMessage(key, substitutions) || key;
}

export function applyI18n(translations) {
  for (const [id, text] of Object.entries(translations)) {
    if (!text) continue;
    const el = document.getElementById(id);
    if (!el) continue;

    if (el.tagName === "INPUT") {
      el.placeholder = text;
    } else if (el.tagName === "SELECT") {
      Array.from(el.options).forEach((opt) => {
        const optId = opt.id || opt.getAttribute("data-i18n-key");
        if (optId && translations[optId]) opt.textContent = translations[optId];
      });
    } else {
      const bold = el.querySelector("b");
      if (bold) bold.textContent = text;
      else el.textContent = text;
    }
  }
}

export function applyDataI18n() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    const text = i18n(key);
    if (text !== key) el.textContent = text;
  });
}
