# Chrome App Lock (Manifest V3)

Security-hardened **Chrome Manifest V3** browser lock extension protecting active tabs, `chrome://` URLs, and minimized/unfocused sessions with **PBKDF2-SHA256** salted PIN authentication.

## Security & Features

- **Zero Plaintext PIN Storage (`crypto.js`):** Derives 256-bit hashes with 100,000 PBKDF2-SHA256 iterations and random 128-bit salts verified in constant time.
- **Persistent MV3 Enforcement (`background.js`):** Reads lock state directly from `chrome.storage.local` across service-worker idle restarts, automatically locking on focus loss (`WINDOW_ID_NONE`) and guarding new tabs/`chrome://` navigations.
- **Tamper-Resistant Lock Overlay (`content.js`):** Renders inside a `closed` Shadow DOM on the top frame with a `MutationObserver` re-attachment guard and 15-second rate-limit cooldown after 5 failed attempts.

## Install Locally

1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select this folder.
3. Click the extension toolbar icon to configure your PIN.
