let syncIntervalTimer = null;

browser.storage.local.get(["syncIntervalMinutes"], (data) => {
  const interval = data.syncIntervalMinutes || 1440;
  setupSyncInterval(interval);
});

browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
  try {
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
          console.error("Background fetch error:", error);
          sendResponse({ imageUrl: null });
        });
      return true;
    }

    if (request.action === "syncUrl") {
      syncSingleList(request.url)
        .then((result) => sendResponse({ success: result }))
        .catch((err) => {
          sendResponse({ success: false, error: err.message });
        });
      return true;
    }

    if (request.action === "syncAll") {
      syncAllLists()
        .then((result) => sendResponse(result))
        .catch((err) => {
          sendResponse({ success: false, error: err.message });
        });
      return true;
    }

    if (request.action === "setSyncInterval") {
      setupSyncInterval(request.intervalMinutes);
      sendResponse({ success: true });
      return true;
    }

    if (request.action === "getNextSyncTime") {
      browser.alarms.get("syncRemoteLists").then((alarm) => {
        if (alarm) {
          sendResponse({ nextSync: alarm.scheduledTime });
        } else {
          sendResponse({ nextSync: null });
        }
      });
      return true;
    }
  } catch (e) {
    console.error("Background Message Error:", e);
    sendResponse({ success: false, imageUrl: null });
  }
});

browser.runtime.onStartup.addListener(() => {
  browser.storage.local.get(["syncIntervalMinutes"], (data) => {
    const interval = data.syncIntervalMinutes || 1440;
    setupSyncInterval(interval);
    setTimeout(() => syncAllLists(), 3000);
  });
});

browser.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install" || details.reason === "update") {
    setTimeout(() => syncAllLists(), 5000);
  }
});

function setupSyncInterval(intervalMinutes) {
  if (syncIntervalTimer) {
    clearInterval(syncIntervalTimer);
    syncIntervalTimer = null;
  }
  browser.alarms.clear("syncRemoteLists");

  if (intervalMinutes < 1) {
    const intervalMs = intervalMinutes * 60 * 1000;
    syncIntervalTimer = setInterval(() => {
      syncAllLists();
    }, intervalMs);

    browser.alarms.create("syncRemoteLists", {
      periodInMinutes: 1,
      delayInMinutes: 1,
    });

    setTimeout(() => syncAllLists(), 5000);
  } else {
    browser.alarms.create("syncRemoteLists", {
      periodInMinutes: Math.ceil(intervalMinutes),
      delayInMinutes: 1,
    });

    setTimeout(() => syncAllLists(), 5000);
  }

  browser.storage.local.set({
    lastIntervalSet: Date.now(),
    syncIntervalMinutes: intervalMinutes,
  });
}

browser.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "syncRemoteLists") {
    syncAllLists();
  }
});

async function syncSingleList(targetUrl) {
  const { remoteSubscriptions } = await browser.storage.local.get(
    "remoteSubscriptions",
  );
  const subs = remoteSubscriptions || [];
  const subIndex = subs.findIndex((s) => s.url === targetUrl);
  if (subIndex === -1) return false;

  try {
    const res = await fetch(targetUrl, {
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

    subs[subIndex].data = data;
    subs[subIndex].lastSync = Date.now();
    subs[subIndex].count = data.length;
    await browser.storage.local.set({ remoteSubscriptions: subs });

    console.log(`UPDATED: ${subs[subIndex].url?.slice(-40)} - ${data.length}`);
    return true;
  } catch (e) {
    console.error(`ERROR: ${targetUrl}`, e);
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
      console.error(`ERROR: ${sub.url}`, err);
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
