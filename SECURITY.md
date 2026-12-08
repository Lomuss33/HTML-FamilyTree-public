# Security policy

## Supported versions

Only the latest release on `main` (currently **2.0.x**) receives fixes.

## Reporting a problem

Please **do not open a public issue** that contains details of a vulnerability or any family data.

- Use GitHub's private reporting where it is available: **Security → Report a vulnerability**.
- Otherwise, open an issue titled "Security contact" with no details, and the maintainer will arrange a private
  channel.

You can expect an acknowledgement within a week. Please allow time for a fix and a new release before disclosing.

## What is protected

| Asset | Protection |
| --- | --- |
| The family tree (names, dates, places, photos, relationships, notes) | One AES-256-GCM envelope (`data/family.enc.json`). The key is derived from the family password with PBKDF2-SHA-256 at 600,000 iterations (OWASP recommendation), and the browser decrypts it with Web Crypto. |
| The plaintext source | `private/family.json` exists only on the maintainer's computer. It is ignored by Git, never served by the local server, and rejected by validation. |
| Readable data in the browser | Kept in memory only. Lock or a refresh clears it. The service worker caches only the encrypted file. |
| "Remember this device" | The password is encrypted under a non-extractable AES-GCM key that stays in the browser's IndexedDB. It expires after 30 days and can be removed at any time in **Ja**. |
| Saving and editing | Only through the local server, which binds to loopback unless you opt in to `--tailnet` or `--lan`. Writes require the process token, an exact Origin and Host, JSON, a current snapshot and the family password. |
| Publication | The publish workflow re-verifies the build against the locally prepared receipt and uploads only `dist/`. |

## What is not protected

Be clear about the limits of a shared-password design:

- **Everyone who knows the password can read everything.** There are no per-person permissions. Treat the password like
  a house key.
- **Password strength is the main defence.** The encrypted file is public, so a weak password can be guessed offline.
  Use a long passphrase.
- **Rotation does not revoke old copies.** Anyone who saved an earlier encrypted file can still open it with the old
  password.
- **Metadata is visible.** The size of the encrypted file and the deliberately public catalog entries can be seen
  without the password.
- **Devices are trusted.** A compromised or shared device can capture the password or the data while it is unlocked.
- **`--tailnet` and `--lan`** let anyone on that network who knows the password save changes. Use them only on your
  own tailnet or home network.

## Hardening in place

- A strict Content Security Policy (`script-src 'self'`, `object-src 'none'`, `base-uri 'none'`).
- No third-party scripts, fonts or trackers. Everything is vendored and self-hosted.
- All family values are HTML-escaped before insertion. The vendored chart library carries
  [local escaping patches](docs/vendor-patches.md). Avatar URL schemes are restricted.
- The unlock code rejects encrypted envelopes with an unexpected format, KDF or iteration count.
- CI runs on every push and pull request to `main`, using fictional data only.

More detail: [privacy model](docs/privacy-model.md) and [maintainer guide](MAINTAINER.md).
