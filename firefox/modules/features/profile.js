import { i18n } from "../core/i18n.js";
import {
  blockUser,
  getBlockedUsers,
  getSettings,
  unblockUser,
} from "../core/storage.js";
import { getUnblockIconSVG, showToast } from "../core/utils.js";
import { processEntry } from "./entries.js";

export async function processProfilePage() {
  try {
    const profileTitle = document.getElementById("user-profile-title");
    if (!profileTitle) return;

    const nick = profileTitle.getAttribute("data-nick");
    const parentDiv = profileTitle.parentElement;
    const settings = getSettings();

    const existingStatus = document.getElementById("eksi-profile-block-status");
    const existingBtn = document.getElementById("eksi-profile-block-btn");

    if (!settings.enabled) {
      if (existingStatus) existingStatus.remove();
      if (existingBtn) existingBtn.remove();
      return;
    }

    const blockedUsers = getBlockedUsers();
    const isBlocked = blockedUsers.has(nick);

    if (isBlocked) {
      if (existingBtn) existingBtn.remove();
      if (existingStatus) return;

      const statusDiv = document.createElement("div");
      statusDiv.id = "eksi-profile-block-status";
      statusDiv.className = "profile-block-status";
      statusDiv.innerHTML = `
        ${i18n("status_blocked")}
        <div class="unblock-profile-btn" title="${i18n("btn_unblock")}">
          ${getUnblockIconSVG()}
        </div>
      `;

      statusDiv.querySelector(".unblock-profile-btn").onclick = async () => {
        await unblockUser(nick);
        showToast(`${i18n("alert_user_unblocked")}: ${nick}`);
        document
          .querySelectorAll(`li[data-author="${nick}"]`)
          .forEach((el) => el.classList.remove("blocked-item"));
        document
          .querySelectorAll("li#entry-item")
          .forEach((entry) => processEntry(entry));
        processProfilePage();
      };

      parentDiv.appendChild(statusDiv);
    } else {
      if (existingStatus) existingStatus.remove();
      if (existingBtn) return;

      const blockBtn = document.createElement("div");
      blockBtn.id = "eksi-profile-block-btn";
      blockBtn.className = "profile-block-btn";
      blockBtn.textContent = i18n("btn_block");
      blockBtn.onclick = async () => {
        await blockUser(nick);
        document
          .querySelectorAll(`li[data-author="${nick}"]`)
          .forEach((el) => el.classList.add("blocked-item"));
        processProfilePage();
        showToast(`${i18n("alert_user_blocked")}: ${nick}`, {
          actionText: i18n("btn_undo"),
          onAction: async () => {
            await unblockUser(nick);
            document
              .querySelectorAll(`li[data-author="${nick}"]`)
              .forEach((el) => el.classList.remove("blocked-item"));
            processProfilePage();
          },
        });
      };
      parentDiv.appendChild(blockBtn);
    }
  } catch (e) {
    console.error("uSozluk:", e);
  }
}
