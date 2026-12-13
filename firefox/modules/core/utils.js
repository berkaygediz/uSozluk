export function isMobilePlatform() {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
}

export function showToast(message, options = {}) {
  const toast = document.createElement("div");
  toast.setAttribute("role", "status");
  const mobile = isMobilePlatform();
  const text = document.createElement("span");
  text.textContent = message;
  toast.appendChild(text);

  let removeToast = null;
  if (options.actionText) {
    const action = document.createElement("button");
    action.type = "button";
    action.textContent = options.actionText;
    action.style.cssText =
      "border:0;background:#ffc503;color:#000;font-weight:700;border-radius:4px;padding:6px 10px;cursor:pointer;flex-shrink:0;";
    action.addEventListener("click", () => {
      removeToast?.();
      options.onAction?.();
    });
    toast.appendChild(action);
  }

  toast.style.cssText = `
    position: fixed; ${mobile ? "left: 12px; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom));" : "bottom: 20px; right: 20px;"}
    background-color: #333; color: #fff;
    padding: 12px 16px; border-radius: 6px; z-index: 2147483647; font-size: 14px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3); opacity: 0; transition: opacity 0.3s ease;
    display: flex; align-items: center; gap: 10px; max-width: calc(100vw - 24px);
  `;
  document.body.appendChild(toast);

  let removed = false;
  removeToast = () => {
    if (removed) return;
    removed = true;
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  };

  requestAnimationFrame(() => (toast.style.opacity = "1"));
  setTimeout(
    removeToast,
    options.duration ?? (options.actionText ? 4500 : 2000),
  );
  return removeToast;
}

export function showCenterToast(message, options = {}) {
  const mobile = isMobilePlatform();
  const btnHeight = mobile ? "38px" : "28px";
  const box = document.createElement("div");
  box.style.cssText = `
    position: fixed; ${mobile ? "left: 12px; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom)); top: auto;" : "top: 50%; left: 50%; transform: translate(-50%, -50%);"}
    max-width: calc(100vw - 24px); ${mobile ? "width: auto;" : "width: 340px;"}
    background-color: #242424; color: #fff;
    border: 1px solid rgba(255,255,255,.12); border-radius: 8px;
    box-shadow: 0 12px 44px rgba(0,0,0,.6);
    z-index: 2147483646; font-size: 14px; line-height: 1.5;
    opacity: 0; transition: opacity 0.2s ease; overflow: hidden;
    font-family: Arial, Helvetica, sans-serif;
  `;

  const header = document.createElement("div");
  header.style.cssText = `
    padding: 10px 16px; font-size: 14px; font-weight: bold; color: #ffc503;
    border-bottom: 1px solid rgba(255,255,255,.08);
  `;
  header.textContent = options.title || "uSozluk";
  box.appendChild(header);

  const body = document.createElement("div");
  body.style.cssText = "padding: 14px 16px;";
  const text = document.createElement("div");
  text.textContent = message;
  body.appendChild(text);
  box.appendChild(body);

  let removed = false;
  function remove() {
    if (removed) return;
    removed = true;
    box.style.opacity = "0";
    setTimeout(() => box.remove(), 200);
  }

  if (options.confirmText) {
    const actions = document.createElement("div");
    actions.style.cssText =
      "display: flex; gap: 8px; justify-content: flex-end; margin-top: 14px;";

    const cancel = document.createElement("button");
    cancel.textContent = options.cancelText;
    cancel.style.cssText = `
      height: ${btnHeight}; padding: 0 14px; border-radius: 4px; border: none;
      background: #333; color: #fff; font-size: 12px; font-weight: 600; cursor: pointer;
    `;
    cancel.addEventListener("click", () => {
      remove();
      options.onCancel?.();
    });

    const confirm = document.createElement("button");
    confirm.textContent = options.confirmText;
    confirm.style.cssText = `
      height: ${btnHeight}; padding: 0 14px; border-radius: 4px; border: none;
      background: #ffc503; color: #000; font-size: 12px; font-weight: bold; cursor: pointer;
      transition: background 0.3s ease;
    `;
    confirm.addEventListener("click", () => {
      remove();
      options.onConfirm?.();
    });

    actions.appendChild(cancel);
    actions.appendChild(confirm);
    body.appendChild(actions);
  }

  document.body.appendChild(box);
  requestAnimationFrame(() => {
    box.style.opacity = "1";
  });
  if (!options.confirmText) setTimeout(remove, 3000);
  return remove;
}

export function sendMessage(message) {
  return new Promise((resolve) => {
    browser.runtime.sendMessage(message, (response) => {
      const lastError = browser.runtime.lastError;
      if (lastError) {
        console.error("uSozluk:", lastError.message);
        resolve(null);
        return;
      }
      resolve(response);
    });
  });
}

export function getCloseIconSVG() {
  return `<svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"></path></svg>`;
}

export function getUnblockIconSVG() {
  return `<svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"></path></svg>`;
}

export function getShareIconSVG() {
  return `<svg viewBox="0 0 24 24"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z"></path></svg>`;
}
