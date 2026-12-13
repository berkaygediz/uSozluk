import { i18n } from "../core/i18n.js";
import {
  blockEntry,
  blockUser,
  getBlockedEntries,
  getBlockedUsers,
  getSettings,
  unblockEntry,
  unblockUser,
} from "../core/storage.js";
import { getCloseIconSVG, getShareIconSVG, showToast } from "../core/utils.js";
import { processEntryImages } from "./images.js";
import { processProfilePage } from "./profile.js";
import { shareEntryAsImage } from "./shareimage.js";

function setButtonsVisible(entry, settings) {
  const feedbackDiv = entry.querySelector(".feedback");
  const nickContainer = entry.querySelector("#entry-nick-container");

  if (settings.enabled && !settings.hideBlockButtons) {
    const otherDiv = entry.querySelector(".other");

    if (feedbackDiv && !feedbackDiv.querySelector(".entry-block-btn")) {
      const entryBtn = document.createElement("span");
      entryBtn.className = "entry-block-btn block-x-btn";
      entryBtn.innerHTML = getCloseIconSVG();
      entryBtn.title = i18n("btn_block_entry");
      entryBtn.onclick = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const entryId = entry.getAttribute("data-id");
        await blockEntry(entryId);
        entry.classList.add("blocked-item");
        showToast(i18n("alert_entry_blocked"), {
          actionText: i18n("btn_undo"),
          onAction: async () => {
            await unblockEntry(entryId);
            entry.classList.remove("blocked-item");
          },
        });
      };

      if (otherDiv && otherDiv.nextSibling) {
        feedbackDiv.insertBefore(entryBtn, otherDiv.nextSibling);
      } else {
        feedbackDiv.appendChild(entryBtn);
      }
    }

    if (feedbackDiv && !feedbackDiv.querySelector(".entry-share-btn")) {
      const shareBtn = document.createElement("span");
      shareBtn.className = "entry-share-btn block-x-btn";
      shareBtn.innerHTML = getShareIconSVG();
      shareBtn.title = i18n("btn_share_image");
      shareBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        shareEntryAsImage(entry);
      };
      if (otherDiv && otherDiv.nextSibling) {
        feedbackDiv.insertBefore(shareBtn, otherDiv.nextSibling);
      } else {
        feedbackDiv.appendChild(shareBtn);
      }
    }

    if (nickContainer && !nickContainer.querySelector(".user-block-btn")) {
      const author = entry.getAttribute("data-author");
      const userBtn = document.createElement("span");
      userBtn.className = "user-block-btn block-x-btn";
      userBtn.innerHTML = getCloseIconSVG();
      userBtn.title = i18n("btn_block_user");
      userBtn.onclick = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        await blockUser(author);
        document
          .querySelectorAll(`li[data-author="${author}"]`)
          .forEach((el) => el.classList.add("blocked-item"));
        processProfilePage();
        showToast(`${i18n("alert_user_blocked")}: ${author}`, {
          actionText: i18n("btn_undo"),
          onAction: async () => {
            await unblockUser(author);
            document
              .querySelectorAll(`li[data-author="${author}"]`)
              .forEach((el) => el.classList.remove("blocked-item"));
            processProfilePage();
          },
        });
      };
      nickContainer.appendChild(userBtn);
    }
  } else {
    if (feedbackDiv) {
      const entryBtn = feedbackDiv.querySelector(".entry-block-btn");
      if (entryBtn) entryBtn.remove();
      const shareBtn = feedbackDiv.querySelector(".entry-share-btn");
      if (shareBtn) shareBtn.remove();
    }
    if (nickContainer) {
      const userBtn = nickContainer.querySelector(".user-block-btn");
      if (userBtn) userBtn.remove();
    }
  }
}

export function collectEntries() {
  const title =
    document.querySelector("#title")?.textContent.trim() ||
    document.title.replace(/ - ekşi sözlük.*$/i, "").trim();
  const entries = [];
  document.querySelectorAll("li#entry-item").forEach((entry) => {
    if (entries.length >= 20) return;
    const bodyEl = entry.querySelector(".content");
    const author = entry.getAttribute("data-author");
    if (!bodyEl || !author) return;
    entries.push({
      title,
      body: bodyEl.innerText.trim().slice(0, 4000),
      author,
    });
  });
  return entries;
}

export async function processEntry(entry) {
  try {
    if (!entry) return;

    const entryId = entry.getAttribute("data-id");
    const author = entry.getAttribute("data-author");
    const settings = getSettings();

    if (settings.enabled) {
      const blockedEntries = getBlockedEntries();
      const blockedUsers = getBlockedUsers();

      if (blockedEntries.has(entryId) || blockedUsers.has(author)) {
        entry.classList.add("blocked-item");
        return;
      }
      entry.classList.remove("blocked-item");
    } else {
      entry.classList.remove("blocked-item");
    }

    setButtonsVisible(entry, settings);

    if (settings.autoImages) {
      processEntryImages(entry);
    }
  } catch (e) {
    console.error("uSozluk:", e);
  }
}
