(function initCryptoHelper(globalObj) {
  const ITERATIONS = 100000;

  function toBase64(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function fromBase64(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function generateSaltB64() {
    const salt = new Uint8Array(16);
    crypto.getRandomValues(salt);
    return toBase64(salt);
  }

  async function derivePinHash(pin, saltB64) {
    const enc = new TextEncoder();
    const keyMat = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: fromBase64(saltB64), iterations: ITERATIONS, hash: 'SHA-256' },
      keyMat,
      256
    );
    return toBase64(new Uint8Array(bits));
  }

  function constantTimeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }

  async function verifyStoredPin(enteredPin, storageObj) {
    if (!enteredPin) return false;
    if (storageObj.pinHash && storageObj.pinSalt) {
      const derived = await derivePinHash(enteredPin, storageObj.pinSalt);
      return constantTimeEqual(derived, storageObj.pinHash);
    }
    return Boolean(storageObj.pin && constantTimeEqual(enteredPin, storageObj.pin));
  }

  globalObj.AppLockCrypto = { generateSaltB64, derivePinHash, verifyStoredPin };
})(typeof self !== 'undefined' ? self : window);
