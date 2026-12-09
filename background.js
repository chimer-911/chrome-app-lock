function hasConfiguredPin(state) {
  return Boolean(state && ((state.pinHash && state.pinSalt) || state.pin));
}

function redirectRestrictedTabsIfLocked() {
  chrome.storage.local.get(['pin', 'pinHash', 'pinSalt', 'unlocked'], (st) => {
    if (!hasConfiguredPin(st) || st.unlocked !== false) return;
    const lockBase = chrome.runtime.getURL('lock.html');
    chrome.tabs.query({}, (tabs) => {
      for (const tab of tabs) {
        if (tab.id && tab.url && tab.url.startsWith('chrome://') && !tab.url.startsWith(lockBase)) {
          chrome.tabs.update(tab.id, { url: lockBase + '?target=' + encodeURIComponent(tab.url) });
        }
      }
    });
  });
}

chrome.storage.onChanged.addListener((changes) => {
  if (changes.unlocked && changes.unlocked.newValue === false) {
    redirectRestrictedTabsIfLocked();
  }
});

// Lock browser when all Chrome windows lose focus (minimize / Alt-Tab away)
chrome.windows.onFocusChanged.addListener((windowId) => {
  if (windowId !== chrome.windows.WINDOW_ID_NONE) return;
  chrome.storage.local.get(['pin', 'pinHash', 'pinSalt'], (st) => {
    if (hasConfiguredPin(st)) {
      chrome.storage.local.set({ unlocked: false });
    }
  });
});

// Guard new navigation targets directly from persisted storage (survives MV3 SW termination)
chrome.webNavigation.onBeforeNavigate.addListener((details) => {
  if (details.frameId !== 0) return;
  const lockBase = chrome.runtime.getURL('lock.html');
  if (!details.url.startsWith('chrome://') || details.url.startsWith(lockBase)) return;

  chrome.storage.local.get(['pin', 'pinHash', 'pinSalt', 'unlocked'], (st) => {
    if (hasConfiguredPin(st) && st.unlocked === false) {
      chrome.tabs.update(details.tabId, { url: lockBase + '?target=' + encodeURIComponent(details.url) });
    }
  });
});

chrome.tabs.onCreated.addListener((tab) => {
  const lockBase = chrome.runtime.getURL('lock.html');
  const pendingUrl = tab.pendingUrl || tab.url || '';
  if (!tab.id || !pendingUrl.startsWith('chrome://') || pendingUrl.startsWith(lockBase)) return;

  chrome.storage.local.get(['pin', 'pinHash', 'pinSalt', 'unlocked'], (st) => {
    if (hasConfiguredPin(st) && st.unlocked === false) {
      chrome.tabs.update(tab.id, { url: lockBase + '?target=' + encodeURIComponent(pendingUrl) });
    }
  });
});
