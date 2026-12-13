import { i18n } from "../core/i18n.js";
import {
  blockTopic,
  getBlockedTopics,
  getSettings,
  unblockTopic,
} from "../core/storage.js";
import { getCloseIconSVG, showToast } from "../core/utils.js";

export async function processTopic(li) {
  try {
    if (!li) return;

    const link = li.querySelector("a");
    if (!link) return;

    const smallTag = link.querySelector("small");
    let topicTitle = link.innerText.trim();
    if (smallTag) {
      topicTitle = topicTitle.replace(smallTag.innerText, "").trim();
    }

    const blockedTopics = getBlockedTopics();
    const settings = getSettings();
    const existingBtn = li.querySelector(".topic-block-btn");

    if (settings.enabled) {
      if (blockedTopics.has(topicTitle)) {
        li.classList.add("blocked-item");
      } else {
        li.classList.remove("blocked-item");
      }

      if (!settings.hideBlockButtons) {
        if (!existingBtn) {
          const btn = document.createElement("span");
          btn.className = "topic-block-btn block-x-btn";
          btn.innerHTML = getCloseIconSVG();
          btn.title = i18n("btn_block_topic");
          btn.onclick = async (e) => {
            e.preventDefault();
            e.stopPropagation();
            await blockTopic(topicTitle);
            li.classList.add("blocked-item");
            showToast(`${i18n("alert_topic_blocked")}: ${topicTitle}`, {
              actionText: i18n("btn_undo"),
              onAction: async () => {
                await unblockTopic(topicTitle);
                li.classList.remove("blocked-item");
              },
            });
          };
          li.appendChild(btn);
        }
      } else {
        if (existingBtn) existingBtn.remove();
      }
    } else {
      li.classList.remove("blocked-item");
      if (existingBtn) existingBtn.remove();
    }
  } catch (e) {
    console.error("uSozluk:", e);
  }
}
