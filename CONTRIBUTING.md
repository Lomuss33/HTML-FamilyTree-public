# Contributing

This is a personal family archive with a single maintainer. The guidelines below keep it safe and consistent, whether a
change comes from the maintainer, a relative, or an AI coding agent.

## Ground rules: privacy first

1. **Real family data never enters Git.** `private/` and any plaintext export (`*.private.json`, downloaded drafts)
   stay local. Validation rejects them even if they are force-added.
2. **The password never appears in Git, GitHub Actions, a URL or a command argument.** Use the password prompt of
   `scripts/family-maintenance.ps1`, or set `FAMILY_TREE_PASSWORD` for a single local command. When a script needs a
   file, write it with `umask 077` and delete it afterwards.
3. **Fixtures, screenshots and documents use fictional people only.** Use `npm run preview:fictional` or the test
   helpers in `test/helpers/` to get a demo family.
4. **Tooling prints codes and counts, not names**, when it reports on real data.
5. **Nothing becomes public by accident.** Public labels go through the reviewed catalog
   ([privacy model](docs/privacy-model.md)). Living people are never published; the validator and generator refuse it.

## Setup

```bash
npm ci                         # Node.js 22 or newer
npm run dev                    # http://127.0.0.1:4173
npm run preview:fictional      # isolated fictional family
npx playwright install chromium   # once, for the browser suite
```

## Workflow

- Branch from `main` (`feat/…`, `fix/…`, `docs/…`). Small, focused commits.
- Write commit messages in the [Conventional Commits](https://www.conventionalcommits.org/) style already used in the
  history. Describe the user-visible result, for example
  `feat: rebuilt Osobe page: five views, live filter, jump strip…`.

  | Type | Use for |
  | --- | --- |
  | `feat` | New behaviour people can see or use |
  | `fix` | A bug fix |
  | `style` | Visual-only changes |
  | `docs` | Documentation |
  | `test` | Tests |
  | `chore` | Tooling and housekeeping |
  | `release` | Re-encryption and publication receipts |

- Before every commit, run `npm run verify`. It runs the same checks as CI: syntax, unit and API tests, validation,
  build and the `dist/` check.
- For changes to unlocking, saving, locking or the editor, also run `npm run test:browser`.
- Record user-visible changes under **Unreleased** in [CHANGELOG.md](CHANGELOG.md).
- `main` must stay releasable. Publishing is a separate, deliberate step (see [MAINTAINER.md](MAINTAINER.md)).

## Code

- **Plain ES modules, no runtime dependencies, no bundler.** Browser code loads as-is. New third-party code is
  vendored and listed under Credits in the README.
- **Escape everything that reaches HTML.** Use `escapeHtml` from `assets/viewer/card-format.js` (imported as `esc`)
  for every value that comes from family data. Avatar URLs go through `safeAvatarUrl`.
- **Keep the Content Security Policy in `index.html` strict.** No inline scripts and no third-party origins.
- **When an app-shell file changes, bump `CACHE` in `sw.js`** so installed apps update.
- **Keep the vendored chart patches** when updating family-chart ([vendor patches](docs/vendor-patches.md)).
- **Keep the family model pure.** Kinship, dates and search live in `assets/viewer/family-model.js` and must not touch
  the DOM.

## Translations

Every visible string goes through `t(key, vars)` from `assets/viewer/i18n.js`:

- Add each new key to all three languages: **hr** (default), **en** and **de**.
- Plurals use `{n:one|few|many}`, for example `"{n} {n:osoba|osobe|osoba}"`.
- Static markup uses `data-i18n`, `data-i18n-ph` (placeholder) or `data-i18n-label` (aria-label and title).
- Kinship words depend on gender. When the gender is unknown, both forms are shown (`brat/sestra`).

## Design

Read [docs/design-system.md](docs/design-system.md) before changing the UI. In short:

- Use the tokens (`--c-*`, `--rel-*`, `--gen-*`, `--ink`, `--bg`, `--line`, `--press`, `--cell-h`, `--gutter`). Do not
  hard-code colours.
- Controls are full-height cells joined by hairlines. Colour is a bottom bar, and the selected option fills its cell.
  No pills, no boxes, no extra padding.
- Designs must work for every age: large readable text, at least 44 px touch targets, and one-line tips for newcomers.
- Check at least 390 px (phone) and 1440 px (desktop), in both the light and the dark theme.

## Pull requests

The [pull request template](.github/pull_request_template.md) holds the checklist. CI runs `verify` on Windows and
Ubuntu with Node 22 and 24, plus the Playwright suite.
