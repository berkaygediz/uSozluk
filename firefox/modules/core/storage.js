const SETTINGS_DEFAULTS = {
  enabled: true,
  hideBlockButtons: false,
  blockButtonMode: "always",
  showBlocked: false,
  autoExpand: false,
  autoImages: false,
};

const LIST_KEYS = [
  "blockedUsers",
  "blockedTopics",
  "blockedEntries",
  "remoteSubscriptions",
];

const settings = { ...SETTINGS_DEFAULTS };

const lists = {
  users: new Set(),
  topics: new Set(),
  entries: new Set(),
};

let loadPromise = null;

function buildList(subscriptionType, rawLocal, subscriptions) {
  const local = Array.isArray(rawLocal) ? rawLocal : [];
  const remote = (subscriptions || [])
    .filter((s) => s.type === subscriptionType && Array.isArray(s.data))
    .flatMap((s) => s.data);
  return new Set([...local, ...remote]);
}

async function refresh() {
  const data = await browser.storage.local.get([
    ...LIST_KEYS,
    ...Object.keys(SETTINGS_DEFAULTS),
  ]);

  for (const key of Object.keys(SETTINGS_DEFAULTS)) {
    if (data[key] !== undefined) settings[key] = data[key];
  }

  const mode =
    data.blockButtonMode ??
    (data.hideBlockButtons === true ? "hidden" : "always");
  settings.blockButtonMode = ["always", "hover", "hidden"].includes(mode)
    ? mode
    : "always";
  settings.hideBlockButtons = settings.blockButtonMode === "hidden";
  settings.showBlocked = data.showBlocked === true;

  lists.users = buildList("users", data.blockedUsers, data.remoteSubscriptions);
  lists.topics = buildList(
    "topics",
    data.blockedTopics,
    data.remoteSubscriptions,
  );
  lists.entries = buildList(
    "entries",
    data.blockedEntries,
    data.remoteSubscriptions,
  );
}

export function ensureLoaded() {
  if (!loadPromise) {
    loadPromise = refresh();
  }
  return loadPromise;
}

export function reload() {
  loadPromise = refresh();
  return loadPromise;
}

export function getSettings() {
  return settings;
}

export function getBlockedUsers() {
  return lists.users;
}

export function getBlockedTopics() {
  return lists.topics;
}

export function getBlockedEntries() {
  return lists.entries;
}

export async function computeCounts() {
  await ensureLoaded();
  return {
    users: lists.users.size,
    topics: lists.topics.size,
    entries: lists.entries.size,
  };
}

async function addTo(storageKey, value) {
  try {
    const data = await browser.storage.local.get(storageKey);
    const list = data[storageKey] || [];
    if (!list.includes(value)) {
      list.push(value);
      await browser.storage.local.set({ [storageKey]: list });
    }
  } catch (e) {
    console.error("uSozluk:", e);
  }
}

async function removeFrom(storageKey, value) {
  try {
    const data = await browser.storage.local.get(storageKey);
    const list = (data[storageKey] || []).filter((item) => item !== value);
    await browser.storage.local.set({ [storageKey]: list });
  } catch (e) {
    console.error("uSozluk:", e);
  }
}

export async function blockUser(username) {
  await addTo("blockedUsers", username);
}

export async function unblockUser(username) {
  await removeFrom("blockedUsers", username);
}

export async function unblockTopic(title) {
  await removeFrom("blockedTopics", title);
}

export async function unblockEntry(id) {
  await removeFrom("blockedEntries", id);
}

export async function blockEntry(id) {
  await addTo("blockedEntries", id);
}

export async function blockTopic(title) {
  await addTo("blockedTopics", title);
}

browser.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") return;
  const watched = [...LIST_KEYS, ...Object.keys(SETTINGS_DEFAULTS)];
  if (watched.some((key) => key in changes)) {
    reload();
  }
});
