function normalize(str) {
  return str.trim().toLowerCase();
}

function createListItem(name, onRemove) {
  const li = document.createElement("li");
  li.textContent = name;

  const btn = document.createElement("button");
  btn.textContent = "X";
  btn.className = "delete-btn";
  btn.onclick = () => onRemove(name);

  li.appendChild(btn);
  return li;
}

function createSvgElement(svgString) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgString, "text/html");
  const svgNode = doc.body.querySelector("svg");
  return document.importNode(svgNode, true);
}

function clearElement(element) {
  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
}

function requestPermissions(permissions) {
  if (
    !browser.permissions ||
    typeof browser.permissions.request !== "function"
  ) {
    console.warn("permissions.request not supported, assuming granted");
    return Promise.resolve(true);
  }

  return browser.permissions.request(permissions).catch((err) => {
    console.error("Permission request error:", err);
    return false;
  });
}

async function getStorageData(key) {
  const data = await browser.storage.local.get([key]);
  return data[key] || [];
}

async function setStorageData(key, value) {
  await browser.storage.local.set({ [key]: value });
}

async function loadBlockedUsers() {
  const users = await getStorageData("blockedUsers");
  const userList = document.getElementById("userList");
  const userTitle = document.getElementById("userTitle");

  const titleBase = browser.i18n.getMessage("options_blocked_users");
  userTitle.textContent = `${titleBase} (${users.length})`;
  clearElement(userList);

  const fragment = document.createDocumentFragment();
  users.forEach((name) => {
    const li = createListItem(name, async (toRemove) => {
      const filtered = users.filter((c) => c !== toRemove);
      await setStorageData("blockedUsers", filtered);
      loadBlockedUsers();
    });
    fragment.appendChild(li);
  });
  userList.appendChild(fragment);

  loadUserSuggestions(users);
}

async function loadBlockedTopics() {
  const topics = await getStorageData("blockedTopics");
  const topicList = document.getElementById("topicList");
  const topicTitle = document.getElementById("topicTitle");

  const titleBase = browser.i18n.getMessage("options_blocked_topics");
  topicTitle.textContent = `${titleBase} (${topics.length})`;
  clearElement(topicList);

  const fragment = document.createDocumentFragment();
  topics.forEach((name) => {
    const li = createListItem(name, async (toRemove) => {
      const filtered = topics.filter((c) => c !== toRemove);
      await setStorageData("blockedTopics", filtered);
      loadBlockedTopics();
    });
    fragment.appendChild(li);
  });
  topicList.appendChild(fragment);
}

async function loadBlockedEntries() {
  const entries = await getStorageData("blockedEntries");
  const entryList = document.getElementById("entryList");
  const entryTitle = document.getElementById("entryTitle");

  const titleBase = browser.i18n.getMessage("options_blocked_entries");
  entryTitle.textContent = `${titleBase} (${entries.length})`;
  clearElement(entryList);

  const fragment = document.createDocumentFragment();
  entries.forEach((id) => {
    const li = createListItem(id, async (toRemove) => {
      const filtered = entries.filter((c) => c !== toRemove);
      await setStorageData("blockedEntries", filtered);
      loadBlockedEntries();
    });
    fragment.appendChild(li);
  });
  entryList.appendChild(fragment);
}

async function addItem(storageKey, inputId) {
  const input = document.getElementById(inputId);
  const newItem = input.value.trim();
  if (!newItem) return;

  const list = await getStorageData(storageKey);

  if (list.some((item) => normalize(item) === normalize(newItem))) {
    alert(browser.i18n.getMessage("alert_duplicate_item"));
    input.value = "";
    return;
  }

  list.push(newItem);
  await setStorageData(storageKey, list);
  input.value = "";

  switch (storageKey) {
    case "blockedUsers":
      loadBlockedUsers();
      break;
    case "blockedTopics":
      loadBlockedTopics();
      break;
    case "blockedEntries":
      loadBlockedEntries();
      break;
  }
}

async function exportList(storageKey) {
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

async function importList(storageKey) {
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

      if (storageKey === "blockedUsers") loadBlockedUsers();
      else if (storageKey === "blockedTopics") loadBlockedTopics();
      else loadBlockedEntries();

      alert(browser.i18n.getMessage("alert_import_success"));
    } catch (err) {
      alert(browser.i18n.getMessage("alert_import_invalid"));
    }
  };
  input.click();
}

async function clearList(storageKey) {
  if (confirm(browser.i18n.getMessage("confirm_clear"))) {
    await setStorageData(storageKey, []);
    if (storageKey === "blockedUsers") loadBlockedUsers();
    else if (storageKey === "blockedTopics") loadBlockedTopics();
    else loadBlockedEntries();
  }
}

function toggleUsersSection(show) {
  const display = show ? "block" : "none";
  document.getElementById("usersControls").style.display = display;
  document.getElementById("userList").style.display = display;
  document.getElementById("userInput").style.display = display;
  document.getElementById("addUserBtn").style.display = display;
  document.getElementById("showUsersBtn").style.display = show
    ? "none"
    : "inline-block";

  if (show) loadBlockedUsers();
  else {
    const suggestionsEl = document.getElementById("userSuggestions");
    if (suggestionsEl) suggestionsEl.style.display = "none";
  }
}

function toggleTopicsSection(show) {
  const display = show ? "block" : "none";
  document.getElementById("topicsControls").style.display = display;
  document.getElementById("topicList").style.display = display;
  document.getElementById("topicInput").style.display = display;
  document.getElementById("addTopicBtn").style.display = display;
  document.getElementById("showTopicsBtn").style.display = show
    ? "none"
    : "inline-block";
  if (show) loadBlockedTopics();
}

function toggleEntriesSection(show) {
  const display = show ? "block" : "none";
  document.getElementById("entriesControls").style.display = display;
  document.getElementById("entryList").style.display = display;
  document.getElementById("entryInput").style.display = display;
  document.getElementById("addEntryBtn").style.display = display;
  document.getElementById("showEntriesBtn").style.display = show
    ? "none"
    : "inline-block";
  if (show) loadBlockedEntries();
}

async function loadUserSuggestions(currentUsers) {
  try {
    const url = browser.runtime.getURL(
      "lists/berkaygediz-universal-blocklist-eksi-sozluk.json",
    );
    const response = await fetch(url);
    const preloadedList = await response.json();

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
      loadBlockedUsers();
    };
  } catch (e) {
    console.error(i18n("error_loading_suggestions"), e);
  }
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

function i18n(key, substitutions) {
  if (typeof browser !== "undefined" && browser.i18n) {
    return browser.i18n.getMessage(key, substitutions) || key;
  }
  return key;
}

const openSvg = `<svg viewBox="0 0 24 24"><path d="M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>`;
const syncSvg = `<svg viewBox="0 0 24 24"><path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/></svg>`;
const removeSvg = `<svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>`;

let cachedSubscriptionUrls = [];

function renderSubscriptions() {
  browser.storage.local.get(
    ["remoteSubscriptions", "syncIntervalMinutes"],
    (result) => {
      const subs = result.remoteSubscriptions || [];
      cachedSubscriptionUrls = subs.map((s) => s.url);

      const syncIntervalSelect = document.getElementById("syncIntervalSelect");

      if (
        result.syncIntervalMinutes !== undefined &&
        result.syncIntervalMinutes !== null
      ) {
        syncIntervalSelect.value = result.syncIntervalMinutes;
      }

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
          browser.runtime.sendMessage(
            { action: "syncUrl", url: sub.url },
            (res) => {
              syncBtn.style.color = res?.success ? "#8bc34a" : "#d9534f";
              renderSubscriptions();
            },
          );
        };

        const removeBtn = document.createElement("button");
        removeBtn.className = "remove-btn";
        removeBtn.appendChild(createSvgElement(removeSvg));
        removeBtn.title = i18n("btn_remove");
        removeBtn.onclick = async () => {
          const updatedSubs = subs.filter((s) => s.url !== sub.url);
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
    },
  );
}

function setupEventListeners() {
  const translations = {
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
    hideBlockButtonsLabel: browser.i18n.getMessage(
      "options_hide_block_buttons",
    ),
    autoExpandLabel: browser.i18n.getMessage("tweak_auto_expand"),
    autoImagesLabel: browser.i18n.getMessage("tweak_auto_images"),

    userInput: browser.i18n.getMessage("placeholder_user"),
    topicInput: browser.i18n.getMessage("placeholder_topic"),
    entryInput: browser.i18n.getMessage("placeholder_entry"),

    subTitle: browser.i18n.getMessage("options_subscriptions"),
    subUrlInput: browser.i18n.getMessage("placeholder_remote_url"),
    addSubBtnText: browser.i18n.getMessage("options_sub_add"),
    intervalLabel: browser.i18n.getMessage("options_sub_interval"),
    updateAllBtnText: browser.i18n.getMessage("options_sub_update_all"),

    optUsers: browser.i18n.getMessage("popup_users"),
    optTopics: browser.i18n.getMessage("popup_topics"),
    optEntries: browser.i18n.getMessage("popup_entries"),

    opt10s: browser.i18n.getMessage("options_sub_10s"),
    opt6h: browser.i18n.getMessage("options_sub_6h"),
    opt12h: browser.i18n.getMessage("options_sub_12h"),
    opt1d: browser.i18n.getMessage("options_sub_1d"),
    opt2d: browser.i18n.getMessage("options_sub_2d"),
    opt1w: browser.i18n.getMessage("options_sub_1w"),
    opt1m: browser.i18n.getMessage("options_sub_1m"),

    options_integrations: browser.i18n.getMessage("options_integrations"),
    int_openlapis_exp: browser.i18n.getMessage("int_openlapis_exp"),
    int_action_documentize: browser.i18n.getMessage("int_action_documentize"),
    int_action_send_details: browser.i18n.getMessage("int_action_send_details"),
    int_action_summarize_llm: browser.i18n.getMessage(
      "int_action_summarize_llm",
    ),
    int_action_research_web: browser.i18n.getMessage("int_action_research_web"),
    int_action_import_table: browser.i18n.getMessage("int_action_import_table"),
    int_action_extract_authors: browser.i18n.getMessage(
      "int_action_extract_authors",
    ),
    int_action_export_blocked_items: browser.i18n.getMessage(
      "int_action_export_blocked_items",
    ),
    int_btn_push_sw: browser.i18n.getMessage("int_btn_push"),
    int_btn_push_ss: browser.i18n.getMessage("int_btn_push"),
    int_config_title: browser.i18n.getMessage("int_config_title"),
    int_config_desktop: browser.i18n.getMessage("int_config_desktop"),
    int_config_desktop_li1: browser.i18n.getMessage("int_config_desktop_li1"),
    int_config_desktop_li2: browser.i18n.getMessage("int_config_desktop_li2"),
    int_config_mobile: browser.i18n.getMessage("int_config_mobile"),
    int_config_mobile_p: browser.i18n.getMessage("int_config_mobile_p"),
  };

  for (const [id, text] of Object.entries(translations)) {
    const el = document.getElementById(id);
    if (el && text) {
      if (el.tagName === "INPUT" || el.tagName === "SELECT") {
        if (el.tagName === "SELECT") {
          Array.from(el.options).forEach((opt) => {
            const optId = opt.id || opt.getAttribute("data-i18n-key");
            if (optId && translations[optId]) {
              opt.textContent = translations[optId];
            }
          });
        } else {
          el.placeholder = text;
        }
      } else {
        const bold = el.querySelector("b");
        if (bold) bold.textContent = text;
        else el.textContent = text;
      }
    }
  }

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    const text = i18n(key);
    if (text !== key) el.textContent = text;
  });

  document
    .getElementById("showUsersBtn")
    .addEventListener("click", () => toggleUsersSection(true));
  document
    .getElementById("showTopicsBtn")
    .addEventListener("click", () => toggleTopicsSection(true));
  document
    .getElementById("showEntriesBtn")
    .addEventListener("click", () => toggleEntriesSection(true));

  document
    .getElementById("addUserBtn")
    .addEventListener("click", () => addItem("blockedUsers", "userInput"));
  document
    .getElementById("addTopicBtn")
    .addEventListener("click", () => addItem("blockedTopics", "topicInput"));
  document
    .getElementById("addEntryBtn")
    .addEventListener("click", () => addItem("blockedEntries", "entryInput"));

  document
    .getElementById("exportUsersBtn")
    .addEventListener("click", () => exportList("blockedUsers"));
  document
    .getElementById("importUsersBtn")
    .addEventListener("click", () => importList("blockedUsers"));
  document
    .getElementById("clearUsersBtn")
    .addEventListener("click", () => clearList("blockedUsers"));
  document
    .getElementById("refreshUsersBtn")
    .addEventListener("click", () => loadBlockedUsers());

  document
    .getElementById("exportTopicsBtn")
    .addEventListener("click", () => exportList("blockedTopics"));
  document
    .getElementById("importTopicsBtn")
    .addEventListener("click", () => importList("blockedTopics"));
  document
    .getElementById("clearTopicsBtn")
    .addEventListener("click", () => clearList("blockedTopics"));
  document
    .getElementById("refreshTopicsBtn")
    .addEventListener("click", () => loadBlockedTopics());

  document
    .getElementById("exportEntriesBtn")
    .addEventListener("click", () => exportList("blockedEntries"));
  document
    .getElementById("importEntriesBtn")
    .addEventListener("click", () => importList("blockedEntries"));
  document
    .getElementById("clearEntriesBtn")
    .addEventListener("click", () => clearList("blockedEntries"));
  document
    .getElementById("refreshEntriesBtn")
    .addEventListener("click", () => loadBlockedEntries());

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
      alert(i18n("alert_invalid_url"));
      return;
    }

    const granted = await requestPermissions({
      origins: [`${urlObj.origin}/*`],
    });

    if (!granted) {
      alert(i18n("alert_permission_denied"));
      return;
    }

    const { remoteSubscriptions } = await browser.storage.local.get(
      "remoteSubscriptions",
    );
    const subs = remoteSubscriptions || [];

    if (subs.some((s) => s.url === url)) {
      alert(browser.i18n.getMessage("alert_duplicate_url"));
      return;
    }

    subs.push({ url, type, lastSync: 0, count: 0, data: [] });
    await browser.storage.local.set({ remoteSubscriptions: subs });
    subUrlInput.value = "";

    renderSubscriptions();

    browser.runtime.sendMessage({ action: "syncUrl", url }, () =>
      renderSubscriptions(),
    );
  });

  syncIntervalSelect.addEventListener("change", async () => {
    const interval = parseFloat(syncIntervalSelect.value);
    await browser.storage.local.set({ syncIntervalMinutes: interval });

    browser.runtime.sendMessage(
      {
        action: "setSyncInterval",
        intervalMinutes: interval,
      },
      (res) => {
        if (res?.success) {
        }
      },
    );
  });

  const updateAllBtn = document.getElementById("updateAllBtn");
  const updateAllBtnText = document.getElementById("updateAllBtnText");

  updateAllBtn.addEventListener("click", async () => {
    const originalText = updateAllBtnText.textContent;

    if (cachedSubscriptionUrls.length > 0) {
      const uniqueOrigins = [
        ...new Set(
          cachedSubscriptionUrls
            .map((s) => {
              try {
                return new URL(s).origin + "/*";
              } catch {
                return null;
              }
            })
            .filter(Boolean),
        ),
      ];

      if (uniqueOrigins.length > 0) {
        const granted = await requestPermissions({
          origins: uniqueOrigins,
        });

        if (!granted) {
          alert(i18n("alert_permission_denied"));
          return;
        }
      }
    }

    updateAllBtnText.textContent = i18n("options_sub_updating");
    updateAllBtn.disabled = true;
    updateAllBtn.style.opacity = "0.6";

    try {
      const response = await new Promise((resolve, reject) => {
        browser.runtime.sendMessage({ action: "syncAll" }, (res) => {
          if (browser.runtime.lastError)
            reject(new Error(browser.runtime.lastError.message));
          else resolve(res);
        });
      });

      if (response?.success) {
        updateAllBtnText.textContent = i18n("options_sub_updated");
        updateAllBtn.style.background = "#4CAF50";
        renderSubscriptions();

        setTimeout(() => {
          updateAllBtnText.textContent = originalText;
          updateAllBtn.style.background = "#ffc503";
          updateAllBtn.disabled = false;
          updateAllBtn.style.opacity = "1";
        }, 2000);
      } else {
        throw new Error("Sync failed");
      }
    } catch (err) {
      console.error("Batch sync error:", err);
      updateAllBtnText.textContent = i18n("options_sub_update_error");
      updateAllBtn.style.background = "#d9534f";

      setTimeout(() => {
        updateAllBtnText.textContent = originalText;
        updateAllBtn.style.background = "#ffc503";
        updateAllBtn.disabled = false;
        updateAllBtn.style.opacity = "1";
      }, 2000);
    }
  });

  renderSubscriptions();
}

document.addEventListener("DOMContentLoaded", () => {
  setupEventListeners();

  function setupToggle(toggleId, storageKey, defaultValue = false) {
    const toggle = document.getElementById(toggleId);
    if (toggle) {
      browser.storage.local.get([storageKey], (data) => {
        toggle.checked = data[storageKey] ?? defaultValue;
      });

      toggle.addEventListener("change", async () => {
        await browser.storage.local.set({ [storageKey]: toggle.checked });
      });
    }

    browser.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === "local" && changes.remoteSubscriptions) {
        renderSubscriptions();
      }
    });
  }

  document.querySelectorAll(".int-group-header").forEach((header) => {
    header.addEventListener("click", () => {
      const content = header.nextElementSibling;
      const isActive = header.classList.contains("active");
      header.classList.toggle("active", !isActive);
      content.style.display = isActive ? "none" : "block";
    });
  });

  function buildPayload(appName, action) {
    let source = {},
      options = {};

    if (appName === "SolidWriting") {
      switch (action) {
        case "documentize":
          source = { type: "entry_text", content: "test1" };
          options = { format: "markdown" };
          break;
        case "send_details":
          source = {
            type: "entry_details",
            content: { id: "test1", title: "test2", author: "test3" },
          };
          options = { format: "json" };
          break;
        case "summarize_llm":
          source = { type: "entry_text", content: "test2" };
          options = { llm: true, thinking: true };
          break;
      }
    } else if (appName === "SolidSheets") {
      switch (action) {
        case "import_table":
          source = {
            type: "csv_table",
            content: "column1,column2,column3\ntest1,test2,test3",
          };
          options = { parse_headers: true };
          break;
        case "extract_authors":
          source = {
            type: "author_list",
            content: ["test1", "test2", "test3"],
          };
          options = { deduplicate: true };
          break;
        case "export_blocked_items":
          source = {
            type: "local_blocklist",
            content: {
              users: ["test1", "test2"],
              topics: ["test3"],
              entries: ["test4"],
            },
          };
          options = { format: "csv" };
          break;
      }
    }
    return { app: appName, action, source, options };
  }

  document.querySelectorAll(".int-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const item = btn.closest(".int-item");
      const appName = btn.getAttribute("data-app");
      const action =
        item.querySelector(".int-action-select")?.value || "test_connection";
      const payload = buildPayload(appName, action);

      const originalBg = btn.style.background;
      btn.style.background = "#e0ac00";

      browser.runtime.sendNativeMessage(
        "com.openlapis.connect",
        payload,
        (response) => {
          const hasError =
            browser.runtime.lastError || response?.status === "error";

          if (browser.runtime.lastError) {
            console.error(
              "OpenLapis Error:",
              browser.runtime.lastError.message,
            );
          } else {
            console.log("OpenLapis:", response);
          }

          btn.style.background = hasError ? "#d9534f" : "#4caf50";

          setTimeout(() => {
            btn.style.background = originalBg || "";
          }, 1000);
        },
      );
    });
  });

  setupToggle("hideBlockButtonsToggle", "hideBlockButtons", false);
  setupToggle("autoExpandToggle", "autoExpand", false);
  setupToggle("autoImagesToggle", "autoImages", false);
});
