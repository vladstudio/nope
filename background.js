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

function updateRules(data) {
  chrome.declarativeNetRequest.getDynamicRules((existing) => {
    const removeIds = existing.map(r => r.id);
    const addRules = [];
    let nextId = 1;

    if (data.enabled && data.domains.length) {
      [...new Set(data.domains.filter(Boolean))].forEach((domain) => {
        addRules.push({
          id: nextId++,
          priority: 1,
          action: {
            type: 'redirect',
            redirect: { extensionPath: '/blocked.html' }
          },
          condition: {
            urlFilter: `||${domain}`,
            resourceTypes: ['main_frame']
          }
        });
      });
    }

    chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: removeIds,
      addRules
    });
  });
}

function refresh() {
  chrome.storage.local.get({ enabled: false, domains: [] }, (data) => {
    setIcon(data.enabled);
    updateRules(data);
  });
}

// Init on startup and service worker wake
refresh();
chrome.runtime.onStartup.addListener(refresh);
chrome.runtime.onInstalled.addListener(refresh);
chrome.storage.onChanged.addListener(refresh);
