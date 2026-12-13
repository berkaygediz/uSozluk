// uSozluk - background (firefox)
// Dynamic import for MV2.
(async () => {
  try {
    const mod = await import(
      browser.runtime.getURL("modules/integrations/meshraniumStatus.js")
    );
    mod.startMeshraniumKeepalive();
  } catch (e) {}
})();

let syncIntervalTimer = null;

const SYNC_ALARM = "syncRemoteLists";
const DEFAULT_INTERVAL = 1440;

browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fetchUrl") {
    let url = request.url;
    if (url.includes("soz.lk/i/")) {
      url = url.replace("soz.lk/i/", "eksisozluk.com/img/");
    }

    fetch(url, {
      method: "GET",
      redirect: "follow",
      headers: {
        Accept: "*/*",
      },
    })
      .then(async (response) => {
        const finalUrl = response.url;
        const contentType = response.headers.get("content-type");

        if (contentType?.startsWith("image/")) return { imageUrl: finalUrl };

        if (contentType?.includes("text/html")) {
          const text = await response.text();
          const ogMatch = text.match(
            /<meta\s+property="og:image"\s+content="([^"]+)"/i,
          );
          if (ogMatch?.[1]) return { imageUrl: ogMatch[1] };
          const linkMatch = text.match(
            /<link\s+rel="image_src"\s+href="([^"]+)"/i,
          );
          if (linkMatch?.[1]) return { imageUrl: linkMatch[1] };
        }

        if (finalUrl !== url && /\.(jpeg|jpg|gif|png|webp)$/i.test(finalUrl))
          return { imageUrl: finalUrl };

        return { imageUrl: null };
      })
      .then(sendResponse)
      .catch((error) => {
        console.error("uSozluk: fetch error:", error);
        sendResponse({ imageUrl: null });
      });
    return true;
  }

  if (request.action === "syncUrl") {
    syncSingleList(request.url)
      .then((success) => sendResponse({ success }))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.action === "testUrl") {
    testRemoteUrl(request.url)
      .then((result) => sendResponse({ success: true, ...result }))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.action === "syncAll") {
    syncAllLists()
      .then((result) => sendResponse(result))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.action === "setSyncInterval") {
    setupSyncInterval(request.intervalMinutes);
    sendResponse({ success: true });
    return true;
  }
});

browser.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install" || details.reason === "update") {
    initializeSync();
    setTimeout(() => syncStaleLists(), 5000);
  }
});

browser.runtime.onStartup.addListener(() => {
  initializeSync();
  setTimeout(() => syncStaleLists(), 3000);
});

browser.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === SYNC_ALARM) {
    syncAllLists();
  }
});

async function initializeSync() {
  const data = await browser.storage.local.get("syncIntervalMinutes");
  setupSyncInterval(data.syncIntervalMinutes || DEFAULT_INTERVAL);
}

function setupSyncInterval(intervalMinutes) {
  if (syncIntervalTimer) {
    clearInterval(syncIntervalTimer);
    syncIntervalTimer = null;
  }
  browser.alarms.clear(SYNC_ALARM);

  if (intervalMinutes < 1) {
    syncIntervalTimer = setInterval(
      () => {
        syncAllLists();
      },
      intervalMinutes * 60 * 1000,
    );

    browser.alarms.create(SYNC_ALARM, {
      periodInMinutes: 1,
      delayInMinutes: 1,
    });
  } else {
    browser.alarms.create(SYNC_ALARM, {
      periodInMinutes: Math.ceil(intervalMinutes),
      delayInMinutes: 1,
    });
  }

  browser.storage.local.set({
    lastIntervalSet: Date.now(),
    syncIntervalMinutes: intervalMinutes,
  });
}

async function syncStaleLists() {
  const { remoteSubscriptions, syncIntervalMinutes } =
    await browser.storage.local.get([
      "remoteSubscriptions",
      "syncIntervalMinutes",
    ]);
  const interval = syncIntervalMinutes || DEFAULT_INTERVAL;
  const now = Date.now();
  const hasStale = (remoteSubscriptions || []).some(
    (sub) => !sub.lastSync || now - sub.lastSync > interval * 60 * 1000,
  );
  if (hasStale) {
    await syncAllLists();
  }
}

async function testRemoteUrl(url) {
  const res = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json, text/plain, */*",
      "Cache-Control": "no-cache",
      Pragma: "no-cache",
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error("JSON is not an array");
  return { count: data.filter((item) => typeof item === "string").length };
}

async function syncSingleList(targetUrl) {
  const { remoteSubscriptions } = await browser.storage.local.get(
    "remoteSubscriptions",
  );
  const subs = remoteSubscriptions || [];
  const subIndex = subs.findIndex((s) => s.url === targetUrl);
  if (subIndex === -1) return false;

  const sub = subs[subIndex];
  const headers = {
    Accept: "application/json, text/plain, */*",
    "Cache-Control": "no-cache",
    Pragma: "no-cache",
  };
  if (sub.etag) headers["If-None-Match"] = sub.etag;
  if (sub.lastModified) headers["If-Modified-Since"] = sub.lastModified;

  try {
    const res = await fetch(targetUrl, {
      method: "GET",
      headers,
      cache: "no-store",
    });

    sub.lastAttempt = Date.now();

    if (res.status === 304) {
      sub.lastSync = Date.now();
      sub.lastError = null;
      await browser.storage.local.set({ remoteSubscriptions: subs });
      return true;
    }

    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);

    const data = await res.json();
    if (!Array.isArray(data)) throw new Error("JSON is not an array");

    sub.data = data.filter((item) => typeof item === "string");
    sub.count = sub.data.length;
    sub.lastSync = Date.now();
    sub.lastError = null;
    sub.etag = res.headers.get("etag") || "";
    sub.lastModified = res.headers.get("last-modified") || "";
    await browser.storage.local.set({ remoteSubscriptions: subs });

    console.info("[uSozluk] synced", targetUrl, sub.count);
    return true;
  } catch (e) {
    sub.lastAttempt = Date.now();
    sub.lastError = e.message || String(e);
    await browser.storage.local.set({ remoteSubscriptions: subs });
    console.error(`uSozluk: sync error ${targetUrl}`, e);
    return false;
  }
}

async function syncAllLists() {
  const { remoteSubscriptions } = await browser.storage.local.get(
    "remoteSubscriptions",
  );

  if (!remoteSubscriptions || remoteSubscriptions.length === 0) {
    return {
      success: true,
      message: "Empty list",
      total: 0,
      successCount: 0,
      failCount: 0,
    };
  }

  let successCount = 0;
  let failCount = 0;

  for (const sub of remoteSubscriptions) {
    try {
      const result = await syncSingleList(sub.url);
      if (result) successCount++;
      else failCount++;
    } catch (err) {
      console.error(`uSozluk: sync error ${sub.url}`, err);
      failCount++;
    }
  }

  await browser.storage.local.set({ lastIntervalSet: Date.now() });

  return {
    success: true,
    message: `${successCount}/${remoteSubscriptions.length} lists updated`,
    total: remoteSubscriptions.length,
    successCount,
    failCount,
  };
}
