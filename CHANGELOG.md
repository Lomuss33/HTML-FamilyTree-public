# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog 1.1](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

Privacy, security and open-source readiness.

### Added

- **Explicit `living` flag** on every person. A death date means deceased; the editor sets it when it saves, and
  `npm run migrate:living` adds it to older trees (dry run unless `--write`, verified backup first).
- **Privacy notice and consent for guest suggestions**, in Croatian, English and German: what the data is for, that it
  is stored in the EU (AWS Stockholm) and deleted after 90 days, a contact for access and early deletion, and a
  reminder not to send sensitive details about living relatives. Nothing is sent without ticking the consent box.
- `api/tools/erase-suggestions.mjs` to delete one suggestion (an erasure request) or all of them.
- `npm run check:hygiene` and a CI leak-check job: tracked secrets, archives, backups or private files fail the build.
- `npm run export:public` stages a clean public template edition of the engine (fictional demo data, demo password
  `family-tree-demo`, no history) for a separate public repository. Re-exports read the target's GitHub remote and keep
  an unchanged demo file, so they produce minimal diffs.
- **Home server hosting**, free on your own hardware: `server/family-server.mjs` serves the released site and stores
  guest suggestions as private files (90-day auto-delete, no access logs, no IP addresses), published with Tailscale
  Funnel; reviewing works over your tailnet with an administrator key. Proxmox container scripts in `deploy/proxmox/`,
  one-command `npm run deploy:home`, and `docs/home-server.md`. Global limits of 30 accepted suggestions and 200
  attempts per hour; wrong access codes cannot use up the relatives' quota.
- License: GNU AGPL v3 or later, with full third-party notices that also ship with the site.

### Changed

- **Living people are never published.** The public catalog is now empty and the whole app works behind the password.
  Only people marked deceased can be opted in, one at a time; the validator and the generator both enforce it.
- Encryption uses PBKDF2-SHA-256 with 600,000 iterations (was 250,000). Older trees still open and are upgraded on
  the next save or password rotation.
- Guest suggestions are kept for 90 days (was 365), and the API requires the consent flag.
- The Content Security Policy lets the page connect only to itself and the configured suggestion and sign-in services
  (was any HTTPS address).

- The styles are redesigned from the ground up. Each one now restyles the whole app, not just its colours.
  - **Vintage** is an heirloom album: EB Garamond throughout with old-style figures, ivory and ink with bordeaux by
    day and brass at night, square corners and fine rules, round cameo portraits, and paper tree cards.
  - **Vaporwave** is soft pastel synth: Space Grotesk, lavender and violet, sections as rounded floating cards,
    switches with a raised thumb, gradient portraits, a frosted menu bar, and gradient-edged tree cards on a dot grid.
  - The style picker in Ja previews each style's font, cards and colours.
- On a phone, the light/dark switch in Vaporwave stacks its icons above the words so all three fit.

### Removed

- The `enable:all-anchors` bulk-publication command.
- The tracked `data/family.enc.json.pre-recovery.bak`.
- The unversioned legacy text format of the suggestions API.
- The decorations from 2.1.0: the gold foil, lattice, wax seal, striped sun, neon grid floor and sunset gradients.
- The Fraunces and Righteous fonts, replaced by EB Garamond and Space Grotesk.

## [2.1.0] – 2026-12-08

Styles: the app can now look three very different ways, each in light and dark.

### Added

- **Two separate display choices in Ja.**
  - **Svijetlo ili tamno** (Light or dark) is Light, Dark or Auto, which follows the device live. Each option has an
    icon.
  - **Stil** (Style) is one of three looks, and each comes in a light and a dark version.
- **Vivid**, the default: pure white or OLED black with strong colours. Its signature is a spectrum stripe in the five
  tab colours under page titles. Your first name in the greeting shows in your own "you" pink.
- **Vintage**, royal and traditional European, with colours taken from heraldry: crimson, royal blue, emerald, purple and
  gold.
  - Light is ivory with navy ink and crimson accents. Dark is midnight-blue velvet with ivory text, gold accents and
    titles in gold foil.
  - Fraunces serif headings, with section heads engraved in spaced capitals.
  - Jewel-tone initials with a gold ring, and gilt-framed tree cards. "Ti" is a wax seal.
  - A gold double rule under page titles, a gold bar under the chosen option, and a gold diamond lattice behind the
    tree.
  - A formal greeting that changes with the time of day ("Dobro jutro", "Dobar dan", "Dobra večer").
- **Vaporwave**, 1986: pastel pink by day, deep purple neon by night.
  - Righteous display titles in a slowly drifting sunset gradient.
  - A striped synthwave sun behind the greeting, with a glass search bar in front of it.
  - Behind the tree, a neon grid floor runs to a sun on the horizon.
  - Sunset-filled choices, a glowing current tab and neon initials.
- **Style picker** with a miniature of the app in each style (as it looks right now): the title type, the ornament, two
  person cards and the colours.
- **Personal touches.** Switching style greets you by name ("Luka, dobro došli na dvor."), and the new look cross-fades
  in where the browser supports it. Text selection, the caret, checkboxes and scrollbars take the style's colours.
  Choices give a small press when tapped.

### Changed

- The browser bar takes each style's own background, light or dark, and follows the device in Auto.
- Service worker cache `family-tree-v26`, which adds the Fraunces and Righteous fonts.

## [2.0.0] – 2026-12-07

The phone-first family viewer. The site is now an app for the whole family. Previously it was a chart with an editor.
The encrypted data format and the maintenance commands are unchanged.

### Added

- **Viewer shell** with five areas: Početna, Stablo, Osobe, Traži and Ja. There is a bottom tab bar on phones and a
  slim rail on desktops. Croatian is the default language, with English and German, and counts are plural-aware.
- **Home dashboard**: coming birthdays, name days (*imendani*), wedding and memorial anniversaries, "Danas u
  obitelji", graves to visit for Svi sveti, close family, "meet a relative" with the relation chain, and fun family
  facts. Sections fold into rows, and the desktop shows them as a two-column dashboard.
- **Family calendar export** (`.ics`) for birthdays, name days and anniversaries.
- **Person card**:
  - Phones show a short card with name, relation, age and tappable family counts that highlight people in the tree.
    Swipes move between relatives and pulling up opens the full profile.
  - The full profile is organised in tabs. Viewers see only the fields that are filled in.
- **Kinship engine** with culture-specific Croatian (Herzegovina-style) words such as *stric*, *ujak*, *tetak*,
  *strina*, *šurjak*, *jetrva*, *pašanac* and *stričević*. It shows the "how are we related" path.
- **Tree**:
  - Direction-based relation colours, drawn as touching colour lanes with no overlaps.
  - A generation strip with years and tap-to-frame. A focus fade and an unmistakable selected person.
  - Smart zoom based on readable name size.
- **Tree views**:
  - One-tap presets: Obitelj, Preci, Potomci, Rođaci, Svi. Family side (father's or mother's), generations up and
    down, branches, and a "customize" popover.
  - The tree band adapts its controls to screen width.
- **In-tree finder**, a back history, and keyboard shortcuts: `/` finds, `1`–`5` switch views, arrows walk the
  family, Backspace goes back.
- **Osobe page** with five views (kinship, surnames, generations, birthdays and places), a live filter, a sticky
  "jump to" index, tinted groups in columns, and "show in tree" for any group.
- **Search** that ignores accents and treats `đ` as `dj` or `d`. It covers maiden names, nicknames, places, years,
  jobs and story text, and explains why each result matched.
- **Couples**: status (married, engaged, partners, divorced), wedding date and place.
- **Editing in place** on the long card with undo and a save bar. A **change history** with restore, protected by the
  family password.
- **Printing**: an A3 wall tree and an A4 family book, both also as PDF.
- **Installable offline app** (PWA) with a network-first service worker that caches the encrypted tree.
- **"Remember this device"** for 30 days, and a **"Tko gleda?"** switch for shared devices.
- **Help centre**, a tree colour key, newcomer tips and a first-steps guide. All of them can be turned off.
- **Display settings**: text size, OLED black or pure white theme, and language.
- **Opt-in HTTPS listeners** for the local editor on your Tailscale tailnet (`--tailnet`) and your home network
  (`--lan`).
- **Clickable UI prototype** with a fictional family, used for design reviews (`npm run prototype`).

### Changed

- **New visual language**: OLED black and pure white surfaces with vivid colours that carry meaning.
  - "Seamless" bands where every control is a full-height cell joined by hairlines.
  - Colour runs as a bottom bar, and the selected option fills its cell.
  - See [docs/design-system.md](docs/design-system.md).
- **One typeface and one icon set**: self-hosted Nunito and Lucide icons.
- **Layout**: pages use the full width with container queries. On desktop the person panel opens only when needed,
  outside the tree.
- **Tree cards** are compact, with full-height photos. The selected person's parents, partner and children are shown
  in colour.
- The family tree was repaired and re-encrypted, and the publication receipt was recorded.
- The browser smoke tests lock from the desktop rail, which is where Lock lives now.

### Fixed

- No flash of the wrong language, theme or lock screen on first load.
- The keyboard and typing caret appear only where typing happens.
- Swiping through siblings works when birthdays are unknown.
- Only the true extra copy of a person who appears twice is marked. The "everyone" map stays stable.
- At laptop widths with the person panel open, the tree band no longer covers **Edit**, **Save** and **Discard**.
  The finder gives way first.
- The first-visit tree tip no longer covers the card being edited.
- **Lock** in the desktop rail is disabled while a save is running, like the tree band's Lock.

### Security

- The service worker caches only same-origin GET requests and never API calls. The family data stays encrypted in
  the cache.
- Remembered passwords are encrypted under a non-extractable AES-GCM key that never leaves the browser's IndexedDB.

## [1.1.0] – 2026-10-15

The stabilised personal edition.

### Added

- A local editor server that serves only the approved site files and requires a process token, an exact
  Origin/Host and a current snapshot for writes.
- Verified save transactions that replace all five family artifacts together, with operation receipts and "Check
  save" after a lost response.
- Encrypted backups, restore (including isolated rehearsals), password rotation, and automatic recovery from
  interrupted operations.
- A reviewed public anchor catalog and a release receipt (`config/publication.json`) checked by the publish
  workflow.
- CI on Windows and Ubuntu with Node 22 and 24, plus a Playwright smoke suite.

## Earlier history

- **2026-08-21**: guest suggestions (text and visual) with an authenticated administrator review, backed by an AWS API.
- **2026-03-10**: the tree is published only as an AES-GCM encrypted payload and decrypted in the browser.
- **2026-02-25**: first version, built on [family-chart](https://github.com/donatso/family-chart) by donatso.
