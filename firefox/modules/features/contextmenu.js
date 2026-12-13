import { i18n } from "../core/i18n.js";
import {
  blockEntry,
  blockTopic,
  blockUser,
  getBlockedEntries,
  getBlockedTopics,
  getBlockedUsers,
  getSettings,
  unblockEntry,
  unblockTopic,
  unblockUser,
} from "../core/storage.js";
import { showToast } from "../core/utils.js";
import { processEntry } from "./entries.js";
import { processProfilePage } from "./profile.js";
import { shareEntryAsImage } from "./shareimage.js";
import { processTopic } from "./topics.js";

let menu = null;

function hideMenu() {
  if (menu) menu.style.display = "none";
}

function showMenu(event, items) {
  menu.innerHTML = "";
  for (const item of items) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.label;
    button.addEventListener("click", async () => {
      hideMenu();
      try {
        await item.action();
      } catch (e) {
        console.error("uSozluk:", e);
      }
    });
    menu.appendChild(button);
  }

  menu.style.display = "block";
  menu.style.left = "0px";
  menu.style.top = "0px";
  const rect = menu.getBoundingClientRect();
  const x = Math.min(event.clientX, window.innerWidth - rect.width - 8);
  const y = Math.min(event.clientY, window.innerHeight - rect.height - 8);
  menu.style.left = Math.max(8, x) + "px";
  menu.style.top = Math.max(8, y) + "px";
}

function topicTitle(li) {
  const link = li.querySelector("a");
  if (!link) return "";
  let title = link.innerText.trim();
  const small = link.querySelector("small");
  if (small) title = title.replace(small.innerText, "").trim();
  return title;
}

function topicItems(li) {
  const title = topicTitle(li);
  if (!title) return [];
  const blocked = getBlockedTopics().has(title);
  return [
    {
      label: blocked ? i18n("btn_unblock") : i18n("btn_block_topic"),
      action: async () => {
        if (blocked) {
          await unblockTopic(title);
          li.classList.remove("blocked-item");
          processTopic(li);
          showToast(`${i18n("alert_topic_unblocked")}: ${title}`);
          return;
        }
        await blockTopic(title);
        li.classList.add("blocked-item");
        showToast(`${i18n("alert_topic_blocked")}: ${title}`, {
          actionText: i18n("btn_undo"),
          onAction: async () => {
            await unblockTopic(title);
            li.classList.remove("blocked-item");
            processTopic(li);
          },
        });
      },
    },
  ];
}

function entryItems(entry) {
  const entryId = entry.getAttribute("data-id");
  const author = entry.getAttribute("data-author");
  const items = [];

  if (entryId) {
    const blocked = getBlockedEntries().has(entryId);
    items.push({
      label: blocked ? i18n("btn_unblock") : i18n("btn_block_entry"),
      action: async () => {
        if (blocked) {
          await unblockEntry(entryId);
          entry.classList.remove("blocked-item");
          processEntry(entry);
          showToast(i18n("alert_entry_unblocked"));
          return;
        }
        await blockEntry(entryId);
        entry.classList.add("blocked-item");
        showToast(i18n("alert_entry_blocked"), {
          actionText: i18n("btn_undo"),
          onAction: async () => {
            await unblockEntry(entryId);
            entry.classList.remove("blocked-item");
            processEntry(entry);
          },
        });
      },
    });
  }

  if (author) {
    const blocked = getBlockedUsers().has(author);
    items.push({
      label: blocked
        ? i18n("btn_unblock")
        : `${i18n("btn_block_user")}: ${author}`,
      action: async () => {
        if (blocked) {
          await unblockUser(author);
          document
            .querySelectorAll(`li[data-author="${author}"]`)
            .forEach((el) => el.classList.remove("blocked-item"));
          processProfilePage();
          showToast(`${i18n("alert_user_unblocked")}: ${author}`);
          return;
        }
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
      },
    });
  }

  items.push({
    label: i18n("btn_share_image"),
    action: () => shareEntryAsImage(entry),
  });

  return items;
}

function profileItems(profileTitle) {
  const nick = profileTitle.getAttribute("data-nick");
  if (!nick) return [];
  const blocked = getBlockedUsers().has(nick);
  return [
    {
      label: blocked
        ? i18n("btn_unblock")
        : `${i18n("btn_block_user")}: ${nick}`,
      action: async () => {
        if (blocked) {
          await unblockUser(nick);
          document
            .querySelectorAll(`li[data-author="${nick}"]`)
            .forEach((el) => el.classList.remove("blocked-item"));
          processProfilePage();
          showToast(`${i18n("alert_user_unblocked")}: ${nick}`);
          return;
        }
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
      },
    },
  ];
}

export function initContextMenu() {
  if (document.getElementById("usozluk-context-menu")) return;

  menu = document.createElement("div");
  menu.id = "usozluk-context-menu";
  document.body.appendChild(menu);

  document.addEventListener("contextmenu", (event) => {
    const settings = getSettings();
    if (!settings.enabled) return;

    const profileTitle = event.target.closest?.("#user-profile-title");
    const entry = event.target.closest?.("li#entry-item");
    const topic = event.target.closest?.(".topic-list > li");
    if (!profileTitle && !entry && !topic) return;

    let items = [];
    if (profileTitle) items = profileItems(profileTitle);
    else if (entry) items = entryItems(entry);
    else if (topic) items = topicItems(topic);
    if (!items.length) return;

    event.preventDefault();
    showMenu(event, items);
  });

  document.addEventListener(
    "pointerdown",
    (event) => {
      if (menu.style.display === "block" && !menu.contains(event.target)) {
        hideMenu();
      }
    },
    true,
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hideMenu();
  });
  window.addEventListener("scroll", hideMenu, true);
  window.addEventListener("resize", hideMenu);
}
