function setIcon(enabled) {
  const name = enabled ? 'nope-on' : 'nope-off';
  chrome.action.setIcon({
    path: {
      16: `icon/${name}-16.png`,
      32: `icon/${name}-32.png`,
      48: `icon/${name}-48.png`,
      128: `icon/${name}-128.png`
    }
  });
}

let currentData = { enabled: false, domains: [] };
let updatePending = false;
let queuedData = null;

function normalizeDomain(value) {
  try {
    return new URL(`https://${value.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/^www\./, '')}`).hostname;
  } catch {
    return '';
  }
}

function normalizeData(data) {
  return {
    enabled: Boolean(data.enabled),
    domains: [...new Set(data.domains.map(normalizeDomain).filter(Boolean))]
  };
}

function isBlockedUrl(url) {
  try {
    const { protocol, hostname } = new URL(url);
    if (!/^https?:$/.test(protocol)) {
      return false;
    }
    return currentData.domains.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

function updateRules(data) {
  if (updatePending) {
    queuedData = data;
    return;
  }
  updatePending = true;

  chrome.declarativeNetRequest.getDynamicRules((existing) => {
    const removeIds = existing.map(r => r.id);
    const addRules = [];
    let nextId = 1;
    const domains = data.domains;

    if (data.enabled && domains.length) {
      domains.forEach((domain) => {
        addRules.push({
          id: nextId++,
          priority: 1,
          action: {
            type: 'redirect',
            redirect: { extensionPath: '/blocked.html' }
          },
          condition: {
            urlFilter: `||${domain}/`,
            resourceTypes: ['main_frame']
          }
        });
      });
    }

    chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: removeIds,
      addRules
    }, () => {
      updatePending = false;
      if (queuedData) {
        const nextData = queuedData;
        queuedData = null;
        updateRules(nextData);
      }
    });
  });
}

function maybeRedirectNavigation({ frameId, tabId, url }) {
  if (frameId !== 0 || !currentData.enabled || !isBlockedUrl(url)) {
    return;
  }
  chrome.tabs.update(tabId, { url: chrome.runtime.getURL('blocked.html') });
}

function refresh() {
  chrome.storage.local.get({ enabled: false, domains: [] }, (data) => {
    currentData = normalizeData(data);
    setIcon(currentData.enabled);
    updateRules(currentData);
  });
}

// Init on startup and service worker wake
refresh();
chrome.runtime.onStartup.addListener(refresh);
chrome.runtime.onInstalled.addListener(refresh);
chrome.storage.onChanged.addListener(refresh);
chrome.webNavigation.onCommitted.addListener(maybeRedirectNavigation);
chrome.webNavigation.onHistoryStateUpdated.addListener(maybeRedirectNavigation);
