let failedAttempts = 0;
let lockoutUntil = 0;

document.getElementById('unlockBtn').addEventListener('click', () => {
  const errEl = document.getElementById('error');
  const pinInput = document.getElementById('pinInput');
  const now = Date.now();
  if (now < lockoutUntil) {
    errEl.textContent = `Too many attempts. Wait ${Math.ceil((lockoutUntil - now) / 1000)}s.`;
    errEl.style.display = 'block';
    return;
  }

  const enteredPin = pinInput.value;
  chrome.storage.local.get(['pin', 'pinHash', 'pinSalt'], async (res) => {
    const ok = await window.AppLockCrypto.verifyStoredPin(enteredPin, res);
    if (ok) {
      failedAttempts = 0;
      chrome.storage.local.set({ unlocked: true }, () => {
        const targetUrl = new URLSearchParams(window.location.search).get('target');
        window.location.href = targetUrl || 'chrome://newtab';
      });
    } else {
      failedAttempts += 1;
      if (failedAttempts >= 5) {
        lockoutUntil = Date.now() + 15000;
        failedAttempts = 0;
        errEl.textContent = 'Too many attempts. Locked for 15s.';
      } else {
        errEl.textContent = 'Incorrect PIN!';
      }
      errEl.style.display = 'block';
      pinInput.value = '';
      pinInput.focus();
    }
  });
});

document.getElementById('pinInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('unlockBtn').click();
});
