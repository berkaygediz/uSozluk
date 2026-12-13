import { applyDataI18n, applyI18n, i18n } from "./modules/core/i18n.js";
import {
  sendMessage,
  showCenterToast,
  showToast,
} from "./modules/core/utils.js";
import {
  getMeshraniumStatus,
  sendToMeshranium,
} from "./modules/integrations/meshraniumStatus.js";

function normalize(str) {
  return str.trim().toLowerCase();
}

function createSvgElement(svgString) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgString, "text/html");
  return document.importNode(doc.body.querySelector("svg"), true);
}

function clearElement(element) {
  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
}

async function checkAndRequestPermission(permissionObj) {
  if (await browser.permissions.contains(permissionObj)) {
    return true;
  }
  try {
    return await browser.permissions.request(permissionObj);
  } catch (e) {
    console.error("uSozluk: permission request failed:", e);
    return false;
  }
}

function confirmDialog(message, onConfirm) {
  showCenterToast(message, {
    title: "uSozluk",
    confirmText: i18n("dialog_confirm"),
    cancelText: i18n("dialog_cancel"),
    onConfirm,
  });
}

async function getStorageData(key) {
  const data = await browser.storage.local.get([key]);
  return data[key] || [];
}

async function setStorageData(key, value) {
  await browser.storage.local.set({ [key]: value });
}

function createListItem(name, onRemove) {
  const li = document.createElement("li");
  const text = document.createElement("span");
  text.className = "list-item-name";
  text.textContent = name;
  const btn = document.createElement("button");
  btn.textContent = "X";
  btn.className = "delete-btn";
  btn.onclick = () => onRemove(name);
  li.append(text, btn);
  return li;
}

function createListManager(config) {
  const {
    storageKey,
    listId,
    titleId,
    titleKey,
    inputId,
    addBtnId,
    showBtnId,
    controlsId,
    exportBtnId,
    importBtnId,
    clearBtnId,
    refreshBtnId,
    searchId,
    sortId,
    onListChanged,
    onSectionClosed,
  } = config;

  const MAX_RENDER = 300;
  let allItems = [];
  let query = "";
  let sortOrder = "default";
  let visibleCount = MAX_RENDER;

  function filteredItems() {
    const q = normalize(query);
    const filtered = q
      ? allItems.filter((item) => normalize(item).includes(q))
      : [...allItems];
    if (sortOrder === "az" || sortOrder === "za") {
      const direction = sortOrder === "za" ? -1 : 1;
      filtered.sort(
        (a, b) =>
          a.localeCompare(b, undefined, {
            numeric: true,
            sensitivity: "base",
          }) * direction,
      );
    }
    return filtered;
  }

  function render() {
    const filtered = filteredItems();
    const visible = filtered.slice(0, visibleCount);
    const listEl = document.getElementById(listId);
    const titleEl = document.getElementById(titleId);
    titleEl.textContent = `${i18n(titleKey)} (${allItems.length})`;
    clearElement(listEl);

    const fragment = document.createDocumentFragment();
    visible.forEach((name) => {
      fragment.appendChild(
        createListItem(name, async (toRemove) => {
          allItems = allItems.filter((item) => item !== toRemove);
          await setStorageData(storageKey, allItems);
          load();
        }),
      );
    });
    listEl.appendChild(fragment);

    if (filtered.length > visible.length) {
      const row = document.createElement("li");
      row.className = "list-more-row";
      const more = document.createElement("button");
      more.type = "button";
      more.className = "list-more";
      more.textContent = `${visible.length} / ${filtered.length} · ${i18n("options_show_more")}`;
      more.addEventListener("click", () => {
        visibleCount += MAX_RENDER;
        render();
      });
      row.appendChild(more);
      listEl.appendChild(row);
    }
  }

  async function load() {
    allItems = await getStorageData(storageKey);
    visibleCount = MAX_RENDER;
    render();
    onListChanged?.(allItems);
  }

  async function add() {
    const input = document.getElementById(inputId);
    const newItem = input.value.trim();
    if (!newItem) return;
    const list = await getStorageData(storageKey);
    if (list.some((item) => normalize(item) === normalize(newItem))) {
      showToast(i18n("alert_duplicate_item"));
      input.value = "";
      return;
    }
    list.push(newItem);
    await setStorageData(storageKey, list);
    input.value = "";
    load();
  }

  async function exportList() {
    const list = await getStorageData(storageKey);
    const blob = new Blob([JSON.stringify(list, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${storageKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importList() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const importedList = JSON.parse(text);
        if (!Array.isArray(importedList)) throw new Error("Invalid format");
        const currentList = await getStorageData(storageKey);
        const merged = [...new Set([...currentList, ...importedList])];
        await setStorageData(storageKey, merged);
        load();
        showToast(i18n("alert_import_success"));
      } catch (err) {
        showToast(i18n("alert_import_invalid"));
      }
    };
    input.click();
  }

  function clearList() {
    confirmDialog(i18n("confirm_clear"), async () => {
      await setStorageData(storageKey, []);
      load();
    });
  }

  function toggleSection(show) {
    const display = show ? "block" : "none";
    document.getElementById(controlsId).style.display = show ? "grid" : "none";
    document.getElementById(listId).style.display = display;
    document.getElementById(inputId).style.display = display;
    document.getElementById(addBtnId).style.display = display;
    document.getElementById(showBtnId).style.display = show
      ? "none"
      : "inline-block";
    if (show) {
      load();
    } else {
      onSectionClosed?.();
    }
  }

  function bind() {
    document
      .getElementById(showBtnId)
      .addEventListener("click", () => toggleSection(true));
    document.getElementById(addBtnId).addEventListener("click", () => add());
    document
      .getElementById(exportBtnId)
      .addEventListener("click", () => exportList());
    document
      .getElementById(importBtnId)
      .addEventListener("click", () => importList());
    document
      .getElementById(clearBtnId)
      .addEventListener("click", () => clearList());
    document
      .getElementById(refreshBtnId)
      .addEventListener("click", () => load());

    const search = document.getElementById(searchId);
    if (search) {
      search.addEventListener("input", () => {
        query = search.value;
        visibleCount = MAX_RENDER;
        render();
      });
    }

    const sort = document.getElementById(sortId);
    if (sort) {
      sort.addEventListener("change", () => {
        sortOrder = sort.value;
        visibleCount = MAX_RENDER;
        render();
      });
    }
  }

  return { load, bind };
}

let universalListCache = null;
async function loadUserSuggestions(currentUsers) {
  try {
    const url = browser.runtime.getURL(
      "lists/berkaygediz-universal-blocklist-eksi-sozluk.json",
    );
    if (!universalListCache) {
      const response = await fetch(url);
      universalListCache = await response.json();
    }
    const preloadedList = universalListCache;
    const missingItems = preloadedList.filter(
      (item) => !currentUsers.includes(item),
    );
    const container = document.getElementById("userSuggestions");
    const infoSpan = document.getElementById("suggestionInfo");
    const addBtn = document.getElementById("addAllSuggestionsBtn");
    if (missingItems.length === 0) {
      container.style.display = "none";
      return;
    }
    const userListEl = document.getElementById("userList");
    if (userListEl.style.display !== "none") {
      container.style.display = "block";
    }
    infoSpan.textContent = `${i18n("suggestion_missing_items")} ${missingItems.length} ${i18n("suggestion_items_count")}`;
    addBtn.onclick = async () => {
      const list = await getStorageData("blockedUsers");
      const merged = [...new Set([...list, ...missingItems])];
      await setStorageData("blockedUsers", merged);
      usersManager.load();
    };
  } catch (e) {
    console.error("uSozluk:", e);
  }
}

function hideUserSuggestions() {
  const el = document.getElementById("userSuggestions");
  if (el) el.style.display = "none";
}

const usersManager = createListManager({
  storageKey: "blockedUsers",
  listId: "userList",
  titleId: "userTitle",
  titleKey: "options_blocked_users",
  inputId: "userInput",
  addBtnId: "addUserBtn",
  showBtnId: "showUsersBtn",
  controlsId: "usersControls",
  exportBtnId: "exportUsersBtn",
  importBtnId: "importUsersBtn",
  clearBtnId: "clearUsersBtn",
  refreshBtnId: "refreshUsersBtn",
  searchId: "userSearch",
  sortId: "userSort",
  onListChanged: loadUserSuggestions,
  onSectionClosed: hideUserSuggestions,
});

const topicsManager = createListManager({
  storageKey: "blockedTopics",
  listId: "topicList",
  titleId: "topicTitle",
  titleKey: "options_blocked_topics",
  inputId: "topicInput",
  addBtnId: "addTopicBtn",
  showBtnId: "showTopicsBtn",
  controlsId: "topicsControls",
  exportBtnId: "exportTopicsBtn",
  importBtnId: "importTopicsBtn",
  clearBtnId: "clearTopicsBtn",
  refreshBtnId: "refreshTopicsBtn",
  searchId: "topicSearch",
  sortId: "topicSort",
});

const entriesManager = createListManager({
  storageKey: "blockedEntries",
  listId: "entryList",
  titleId: "entryTitle",
  titleKey: "options_blocked_entries",
  inputId: "entryInput",
  addBtnId: "addEntryBtn",
  showBtnId: "showEntriesBtn",
  controlsId: "entriesControls",
  exportBtnId: "exportEntriesBtn",
  importBtnId: "importEntriesBtn",
  clearBtnId: "clearEntriesBtn",
  refreshBtnId: "refreshEntriesBtn",
  searchId: "entrySearch",
  sortId: "entrySort",
});

const openSvg = `<svg viewBox="0 0 24 24"><path d="M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>`;
const syncSvg = `<svg viewBox="0 0 24 24"><path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/></svg>`;
const removeSvg = `<svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>`;

let cachedSubscriptionUrls = [];

async function renderSubscriptions() {
  const result = await browser.storage.local.get([
    "remoteSubscriptions",
    "syncIntervalMinutes",
  ]);
  const subs = result.remoteSubscriptions || [];
  cachedSubscriptionUrls = subs.map((s) => s.url);

  const syncIntervalSelect = document.getElementById("syncIntervalSelect");
  if (
    result.syncIntervalMinutes !== undefined &&
    result.syncIntervalMinutes !== null
  )
    syncIntervalSelect.value = result.syncIntervalMinutes;

  const subListEl = document.getElementById("subList");
  clearElement(subListEl);
  const fragment = document.createDocumentFragment();
  subs.forEach((sub) => {
    const li = document.createElement("li");
    const info = document.createElement("div");
    info.className = "sub-info";
    const urlSpan = document.createElement("span");
    urlSpan.className = "sub-url";
    urlSpan.textContent = sub.url;
    urlSpan.title = sub.url;
    const metaRow = document.createElement("div");
    metaRow.className = "sub-meta";
    const updatedSpan = document.createElement("span");
    updatedSpan.textContent = `${i18n("meta_updated")} ${timeAgo(sub.lastSync)}`;
    const itemsSpan = document.createElement("span");
    itemsSpan.textContent = `${i18n("meta_items")} ${sub.count || 0}`;
    metaRow.appendChild(updatedSpan);
    metaRow.appendChild(itemsSpan);
    if (sub.lastError) {
      const errorSpan = document.createElement("span");
      errorSpan.className = "sub-error";
      errorSpan.textContent = i18n("sub_sync_failed");
      metaRow.appendChild(errorSpan);
      console.error("uSozluk:", sub.url, sub.lastError);
    }
    info.appendChild(urlSpan);
    info.appendChild(metaRow);

    const badge = document.createElement("span");
    badge.className = "sub-badge";
    badge.textContent = sub.type;

    const actions = document.createElement("div");
    actions.className = "sub-actions";

    const openBtn = document.createElement("button");
    openBtn.appendChild(createSvgElement(openSvg));
    openBtn.title = i18n("btn_open_url");
    openBtn.onclick = () => window.open(sub.url, "_blank");

    const syncBtn = document.createElement("button");
    syncBtn.appendChild(createSvgElement(syncSvg));
    syncBtn.title = i18n("btn_update_now");
    syncBtn.onclick = async () => {
      syncBtn.style.color = "#ffc503";
      const res = await sendMessage({ action: "syncUrl", url: sub.url });
      syncBtn.style.color = res?.success ? "#8bc34a" : "#d9534f";
      renderSubscriptions();
    };

    const removeBtn = document.createElement("button");
    removeBtn.className = "remove-btn";
    removeBtn.appendChild(createSvgElement(removeSvg));
    removeBtn.title = i18n("btn_remove");
    removeBtn.onclick = async () => {
      const { remoteSubscriptions } = await browser.storage.local.get(
        "remoteSubscriptions",
      );
      const updatedSubs = (remoteSubscriptions || []).filter(
        (s) => s.url !== sub.url,
      );
      await browser.storage.local.set({ remoteSubscriptions: updatedSubs });
      renderSubscriptions();
    };

    actions.appendChild(openBtn);
    actions.appendChild(syncBtn);
    actions.appendChild(removeBtn);
    li.appendChild(info);
    li.appendChild(badge);
    li.appendChild(actions);
    fragment.appendChild(li);
  });
  subListEl.appendChild(fragment);
}

async function exportSubscriptions() {
  const { remoteSubscriptions } = await browser.storage.local.get(
    "remoteSubscriptions",
  );
  const blob = new Blob([JSON.stringify(remoteSubscriptions || [], null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "usozluk-subscriptions.json";
  a.click();
  URL.revokeObjectURL(url);
}

async function importSubscriptions() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const imported = JSON.parse(await file.text());
      if (!Array.isArray(imported)) throw new Error("Invalid format");
      const valid = imported.filter(
        (item) =>
          item &&
          typeof item.url === "string" &&
          ["users", "topics", "entries"].includes(item.type),
      );
      if (!valid.length) throw new Error("No valid subscriptions");

      const { remoteSubscriptions } = await browser.storage.local.get(
        "remoteSubscriptions",
      );
      const merged = [...(remoteSubscriptions || [])];
      const urls = new Set(merged.map((item) => item.url));
      for (const item of valid) {
        if (urls.has(item.url)) continue;
        urls.add(item.url);
        const data = Array.isArray(item.data)
          ? item.data.filter((value) => typeof value === "string")
          : [];
        merged.push({
          url: item.url,
          type: item.type,
          data,
          count: data.length,
          lastSync: Number(item.lastSync) || 0,
          lastError: null,
        });
      }
      await browser.storage.local.set({ remoteSubscriptions: merged });
      renderSubscriptions();
      showToast(i18n("alert_sub_import_success"));
    } catch (e) {
      console.error("uSozluk:", e);
      showToast(i18n("alert_sub_import_invalid"));
    }
  };
  input.click();
}

function timeAgo(timestamp) {
  if (!timestamp) return i18n("time_never");
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return i18n("time_just_now");
  if (mins < 60) return i18n("time_minutes_ago", mins.toString());
  const hours = Math.floor(mins / 60);
  if (hours < 24) return i18n("time_hours_ago", hours.toString());
  const days = Math.floor(hours / 24);
  return i18n("time_days_ago", days.toString());
}

function setupIntegrations() {
  const headers = document.querySelectorAll(".int-group-header");
  headers.forEach((header) => {
    header.addEventListener("click", () => {
      const content = header.nextElementSibling;
      const isActive = header.classList.contains("active");
      header.classList.toggle("active", !isActive);
      content.style.display = isActive ? "none" : "block";
      if (!isActive) refreshMeshraniumStatus();
    });
  });

  async function collectEntriesFromTabs() {
    try {
      const tabs = await browser.tabs.query({});
      for (const tab of tabs) {
        if (!tab?.id) continue;
        try {
          const res = await browser.tabs.sendMessage(tab.id, {
            action: "collectEntries",
          });
          if (Array.isArray(res?.entries) && res.entries.length)
            return res.entries;
        } catch (e) {
          continue;
        }
      }
    } catch (e) {}
    return [];
  }

  async function buildSourceFor(action) {
    if (action === "share_word_to_solidwriting") {
      const entries = await collectEntriesFromTabs();
      return { type: "text", content: entries[0]?.body || "" };
    }
    if (action === "export_entries") {
      const entries = await collectEntriesFromTabs();
      return {
        type: "sections",
        title: entries[0]?.title || "uSozluk Entries",
        sections: entries.map((entry) => ({
          title: entry.author,
          body: entry.body,
        })),
      };
    }
    const data = await browser.storage.local.get([
      "blockedUsers",
      "blockedTopics",
      "blockedEntries",
    ]);
    const lists = [
      { name: i18n("options_blocked_users"), words: data.blockedUsers || [] },
      { name: i18n("options_blocked_topics"), words: data.blockedTopics || [] },
      {
        name: i18n("options_blocked_entries"),
        words: data.blockedEntries || [],
      },
    ];
    if (action === "export_wordlists") {
      return {
        type: "wordlists",
        lists: lists.flatMap((list) =>
          (list.words || []).map((word) => ({
            word: String(word),
            list: list.name,
          })),
        ),
      };
    }
    if (action === "export_wordlists_as_table") {
      const rows = [["list", "word"]];
      for (const list of lists) {
        for (const word of list.words) {
          rows.push([list.name, word]);
        }
      }
      const csv = rows
        .map((row) =>
          row
            .map((cell) =>
              /[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell,
            )
            .join(","),
        )
        .join("\n");
      return { type: "csv", content: csv };
    }
    return { type: "text", content: "" };
  }

  document.querySelectorAll(".int-actions-row .int-btn").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const item = btn.closest(".int-item");
      const appName = btn.getAttribute("data-app");
      const action = item.querySelector(".int-action-select")?.value;
      if (!action) return;

      const source = await buildSourceFor(action);
      const noEntries =
        action === "share_word_to_solidwriting"
          ? !source.content
          : action === "export_entries"
            ? !source.sections?.length
            : false;
      if (noEntries) {
        btn.style.background = "";
        showToast(i18n("int_no_entries"));
        return;
      }
      btn.style.background = "#555";
      const wireAction =
        appName === "SolidSheets" && action === "export_wordlists_as_table"
          ? "import_table"
          : action === "export_entries"
            ? "documentize"
            : action;
      const wireSource =
        wireAction === "import_table"
          ? {
              type: "table",
              title: "uSozluk Wordlists",
              headers: ["List", "Item"],
              rows: listsFromCsv(source.content),
            }
          : source;
      if (btn.classList.contains("int-btn-mobile")) {
        const message = {
          v: 1,
          id: Math.random().toString(36).slice(2, 14),
          origin: "mobile",
          app: appName.toLowerCase(),
          action: wireAction,
          payload: { source: wireSource },
        };
        const d = toBase64Url(
          new TextEncoder().encode(JSON.stringify(message)),
        );
        btn.style.background = "#555";
        setTimeout(() => {
          btn.style.background = "";
        }, 1500);
        console.info("[uSozluk] Meshranium mobile", appName, wireAction);
        window.location.href = `meshranium://${appName.toLowerCase()}/${wireAction}?d=${d}`;
        return;
      }
      const res = await sendToMeshranium(appName, wireAction, {
        source: wireSource,
      });
      if (res.ok) {
        console.info("[uSozluk] Meshranium", appName, wireAction, "ok");
      } else {
        console.error(
          "[uSozluk] Meshranium",
          appName,
          wireAction,
          "failed:",
          res.error,
        );
      }
      btn.style.background = res.ok ? "#00b660" : "#d9534f";
      setTimeout(() => {
        btn.style.background = "";
      }, 1500);
    });
  });
}

function toBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function listsFromCsv(csv) {
  return String(csv || "")
    .split("\n")
    .slice(1)
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf(",");
      return idx === -1
        ? [line, ""]
        : [line.slice(0, idx), line.slice(idx + 1)];
    });
}

async function refreshMeshraniumStatus() {
  const dot = document.getElementById("meshraniumStatusBadge");
  const text = document.getElementById("meshraniumStatusText");
  if (!dot) return;

  dot.className = "meshranium-status-dot connecting";
  dot.title = i18n("int_state_checking");
  if (text) text.textContent = "";

  const status = await getMeshraniumStatus();
  let state;
  let message;
  if (status.mobile) {
    state = "online";
    message = i18n("int_status_mobile");
  } else if (!status.connected) {
    state = status.reason === "disabled" ? "disabled" : "offline";
    message =
      status.reason === "no-permission"
        ? i18n("int_status_no_permission")
        : status.reason === "disabled"
          ? ""
          : i18n("int_status_host_missing");
  } else {
    state = "online";
    message = i18n("int_status_connected");
  }
  dot.className = "meshranium-status-dot " + state;
  dot.title = i18n("int_state_" + state);
  if (text) text.textContent = message;
}

setupToggle("enableMasterToggle", "enabled", true);
setupSelect("blockButtonModeSelect", "blockButtonMode", "always");
setupToggle("showBlockedToggle", "showBlocked", false);
setupToggle("autoExpandToggle", "autoExpand", false);
setupToggle("autoImagesToggle", "autoImages", false);

renderSubscriptions();

setupIntegrations();
refreshMeshraniumStatus();

browser.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.remoteSubscriptions) {
    renderSubscriptions();
  }
});

function setupToggle(toggleId, storageKey, defaultValue = false) {
  const toggle = document.getElementById(toggleId);
  if (!toggle) return;
  browser.storage.local.get([storageKey]).then((data) => {
    toggle.checked = data[storageKey] ?? defaultValue;
  });
  toggle.addEventListener("change", async () => {
    await browser.storage.local.set({ [storageKey]: toggle.checked });
  });
}

function setupSelect(selectId, storageKey, defaultValue) {
  const select = document.getElementById(selectId);
  if (!select) return;
  browser.storage.local.get([storageKey, "hideBlockButtons"]).then((data) => {
    const value =
      data[storageKey] ??
      (data.hideBlockButtons === true ? "hidden" : defaultValue);
    select.value = ["always", "hover", "hidden"].includes(value)
      ? value
      : defaultValue;
  });
  select.addEventListener("change", async () => {
    await browser.storage.local.set({
      [storageKey]: select.value,
      hideBlockButtons: select.value === "hidden",
    });
  });
}

function setUiDirection() {
  if (/^(ar|he|fa|ur)/i.test(browser.i18n.getUILanguage())) {
    document.documentElement.dir = "rtl";
  }
}

setUiDirection();

applyI18n({
  filteringTitle: browser.i18n.getMessage("popup_filtering"),
  userTitle: browser.i18n.getMessage("options_blocked_users"),
  topicTitle: browser.i18n.getMessage("options_blocked_topics"),
  entryTitle: browser.i18n.getMessage("options_blocked_entries"),
  showUsersBtn: browser.i18n.getMessage("options_show"),
  showTopicsBtn: browser.i18n.getMessage("options_show"),
  showEntriesBtn: browser.i18n.getMessage("options_show"),
  exportUsersBtn: browser.i18n.getMessage("options_export"),
  importUsersBtn: browser.i18n.getMessage("options_import"),
  clearUsersBtn: browser.i18n.getMessage("options_clear_all"),
  refreshUsersBtn: browser.i18n.getMessage("options_refresh"),
  addUserBtn: browser.i18n.getMessage("options_add_user"),
  userSearch: browser.i18n.getMessage("options_search"),
  topicSearch: browser.i18n.getMessage("options_search"),
  entrySearch: browser.i18n.getMessage("options_search"),
  sortUsersDefault: browser.i18n.getMessage("options_sort_default"),
  sortUsersAz: browser.i18n.getMessage("options_sort_az"),
  sortUsersZa: browser.i18n.getMessage("options_sort_za"),
  sortTopicsDefault: browser.i18n.getMessage("options_sort_default"),
  sortTopicsAz: browser.i18n.getMessage("options_sort_az"),
  sortTopicsZa: browser.i18n.getMessage("options_sort_za"),
  sortEntriesDefault: browser.i18n.getMessage("options_sort_default"),
  sortEntriesAz: browser.i18n.getMessage("options_sort_az"),
  sortEntriesZa: browser.i18n.getMessage("options_sort_za"),
  exportTopicsBtn: browser.i18n.getMessage("options_export"),
  importTopicsBtn: browser.i18n.getMessage("options_import"),
  clearTopicsBtn: browser.i18n.getMessage("options_clear_all"),
  refreshTopicsBtn: browser.i18n.getMessage("options_refresh"),
  addTopicBtn: browser.i18n.getMessage("options_add_topic"),
  exportEntriesBtn: browser.i18n.getMessage("options_export"),
  importEntriesBtn: browser.i18n.getMessage("options_import"),
  clearEntriesBtn: browser.i18n.getMessage("options_clear_all"),
  refreshEntriesBtn: browser.i18n.getMessage("options_refresh"),
  addEntryBtn: browser.i18n.getMessage("options_add_entry"),
  customizationTitle: browser.i18n.getMessage("options_customization"),
  blockButtonModeLabel: browser.i18n.getMessage("options_block_button_mode"),
  showBlockedLabel: browser.i18n.getMessage("options_show_blocked"),
  blockModeAlways: browser.i18n.getMessage("block_mode_always"),
  blockModeHover: browser.i18n.getMessage("block_mode_hover"),
  blockModeHidden: browser.i18n.getMessage("block_mode_hidden"),
  autoExpandLabel: browser.i18n.getMessage("tweak_auto_expand"),
  autoImagesLabel: browser.i18n.getMessage("tweak_auto_images"),
  userInput: browser.i18n.getMessage("placeholder_user"),
  topicInput: browser.i18n.getMessage("placeholder_topic"),
  entryInput: browser.i18n.getMessage("placeholder_entry"),
  subTitle: browser.i18n.getMessage("options_subscriptions"),
  subUrlInput: browser.i18n.getMessage("placeholder_remote_url"),
  addSubBtnText: browser.i18n.getMessage("options_sub_add"),
  exportSubsText: browser.i18n.getMessage("options_sub_export"),
  importSubsText: browser.i18n.getMessage("options_sub_import"),
  intervalLabel: browser.i18n.getMessage("options_sub_interval"),
  updateAllBtnText: browser.i18n.getMessage("options_sub_update_all"),
  optUsers: browser.i18n.getMessage("popup_users"),
  optTopics: browser.i18n.getMessage("popup_topics"),
  optEntries: browser.i18n.getMessage("popup_entries"),
  opt6h: browser.i18n.getMessage("options_sub_6h"),
  opt12h: browser.i18n.getMessage("options_sub_12h"),
  opt1d: browser.i18n.getMessage("options_sub_1d"),
  opt2d: browser.i18n.getMessage("options_sub_2d"),
  opt1w: browser.i18n.getMessage("options_sub_1w"),
  opt1m: browser.i18n.getMessage("options_sub_1m"),
  options_integrations: browser.i18n.getMessage("options_integrations"),
  int_meshranium_exp: browser.i18n.getMessage("int_meshranium_exp"),
  int_config_title: browser.i18n.getMessage("int_config_title"),
  int_config_desktop: browser.i18n.getMessage("int_config_desktop"),
  int_config_desktop_li1: browser.i18n.getMessage("int_config_desktop_li1"),
  int_config_desktop_li2: browser.i18n.getMessage("int_config_desktop_li2"),
  int_config_desktop_li3: browser.i18n.getMessage("int_config_desktop_li3"),
  int_config_mobile: browser.i18n.getMessage("int_config_mobile"),
  int_config_mobile_p: browser.i18n.getMessage("int_config_mobile_p"),
  int_config_mobile_li2: browser.i18n.getMessage("int_config_mobile_li2"),
});
applyDataI18n();

usersManager.bind();
topicsManager.bind();
entriesManager.bind();

const subUrlInput = document.getElementById("subUrlInput");
const subTypeSelect = document.getElementById("subTypeSelect");
const syncIntervalSelect = document.getElementById("syncIntervalSelect");

document.getElementById("addSubBtn").addEventListener("click", async () => {
  const url = subUrlInput.value.trim();
  const type = subTypeSelect.value;
  if (!url) return;

  let urlObj;
  try {
    urlObj = new URL(url);
  } catch (err) {
    showToast(i18n("alert_invalid_url"));
    return;
  }

  const granted = await checkAndRequestPermission({
    origins: [`${urlObj.origin}/*`],
  });
  if (!granted) {
    showToast(i18n("alert_permission_denied"));
    return;
  }

  const test = await sendMessage({ action: "testUrl", url });
  if (!test?.success) {
    console.error("uSozluk:", test?.error || "invalid remote list");
    showToast(i18n("alert_remote_invalid"));
    return;
  }

  const { remoteSubscriptions } = await browser.storage.local.get(
    "remoteSubscriptions",
  );
  const subs = remoteSubscriptions || [];
  if (subs.some((s) => s.url === url)) {
    showToast(i18n("alert_duplicate_url"));
    return;
  }

  subs.push({
    url,
    type,
    lastSync: 0,
    count: test.count || 0,
    data: [],
    lastError: null,
  });
  await browser.storage.local.set({ remoteSubscriptions: subs });
  subUrlInput.value = "";
  renderSubscriptions();
  sendMessage({ action: "syncUrl", url }).then(() => renderSubscriptions());
});

document
  .getElementById("exportSubsBtn")
  .addEventListener("click", exportSubscriptions);
document
  .getElementById("importSubsBtn")
  .addEventListener("click", importSubscriptions);

syncIntervalSelect.addEventListener("change", async () => {
  const interval = parseFloat(syncIntervalSelect.value);
  await browser.storage.local.set({ syncIntervalMinutes: interval });
  await sendMessage({ action: "setSyncInterval", intervalMinutes: interval });
});

const updateAllBtn = document.getElementById("updateAllBtn");
const updateAllBtnText = document.getElementById("updateAllBtnText");
updateAllBtn.addEventListener("click", async () => {
  const originalText = updateAllBtnText.textContent;
  updateAllBtnText.textContent = i18n("options_sub_updating");
  updateAllBtn.disabled = true;
  updateAllBtn.style.opacity = "0.6";
  try {
    if (cachedSubscriptionUrls.length > 0) {
      const uniqueOrigins = [
        ...new Set(
          cachedSubscriptionUrls
            .map((url) => {
              try {
                return new URL(url).origin + "/*";
              } catch {
                return null;
              }
            })
            .filter(Boolean),
        ),
      ];
      if (uniqueOrigins.length > 0) {
        const granted = await checkAndRequestPermission({
          origins: uniqueOrigins,
        });
        if (!granted) throw new Error("Permission denied");
      }
    }
    const response = await sendMessage({ action: "syncAll" });
    if (!response?.success) throw new Error("Sync failed");
    updateAllBtnText.textContent = i18n("options_sub_updated");
    updateAllBtn.style.background = "#4CAF50";
    renderSubscriptions();
  } catch (err) {
    console.error("uSozluk: batch sync error:", err);
    updateAllBtnText.textContent = i18n("options_sub_update_error");
    updateAllBtn.style.background = "#d9534f";
  }
  setTimeout(() => {
    updateAllBtnText.textContent = originalText;
    updateAllBtn.style.background = "#ffc503";
    updateAllBtn.disabled = false;
    updateAllBtn.style.opacity = "1";
  }, 2000);
});
