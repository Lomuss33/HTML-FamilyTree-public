# Architecture

This document covers how the site runs in the browser, how the maintainer's computer saves and prepares data, and how
a release reaches GitHub Pages. For the visual language, see [design-system.md](design-system.md). For the data rules,
see [family-data-invariants.md](family-data-invariants.md).

## Principles

- **Static site, no server-side logic.** The published site is HTML, CSS, ES modules and one encrypted JSON file.
- **No runtime dependencies, no bundler.** Browser modules load as they are written. Third-party code (family-chart and
  d3) is vendored in `assets/vendor/`.
- **Plaintext exists in two places only:** the maintainer's `private/` folder, and the memory of an unlocked browser
  tab.
- **Pure model, thin views.** Family logic (kinship, dates, search) lives in one DOM-free module. The views only render
  it.

## Runtime (browser)

```mermaid
flowchart TB
  boot["boot.js<br/>language, theme, text size before first paint"] --> app
  app["app.js<br/>unlock · decrypt · chart · tree band · editing"] -->|nodes| shell
  app --> chart["vendor/family-chart + d3<br/>layout engine (patched)"]
  app --> tv["viewer/tree-view.js<br/>which people the tree shows"]
  shell["viewer/shell.js<br/>views · person card · settings"] --> model["viewer/family-model.js<br/>model · kinship · dates · search"]
  shell --> i18n["viewer/i18n.js<br/>hr · en · de, plurals, dates"]
  shell --> print["viewer/print.js<br/>A3 wall tree · A4 book"]
  shell --> mem["viewer/device-memory.js<br/>remember this device"]
  app --> editor["editor/*<br/>local save API, card drafts"]
  app --> sugg["suggestions/*, admin/*<br/>optional guest suggestions and review"]
```

| Module | Responsibility |
| --- | --- |
| `assets/boot.js` | A blocking script in `<head>`. It applies the saved language, theme and text size, and shows a quiet loading screen when the device remembers the password, so nothing flashes. |
| `assets/app.js` | The lock screen and decryption, the family-chart instance, the tree band (views, steppers, finder), relation colours and kin lines, the generation strip, highlighting and framing, and inline editing and saving through the local API. |
| `assets/viewer/shell.js` | Navigation (Početna, Stablo, Osobe, Traži, Ja), the home dashboard, search, the people page, the person card (a bottom sheet on phones, a side panel on desktop), settings, help and toasts. It receives the nodes through `setNodes()` and calls back into `app.js` through `onHighlight`, `onShowInTree`, `onEnterTree` and similar hooks. |
| `assets/viewer/family-model.js` | Builds the model from the nodes (`byId`, `siblings`, `parentsOrdered`, generations). Also covers kinship (`relationship` returns the key, the localised label, the side and the path), unions, upcoming birthdays and events, name days, calendar data, and accent-insensitive `searchPeople`. It never touches the DOM. |
| `assets/viewer/tree-view.js` | Plans what the chart shows: either the hourglass around one person, or a forest of top ancestors under an invisible ghost root for wider views. It also marks duplicate copies. |
| `assets/viewer/i18n.js` | The `t()` lookup with `{n:one\|few\|many}` plurals, `parseDate` (`YYYY`, `YYYY-MM-DD`, `DD.MM.YYYY`, `~YYYY`), `formatDate` and `translateDom()`. |
| `assets/viewer/card-format.js` | `escapeHtml`, the safe avatar URL check, and the chart card HTML. |
| `assets/viewer/device-memory.js` | "Remember this device": an AES-GCM key that cannot be exported, stored in IndexedDB, which encrypts the password for 30 days. |
| `assets/viewer/print.js` | Builds the print view for the browser's print dialog. "Save as PDF" works too. |
| `assets/editor/` | The client for the local server API, and the handling of half-typed card drafts. |
| `assets/suggestions/`, `assets/admin/` | Optional guest suggestions (text and visual) and the authenticated administrator review. |
| `sw.js` | A network-first service worker for the app shell and the encrypted file. It handles same-origin GET requests only, never `/api/`. |

### Data model

Each person is one node:

```json
{
  "id": "stable-id",
  "data": { "first name": "…", "last name": "…", "gender": "M|F", "birthday": "1958-06-24", "birth place": "…",
            "maiden name": "…", "death date": "…", "union status__ref__<partner id>": "married" },
  "rels": { "parents": ["…"], "children": ["…"], "spouses": ["…"] }
}
```

- A couple's fields (status, date, place) are stored on both partners as `<field>__ref__<partner id>`.
- Relationships are reciprocal. A person has at most two parents, and there are no ancestry cycles. See
  [family-data-invariants.md](family-data-invariants.md).
- `createFamilyModel(nodes)` adds `given`, `surname` and `gender`, and assigns generations (the oldest is 1) by walking
  parent `−1`, child `+1` and spouse `0` within each connected family.

### Unlock flow

1. The lock screen reads the password. If the device remembers it, `device-memory.js` decrypts the stored copy.
2. `app.js` fetches `data/family.enc.json` and checks the envelope: version 1, PBKDF2, SHA-256, and between 100,000
   and 2,000,000 iterations.
3. It derives an AES-256-GCM key with Web Crypto and decrypts the payload. The nodes are kept in memory.
4. `shell.setNodes(nodes)` builds the model and renders the current view. The chart is created from the same nodes.
5. **Lock** or a refresh drops the decrypted data. Only the encrypted file remains in the cache.

## Maintainer computer

```mermaid
sequenceDiagram
  participant B as Browser (local editor)
  participant S as local-server.mjs
  participant W as family-workflow.mjs
  participant F as Files
  B->>S: Save (token, Origin/Host, snapshot, password)
  S->>W: prepare candidate
  W->>W: validate invariants, encrypt, decrypt-check in memory
  W->>F: transaction: backup old set, write 5 artifacts, receipt
  F-->>S: verified
  S-->>B: new snapshot
```

- **`scripts/local-server.mjs`** binds to loopback (`127.0.0.1:4173`) and serves only the approved site files. The
  `--tailnet` and `--lan` flags add HTTPS listeners on port 4443, with strict Host and Origin checks.
- **`scripts/lib/family-workflow.mjs`** runs every change as one transaction across five artifacts:
  - the private source
  - the encrypted tree
  - the public catalog
  - the backend allowlist
  - the backend revision
- **`scripts/lib/file-transaction.mjs`** journals each operation. If an operation is interrupted, the next start
  either restores the verified old set or abandons the unfinished one.
- **Maintenance commands** (`prepare`, `backup`, `restore`, `recover`, `migrate`) live in `scripts/`. On Windows,
  `scripts/family-maintenance.ps1` prompts for passwords so they never land in the shell history.

## Build and release

```mermaid
flowchart LR
  src[Repository] -->|build-site.mjs| dist["dist/<br/>exact public file set"]
  dist -->|validate-public-build.mjs| ok{manifest OK}
  ok -->|release:prepare<br/>decrypt-check with password| receipt["config/publication.json<br/>public build digest"]
  receipt --> ci["Actions: Publish personal edition"]
  ci -->|verify.yml + release:verify| pages[(GitHub Pages)]
```

- `npm run build` assembles `dist/` with LF line endings, so Windows and Linux produce the same digest.
- `npm run release:prepare` decrypts the production payload, compares it with the canonical source, and records only
  the digest of the public files.
- The publish workflow (`.github/workflows/pages.yml`) runs on `main` when started manually. It reuses `verify.yml`,
  rebuilds, checks the receipt, and uploads only `dist/`.

## Tests

| Suite | Command | Scope |
| --- | --- | --- |
| Node tests | `npm test` | Workflows, transactions, recovery, publication, the tailnet listener, suggestions API and security (`test/*.test.mjs`) |
| Validation | `npm run validate`, `validate:dist` | Public artifacts and the `dist/` manifest |
| Browser smoke tests | `npm run test:browser` | Unlock, unfinished-card Save and Lock, lost save responses, stale tabs, and phone width under a repository path (`test/browser/`) |

All fixtures are fictional. CI runs `verify` on Ubuntu and Windows with Node 22 and 24, plus the Chromium smoke suite.
