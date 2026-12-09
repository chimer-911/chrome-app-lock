(() => {
  if (window !== window.top) return;

  let hostEl = null;
  let observer = null;
  let shouldLock = false;
  let failedAttempts = 0;
  let lockoutUntil = 0;

  function attachOverlay() {
    if (hostEl && hostEl.isConnected) return;
    const parent = document.documentElement;
    if (!parent) return;

    hostEl = document.createElement('div');
    hostEl.id = 'chrome-app-lock-host';
    hostEl.style.cssText = 'position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483647!important;display:block!important;margin:0!important;padding:0!important;';

    const shadow = hostEl.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `
      <style>
        .backdrop{position:fixed;inset:0;background:radial-gradient(circle at top,#111827,#050811);display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,sans-serif;color:#f8fafc}
        .card{background:#0f172a;border:1px solid rgba(148,163,184,.25);border-radius:12px;padding:28px;width:300px;box-shadow:0 24px 60px rgba(0,0,0,.6);text-align:center}
        h2{margin:0 0 8px;font-size:18px;font-weight:600;color:#f8fafc}
        p{margin:0 0 16px;font-size:12px;color:#94a3b8}
        input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:8px;border:1px solid #334155;background:#020617;color:#f8fafc;font-size:14px;outline:none;text-align:center;letter-spacing:3px}
        input:focus{border-color:#38bdf8}
        button{margin-top:12px;width:100%;padding:10px;border-radius:8px;border:0;background:#2563eb;color:#fff;font-weight:600;cursor:pointer;font-size:14px}
        button:hover{background:#1d4ed8}
        .err{display:none;margin-top:10px;font-size:12px;color:#f87171}
      </style>
      <div class="backdrop">
        <div class="card">
          <h2>Browser Locked</h2>
          <p>Enter your PIN to resume this session.</p>
          <input type="password" id="pinInp" placeholder="Enter PIN" autocomplete="off" />
          <button type="button" id="unlockBtn">Unlock</button>
          <div class="err" id="errMsg">Incorrect PIN</div>
        </div>
      </div>
    `;

    const pinInp = shadow.getElementById('pinInp');
    const unlockBtn = shadow.getElementById('unlockBtn');
    const errMsg = shadow.getElementById('errMsg');

    const tryUnlock = async () => {
      const now = Date.now();
      if (now < lockoutUntil) {
        const secs = Math.ceil((lockoutUntil - now) / 1000);
        errMsg.textContent = `Too many attempts. Wait ${secs}s.`;
        errMsg.style.display = 'block';
        return;
      }

      const entered = pinInp.value;
      chrome.storage.local.get(['pin', 'pinHash', 'pinSalt'], async (res) => {
        const ok = await window.AppLockCrypto.verifyStoredPin(entered, res);
        if (ok) {
          failedAttempts = 0;
          chrome.storage.local.set({ unlocked: true });
        } else {
          failedAttempts += 1;
          if (failedAttempts >= 5) {
            lockoutUntil = Date.now() + 15000;
            failedAttempts = 0;
            errMsg.textContent = 'Too many attempts. Locked for 15s.';
          } else {
            errMsg.textContent = 'Incorrect PIN!';
          }
          errMsg.style.display = 'block';
          pinInp.value = '';
          pinInp.focus();
        }
      });
    };

    unlockBtn.addEventListener('click', tryUnlock);
    pinInp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') tryUnlock();
    });

    parent.appendChild(hostEl);
    setTimeout(() => pinInp.focus(), 0);

    if (!observer) {
      observer = new MutationObserver(() => {
        if (shouldLock && (!hostEl || !hostEl.isConnected)) {
          attachOverlay();
        }
      });
      observer.observe(parent, { childList: true });
    }
  }

  function removeOverlay() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (hostEl) {
      hostEl.remove();
      hostEl = null;
    }
  }

  function syncFromStorage() {
    chrome.storage.local.get(['pin', 'pinHash', 'pinSalt', 'unlocked'], (res) => {
      const configured = Boolean((res.pinHash && res.pinSalt) || res.pin);
      shouldLock = configured && res.unlocked === false;
      if (shouldLock) attachOverlay();
      else removeOverlay();
    });
  }

  syncFromStorage();
  chrome.storage.onChanged.addListener(() => syncFromStorage());
})();
