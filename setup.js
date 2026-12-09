document.addEventListener('DOMContentLoaded', () => {
  const saveBtn = document.getElementById('saveBtn');
  const newPinInput = document.getElementById('newPin');
  const statusDiv = document.getElementById('status');
  const lockBtn = document.getElementById('lockBtn');
  const clearBtn = document.getElementById('clearBtn');

  chrome.storage.local.get(['pin', 'pinHash', 'pinSalt'], (res) => {
    const hasPin = Boolean((res.pinHash && res.pinSalt) || res.pin);
    if (hasPin) {
      statusDiv.textContent = 'PIN protection is active.';
      statusDiv.style.color = '#94a3b8';
      saveBtn.textContent = 'Update PIN';
      lockBtn.style.display = 'block';
      if (clearBtn) clearBtn.style.display = 'block';
    }
  });

  saveBtn.addEventListener('click', async () => {
    const newPin = newPinInput.value.trim();
    if (newPin.length < 4) {
      statusDiv.textContent = 'PIN must be at least 4 characters.';
      statusDiv.style.color = '#f87171';
      return;
    }
    const pinSalt = window.AppLockCrypto.generateSaltB64();
    const pinHash = await window.AppLockCrypto.derivePinHash(newPin, pinSalt);
    chrome.storage.local.remove(['pin'], () => {
      chrome.storage.local.set({ pinHash, pinSalt, unlocked: false }, () => {
        statusDiv.textContent = 'Encrypted PIN saved & browser locked.';
        statusDiv.style.color = '#4ade80';
        setTimeout(() => window.close(), 1100);
      });
    });
  });

  lockBtn.addEventListener('click', () => {
    chrome.storage.local.set({ unlocked: false }, () => {
      statusDiv.textContent = 'Browser locked.';
      statusDiv.style.color = '#4ade80';
      setTimeout(() => window.close(), 700);
    });
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      chrome.storage.local.remove(['pin', 'pinHash', 'pinSalt'], () => {
        chrome.storage.local.set({ unlocked: true }, () => {
          statusDiv.textContent = 'PIN protection removed.';
          statusDiv.style.color = '#fbbf24';
          lockBtn.style.display = 'none';
          clearBtn.style.display = 'none';
          saveBtn.textContent = 'Set PIN';
        });
      });
    });
  }
});
