# Agent instructions

Before editing, read the [working agreement](https://github.com/MaudeCode/.github/blob/main/REPOSITORIES.md#working-agreement).

**Tracker.** Kanvil project XSHOP. Scope `site` covers the catalog, theme, pages, feeds, tests and hosting entry point. Scope `tooling` covers build, CI and documentation.

Keep product options, stock, cart, checkout and orders on Fourthwall. Use the pinned Xenon Design package for the visual system. Private previews, credentials and unpublished listings stay out of Git and production. Changing storefront availability, DNS, or deploying requires owner approval.

Run `pnpm install --frozen-lockfile`, then `pnpm check`. Enable pre-push checks with `git config core.hooksPath .githooks`. Read [testing](docs/testing.md) before changing tests.
