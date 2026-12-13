import { ensureLoaded, getSettings, reload } from "./core/storage.js";
import { injectContentStyles } from "./core/styles.js";
import {
  applyAutoExpandCSS,
  clickReadMoreButtonsInScope,
} from "./features/autoexpand.js";
import { initContextMenu } from "./features/contextmenu.js";
import { collectEntries, processEntry } from "./features/entries.js";
import { initLightbox } from "./features/lightbox.js";
import { processProfilePage } from "./features/profile.js";
import { processTopic } from "./features/topics.js";

const DEBUG_PERF = false;

function extensionContextDead() {
  return !browser.runtime?.id;
}

function applyContentMode(settings) {
  const finePointer =
    window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches ?? true;
  document.documentElement.classList.toggle(
    "ukick-buttons-hover",
    settings.blockButtonMode === "hover" && finePointer,
  );
  document.documentElement.classList.toggle(
    "ukick-show-blocked",
    settings.showBlocked === true,
  );
}

async function startProcessing() {
  if (extensionContextDead()) return;
  const settings = getSettings();
  const started = DEBUG_PERF ? performance.now() : 0;

  applyContentMode(settings);

  document
    .querySelectorAll(".topic-list > li")
    .forEach((li) => processTopic(li));

  processProfilePage();

  document
    .querySelectorAll("li#entry-item")
    .forEach((entry) => processEntry(entry));

  applyAutoExpandCSS(settings.autoExpand);

  if (DEBUG_PERF) {
    console.info(
      "[uSozluk] process",
      Math.round(performance.now() - started),
      "ms",
    );
  }
}

let observer = null;
let pendingNodes = new Set();
let batchFrame = null;

function processBatch() {
  batchFrame = null;
  if (extensionContextDead()) {
    pendingNodes.clear();
    return;
  }

  const started = DEBUG_PERF ? performance.now() : 0;
  const settings = getSettings();
  const nodes = [...pendingNodes];
  pendingNodes.clear();

  for (const node of nodes) {
    if (!node.isConnected) continue;

    if (node.matches && node.matches("ul.topic-list")) {
      node.querySelectorAll("li").forEach((li) => processTopic(li));
    } else if (node.matches && node.matches(".topic-list > li")) {
      processTopic(node);
    } else if (node.querySelector && node.querySelector(".topic-list > li")) {
      node
        .querySelectorAll(".topic-list > li")
        .forEach((li) => processTopic(li));
    }

    if (node.matches && node.matches("li#entry-item")) {
      processEntry(node);
    } else if (node.querySelector && node.querySelector("li#entry-item")) {
      node
        .querySelectorAll("li#entry-item")
        .forEach((entry) => processEntry(entry));
    }

    if (settings.autoExpand) {
      if (node.matches && node.matches(".read-more-link-wrapper a")) {
        node.click();
      } else if (
        node.querySelector &&
        node.querySelector(".read-more-link-wrapper a")
      ) {
        clickReadMoreButtonsInScope(node);
      }
    }
  }

  processProfilePage();

  if (DEBUG_PERF) {
    console.info(
      "[uSozluk] batch",
      Math.round(performance.now() - started),
      "ms",
    );
  }
}

function queueNode(node) {
  if (!node || node.nodeType !== 1) return;
  pendingNodes.add(node);
  if (batchFrame === null) batchFrame = requestAnimationFrame(processBatch);
}

function startObserver() {
  if (observer) return;

  observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) queueNode(node);
    }
  });

  const indexSection = document.getElementById("partial-index");
  if (indexSection) {
    observer.observe(indexSection, { childList: true, subtree: true });
  }

  const mainContent = document.getElementById("entry-item-list");
  if (mainContent) {
    observer.observe(mainContent, { childList: true, subtree: true });
  }

  const profileContent = document.getElementById(
    "profile-stats-section-content",
  );
  if (profileContent) {
    observer.observe(profileContent, { childList: true, subtree: true });
  }

  if (!indexSection && !mainContent && !profileContent) {
    observer.observe(document.body, { childList: true, subtree: true });
  }
}

(async () => {
  try {
    injectContentStyles();
    initLightbox();
    initContextMenu();

    await ensureLoaded();
    await startProcessing();
    startObserver();

    browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === "collectEntries") {
        sendResponse({ entries: collectEntries() });
      }
    });

    browser.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local") return;

      if ("autoExpand" in changes) {
        applyAutoExpandCSS(changes.autoExpand.newValue);
        return;
      }

      if (
        "enabled" in changes ||
        "hideBlockButtons" in changes ||
        "blockButtonMode" in changes ||
        "showBlocked" in changes ||
        "autoImages" in changes ||
        "blockedUsers" in changes ||
        "blockedTopics" in changes ||
        "blockedEntries" in changes ||
        "remoteSubscriptions" in changes
      ) {
        reload().then(() => startProcessing());
      }
    });
  } catch (e) {
    console.error("uSozluk:", e);
  }
})();
