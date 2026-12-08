// Administrator sign-in for the home server: the maintainer types the
// administrator key, which stays in this tab's sessionStorage only and is sent
// as a bearer token to the review API. That API is reachable only inside the
// maintainer's tailnet, so the key is a second lock, not the only one.
const KEY_SESSION = "family-tree-admin-key-v1";
const KEY_PATTERN = /^[A-Za-z0-9_-]{32,256}$/;

export function createKeyAuthClient({ readKey, sessionStore = globalThis.sessionStorage } = {}) {
  if (typeof readKey !== "function") throw new Error("An administrator key input is required.");
  if (!sessionStore || typeof sessionStore.getItem !== "function") throw new Error("Session storage is unavailable.");
  const stored = () => {
    try {
      const value = sessionStore.getItem(KEY_SESSION);
      return KEY_PATTERN.test(value ?? "") ? value : "";
    } catch { return ""; }
  };
  const clear = () => { try { sessionStore.removeItem(KEY_SESSION); } catch { /* nothing stored */ } };

  return {
    mode: "key",
    async completeRedirect() {
      return { handled: false, authenticated: Boolean(stored()) };
    },
    async beginLogin() {
      const key = String(readKey() ?? "").trim();
      if (!KEY_PATTERN.test(key)) throw new Error("Enter the administrator key from the home server setup.");
      sessionStore.setItem(KEY_SESSION, key);
    },
    beginLogout() {
      clear();
    },
    clearLocalSession() {
      clear();
    },
    getAccessToken() {
      return stored();
    },
    getSession() {
      return stored() ? Object.freeze({ authenticated: true, email: "Home server administrator" }) : null;
    }
  };
}
