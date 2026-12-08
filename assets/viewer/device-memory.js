// "Remember this device": the family password is encrypted with a
// non-extractable AES-GCM key that lives only in this browser's IndexedDB.
// Script code on this origin can use the key but cannot export it. Anyone with
// access to this unlocked browser profile can open the tree until it expires
// or "Forget device" is used; that trade-off is the owner's explicit choice.
const DB = "family-device", STORE = "memory", RECORD = "password", DAYS = 30;

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function run(mode, action) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request?.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

export async function rememberPassword(password, days = DAYS) {
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(password));
  const expires = Date.now() + days * 86400000;
  await run("readwrite", store => store.put({ key, iv, ciphertext, expires }, RECORD));
  // Only the expiry (no secret): lets boot.js show a loading screen instead of the lock screen.
  try { localStorage.setItem("family-remembered-until", String(expires)); } catch { /* optional */ }
  return expires;
}
export async function recallPassword() {
  try {
    const record = await run("readonly", store => store.get(RECORD));
    if (!record) return null;
    if (!(record.expires > Date.now())) { await forgetDevice(); return null; }
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: record.iv }, record.key, record.ciphertext);
    try { localStorage.setItem("family-remembered-until", String(record.expires)); } catch { /* optional */ }
    return { password: new TextDecoder().decode(plain), expires: record.expires };
  } catch { return null; }
}
export async function rememberedUntil() {
  try { const record = await run("readonly", store => store.get(RECORD)); return record?.expires > Date.now() ? record.expires : null; }
  catch { return null; }
}
export async function forgetDevice() {
  try { localStorage.removeItem("family-remembered-until"); } catch { /* optional */ }
  try { await run("readwrite", store => store.delete(RECORD)); } catch { /* nothing to forget */ }
}
