## What and why

<!-- The user-visible result in one or two sentences. Screenshots must use the fictional demo family. -->

## Checklist

- [ ] `npm run verify` passes
- [ ] `npm run test:browser` passes (needed for unlock, save, lock or editor changes)
- [ ] No real family data: no `private/` files, plaintext exports or real names in code, fixtures, screenshots or text
- [ ] No password or secret in code, config, CI, URLs or command lines
- [ ] New UI strings are added in **hr**, **en** and **de**
- [ ] UI checked at 390 px and 1440 px, in light and dark ([design system](../docs/design-system.md))
- [ ] `CACHE` in `sw.js` is bumped if app-shell files changed
- [ ] [CHANGELOG.md](../CHANGELOG.md) is updated under **Unreleased**
- [ ] Publishing impact considered (public catalog, release receipt, AWS backend revision)
