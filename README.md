<div align="center">

<img src="assets/favicon.svg" width="76" alt="">

# Obiteljsko stablo

**A private family archive that feels like an app on every phone and computer.**<br>
The whole tree is encrypted. Nothing readable ever leaves the family's devices. There are no accounts and no tracking,
just one family password. Croatian first, with English and German.

[![Verify](https://github.com/Lomuss33/HTML-FamilyTree-public/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/Lomuss33/HTML-FamilyTree-public/actions/workflows/verify.yml)
![Node 22+](https://img.shields.io/badge/node-22%2B-339933?logo=node.js&logoColor=white)
![Runtime dependencies: 0](https://img.shields.io/badge/runtime%20dependencies-0-0a64ff)
![Languages: hr, en, de](https://img.shields.io/badge/languages-hr%20%C2%B7%20en%20%C2%B7%20de-ec1c6b)
![Encryption: AES-256-GCM](https://img.shields.io/badge/encryption-AES--256--GCM-7b3ff2)

[Changelog](CHANGELOG.md) · [Maintainer guide](MAINTAINER.md) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md)

</div>

<p align="center">
  <img src="docs/screenshots/desktop-tree.webp" width="100%" alt="Desktop: the family tree in colour, with a generation strip on the left and the selected person's card on the right">
</p>
<p align="center">
  <img src="docs/screenshots/desktop-people.webp" width="58%" alt="Desktop: the Osobe page grouping everyone by how they are related">
  <img src="docs/screenshots/phone-home.webp" width="16.5%" alt="Phone: home with coming birthdays and close family">
  <img src="docs/screenshots/phone-card.webp" width="16.5%" alt="Phone: the tree with a short person card">
</p>
<p align="center"><sub>Screenshots use a fictional demo family.</sub></p>

## Why

Family trees usually end up on a commercial platform, in a spreadsheet, or in one person's head. This project keeps
the tree in the family's hands:

- **For everyone, of every age.** The text is large, the colours carry meaning, and every screen is explained in one
  line. It works on old phones and wide desktop monitors alike.
- **Private by construction.** The published site is a static page plus one encrypted file. Decryption happens only in
  the visitor's browser.
- **Easy to keep alive.** One maintainer edits on their own computer. Every save is a verified transaction with
  backups and recovery. Relatives can suggest corrections.

## Features

### For the family

| | |
| --- | --- |
| **Početna** (home) | Coming birthdays, name days (*imendani*), wedding and memorial anniversaries, your close family, "meet a relative" and fun family facts. Export everything to your phone's calendar (`.ics`). |
| **Stablo** (tree) | A colour-coded tree: parents orange, partners purple, children green, siblings red. A generation strip and one-tap views (Obitelj, Preci, Potomci, Rođaci, Svi), with side and generation steppers, an in-tree finder and keyboard shortcuts (`/`, `1`–`5`, arrows, Backspace). |
| **Osobe** (people) | Everyone in five views: kinship, surnames (birth surnames too), generations relative to you, birthdays by month, and birthplaces. A live filter, a sticky "jump to" index, and any group can be marked in the tree. |
| **Traži** (search) | Ignores accents (`đ` = `dj` = `d`). Searches names, maiden names, nicknames, places, years, jobs and story text, and says why each result matched. |
| **Person card** | A short card with family counts on phones, or a full profile with tabs: family, personal, life, timeline, work, contact, story. "How are we related?" shows the path and uses precise Croatian kinship words (*stric*, *ujak*, *tetak*, *šurjak*, *jetrva*, *pašanac*…). |
| **Ja** (me) | Choose who you are, switch people on a shared device ("Tko gleda?"), and set the text size, light or dark mode (or auto), the style (Vivid, Vintage or Vaporwave), the language and tips. Install the app, remember the device for 30 days, or print an A3 wall tree or an A4 family book. |

The site installs as an app and works offline: a service worker caches the app shell and the encrypted tree.

### For the maintainer

- **Edit in place** on the long card, with undo. One page-level **Save** writes the whole draft as a single verified
  transaction.
- **Change history** with restore, protected by the family password.
- **Safe operations**: encrypted backups, restore rehearsals, password rotation and automatic recovery from
  interrupted saves.
- **Optional guest suggestions** (text and visual) with an administrator review. Run them for free on your own
  hardware with the [home server](docs/home-server.md) (Proxmox + Tailscale), or on the optional AWS API. Off by default.
- **Your own devices**: an opt-in HTTPS listener on your Tailscale tailnet (`--tailnet`) or your home network (`--lan`).

### Privacy by design

- The tree is one AES-256-GCM envelope, with the key derived by PBKDF2-SHA-256 (600,000 iterations; older envelopes still open and are upgraded on the next save). The browser
  decrypts it with Web Crypto.
- Readable data stays in memory only. **Lock** or a refresh clears it.
- "Remember this device" stores the password encrypted under a non-extractable key in IndexedDB. It expires after
  30 days.
- Everything is behind the password by default: the public catalog is empty. Every person carries an explicit
  `living` flag, and living people can never be published (the validator and the generator both refuse).
- A strict Content Security Policy is in place, and all third-party code is vendored. The page may connect only to
  itself and, when enabled, the configured suggestion API and sign-in origins. Photos are links you choose; their host
  sees the visitor's address, so host them somewhere you trust.
- Guest suggestions (optional) show a privacy notice in all three languages and need an explicit consent tick. They
  are stored only by the site's maintainer and deleted automatically after 90 days.
- CI fails if secrets, archives, backups or private family files are ever tracked (`npm run check:hygiene`).

Details: [privacy model](docs/privacy-model.md) and [security policy](SECURITY.md).

## Quick start

Requires **Node.js 22 or newer**. The browser code is plain ES modules: there is no bundler and no build step to
develop.

```bash
npm ci
npm run dev                      # editor and viewer on http://127.0.0.1:4173
npm run dev -- --tailnet         # also HTTPS on your tailnet, port 4443
npm run dev -- --tailnet --lan   # also HTTPS on this computer's home-network addresses
npm run preview:fictional        # a throwaway fictional family; never touches your tree
```

The real tree lives in the ignored `private/family.json`. A new fork starts from the fictional
`data/family.template.json` (see [New personal fork](MAINTAINER.md#new-personal-fork)). In the public template
edition, `data/family.enc.json` holds only that fictional family, encrypted with the demo password
`family-tree-demo`, so the site works right after cloning.

> [!IMPORTANT]
> Never put the family password in Git, GitHub Actions, a URL or a command argument. The maintenance scripts prompt
> for it, or read `FAMILY_TREE_PASSWORD` for a single local command.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Local editor server (loopback; `--tailnet` and `--lan` are opt-in) |
| `npm run verify` | Everything CI runs: syntax, unit and API tests, validation, build and `dist/` check |
| `npm test` | Node test suite (`test/*.test.mjs`) |
| `npm run test:browser` | Playwright smoke tests on a fictional server (port 4175) |
| `npm run build` / `build:production` | Assemble the exact public file set in `dist/` |
| `npm run prepare` | Re-encrypt and regenerate all public artifacts from `private/family.json` |
| `npm run migrate:living` | Add the required `living` flag to an older tree (dry run unless `--write`) |
| `npm run check:hygiene` | Fail on tracked secrets, archives, backups or private files (also a CI job) |
| `npm run export:public` | Stage a clean public template copy of the engine, with no private data or history |
| `npm run backup` / `restore` / `recover` | Encrypted backups, restores and recovery from interrupted operations |
| `npm run release:prepare` | Decrypt-check the production build and write the publication receipt |
| `npm run release:verify` | Check that `dist/` matches the receipt (used by the publish workflow) |

## How it fits together

```mermaid
flowchart LR
  subgraph M["Maintainer computer"]
    P["private/family.json<br/>(plaintext, ignored)"] -->|prepare / Save| E["data/family.enc.json<br/>(AES-256-GCM)"]
    P --> C["public catalog<br/>(reviewed labels only)"]
  end
  E --> S[("Static hosting<br/>GitHub Pages")]
  C --> S
  S --> B["Browser"]
  B -->|password, Web Crypto| M["Family model<br/>in memory only"]
  M --> V["Viewer: home · tree · people · search · me"]
```

| Path | Purpose |
| --- | --- |
| `index.html`, `assets/app.js` | Unlock, decryption, the chart and its tree band, editing |
| `assets/viewer/` | The viewer shell, family model and kinship, tree-view planner, i18n, printing |
| `assets/vendor/` | Patched [family-chart](https://github.com/donatso/family-chart) 0.9 and d3 7.9 |
| `scripts/` | Local server, save transactions, encryption, build, release and maintenance commands |
| `server/`, `deploy/` | Home server for the site and suggestions, and its Proxmox container scripts |
| `api/` | Suggestion handlers (shared by the home server) and the optional AWS stack (`template.yaml`) |
| `data/` | The encrypted tree, the public catalog and fictional starter data |
| `private/` | The plaintext source, backups, transactions and TLS keys. **Ignored, never served.** |
| `test/` | Node tests, fixtures (fictional only) and the Playwright suite |

Read [docs/architecture.md](docs/architecture.md) for the runtime and data flow, and
[docs/design-system.md](docs/design-system.md) for the visual language.

## Publishing

1. Save or prepare the tree locally, then run `npm run verify`.
2. Run `.\scripts\family-maintenance.ps1 release:prepare` (or `npm run release:prepare` with the password supplied
   locally). It writes `config/publication.json`, which holds only the public build digest.
3. Commit the encrypted, catalog, backend and config changes together with the receipt.
4. Publish through **Actions → Publish personal edition** on `main`. It re-verifies the release and uploads only
   `dist/`.

> [!WARNING]
> Set **Settings → Pages → Source** to **GitHub Actions**. With "Deploy from a branch", every push to `main` publishes
> the repository root directly, which skips the manifest and receipt checks.

Full procedure, password rotation, restore and recovery: [MAINTAINER.md](MAINTAINER.md).

## Documentation

| Document | Topic |
| --- | --- |
| [MAINTAINER.md](MAINTAINER.md) | Daily use, devices, password rotation, backups, recovery, publishing |
| [CHANGELOG.md](CHANGELOG.md) | What changed in each release |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Workflow, commit style, code, translation and design rules |
| [SECURITY.md](SECURITY.md) | Threat model, what is protected and how to report a problem |
| [docs/architecture.md](docs/architecture.md) | Modules, data model, unlock, save and release flow |
| [docs/design-system.md](docs/design-system.md) | Colours, tokens, seamless cells, layout and icons |
| [docs/privacy-model.md](docs/privacy-model.md) | Public anchors and the shared-password boundary |
| [docs/admin-review.md](docs/admin-review.md) · [docs/suggestions-api.md](docs/suggestions-api.md) · [docs/visual-suggestions.md](docs/visual-suggestions.md) | Guest suggestions and review |
| [docs/family-data-invariants.md](docs/family-data-invariants.md) | Rules every saved tree must satisfy |
| [docs/vendor-patches.md](docs/vendor-patches.md) | Local security patches in the chart library |

## Credits

- [family-chart](https://github.com/donatso/family-chart) by donatso (MIT) for the layout and editor engine, vendored
  with [local patches](docs/vendor-patches.md)
- [d3](https://d3js.org) (ISC)
- [Lucide](https://lucide.dev) icons (ISC)
- [Nunito](https://fonts.google.com/specimen/Nunito) typeface (SIL Open Font License 1.1), self-hosted
- [EB Garamond](https://fonts.google.com/specimen/EB+Garamond) typeface (SIL Open Font License 1.1), self-hosted, for the Vintage style
- [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk) typeface (SIL Open Font License 1.1), self-hosted, for the Vaporwave style

Full notices: [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md). They also ship with the site in
`assets/vendor/THIRD_PARTY_LICENSES.txt`.

## License

Copyright (C) 2026 the project's contributors.

This program is free software: you can redistribute it and/or modify it under the terms of the
[GNU Affero General Public License](LICENSE) as published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version. If you run a modified version for others over a network, you must offer
them its source code. Third-party components keep their own licenses (see above).

Family data is not part of the software: your tree, photos and notes belong to your family and are never covered by
this license.
