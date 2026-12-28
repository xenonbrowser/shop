# Agent instructions

Before editing, read the [working agreement](https://github.com/MaudeCode/.github/blob/main/REPOSITORIES.md#working-agreement).

**Tracker.** Kanvil project XSHOP. Scope `site` covers the catalog, theme, pages, feeds, tests and hosting entry point. Scope `tooling` covers build, CI and documentation.

Keep product options, stock, cart, checkout and orders on Fourthwall. Use the pinned Xenon Design package for the visual system. Private previews, credentials and unpublished listings stay out of Git and production. Changing storefront availability, DNS, or deploying requires owner approval.

Run `pnpm install --frozen-lockfile`, `pnpm browsers:install`, then `pnpm check`. Enable pre-push checks with `git config core.hooksPath .githooks`. Read [testing](docs/testing.md) before changing tests.

The owner has approved adding needed packages while this shop is greenfield. Check the current stack in [CONTRIBUTING.md](CONTRIBUTING.md#package-boundaries) first. Pin direct dependencies, keep tooling development-only, update the lockfile and measure any change to the client bundle. This approval covers packages only.

## Before changing the shop

Read [the component map and recipes](CONTRIBUTING.md). Run `pnpm dev:demo` for the interactive storefront, including filters, product pages, saved items and the photo viewer. It uses local sample data. `pnpm dev` exercises the hosted entry and starts closed. Never use a private export as a development prerequisite.

1. Find the nearest renderer in [src/components](src/components) and its existing callers. Extend that component first. Keep buttons, icons, accessible labels, pickers and escaping in [ui.ts](src/components/ui.ts). Use the Xenon Design controls and tokens. Give an icon action a title and an accessible name.
2. Put feed normalization in [catalog.ts](src/catalog.ts), selection and sorting in [filters.ts](src/filters.ts), and the product contract in [products.ts](src/products.ts). Keep browser code in [src/client](src/client) for local interaction. Use the existing navigation and gesture handlers. Preserve meaningful URLs, native link behavior, Back, focus and reduced motion.
3. Never put a fixture switch in [the Vercel entry](api/shop.ts). No admin secrets, order processing or real private products in source, screenshots, logs or test fixtures. Keep generated vendor files out of edits.
4. Extend the owning test when behavior changes. Run `pnpm check`. For UI, follow the [browser checks](docs/testing.md#browser-checks) and report the screens and states you inspected. A passing source audit alone cannot establish usability.
