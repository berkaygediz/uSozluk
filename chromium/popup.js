import { applyI18n } from "./modules/core/i18n.js";
import {
  computeCounts,
  ensureLoaded,
  getSettings,
} from "./modules/core/storage.js";

function setUiDirection() {
  if (/^(ar|he|fa|ur)/i.test(chrome.i18n.getUILanguage())) {
    document.documentElement.dir = "rtl";
  }
}

setUiDirection();

applyI18n({
  filteringLabel: chrome.i18n.getMessage("popup_filtering"),
  usersLabel: chrome.i18n.getMessage("popup_users"),
  topicsLabel: chrome.i18n.getMessage("popup_topics"),
  entriesLabel: chrome.i18n.getMessage("popup_entries"),
  openOptionsBtn: chrome.i18n.getMessage("popup_open_options"),
  customizationTitle: chrome.i18n.getMessage("options_customization"),
  autoExpandLabel: chrome.i18n.getMessage("tweak_auto_expand"),
  autoImagesLabel: chrome.i18n.getMessage("tweak_auto_images"),
  blockButtonModeLabel: chrome.i18n.getMessage("options_block_button_mode"),
  showBlockedLabel: chrome.i18n.getMessage("options_show_blocked"),
  blockModeAlways: chrome.i18n.getMessage("block_mode_always"),
  blockModeHover: chrome.i18n.getMessage("block_mode_hover"),
  blockModeHidden: chrome.i18n.getMessage("block_mode_hidden"),
});

document.getElementById("openOptionsBtn").addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});

async function renderCounts() {
  const counts = await computeCounts();
  document.getElementById("userCount").textContent = counts.users;
  document.getElementById("topicCount").textContent = counts.topics;
  document.getElementById("entryCount").textContent = counts.entries;
}

async function renderToggles() {
  await ensureLoaded();
  const settings = getSettings();
  document.getElementById("enableSwitch").checked = settings.enabled;
  document.getElementById("blockButtonModeSelect").value =
    settings.blockButtonMode;
  document.getElementById("showBlockedToggle").checked = settings.showBlocked;
  document.getElementById("autoExpandToggle").checked = settings.autoExpand;
  document.getElementById("autoImagesToggle").checked = settings.autoImages;
}

function bindToggle(toggleId, storageKey) {
  const toggle = document.getElementById(toggleId);
  toggle.addEventListener("change", async () => {
    await chrome.storage.local.set({ [storageKey]: toggle.checked });
  });
}

bindToggle("enableSwitch", "enabled");
bindToggle("showBlockedToggle", "showBlocked");
bindToggle("autoExpandToggle", "autoExpand");
bindToggle("autoImagesToggle", "autoImages");

const blockModeSelect = document.getElementById("blockButtonModeSelect");
blockModeSelect.addEventListener("change", async () => {
  await chrome.storage.local.set({
    blockButtonMode: blockModeSelect.value,
    hideBlockButtons: blockModeSelect.value === "hidden",
  });
});

renderCounts();
renderToggles();

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") return;
  if (
    "blockedUsers" in changes ||
    "blockedTopics" in changes ||
    "blockedEntries" in changes ||
    "remoteSubscriptions" in changes
  ) {
    renderCounts();
  }
  if (
    "enabled" in changes ||
    "blockButtonMode" in changes ||
    "showBlocked" in changes ||
    "autoExpand" in changes ||
    "autoImages" in changes
  ) {
    renderToggles();
  }
});

const promo = document.getElementById("bgEcosystemPromo");
const promoClose = document.getElementById("bgPromoClose");
chrome.storage.local.get("hideBgPromo").then(({ hideBgPromo }) => {
  if (hideBgPromo === true && promo) promo.style.display = "none";
});
promoClose.addEventListener("click", () => {
  promo.style.display = "none";
  chrome.storage.local.set({ hideBgPromo: true });
});
