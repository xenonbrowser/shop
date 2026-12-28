# Testing

Run `pnpm check` for lint, formatting, types, Xenon Design source audit, tests and theme generation. Run a single failed test with `pnpm exec vitest run tests/shop.test.ts -t 'name'`.

Use the feed fixture in the catalog tests to exercise the same input contract as the public collection feed. Use synthetic handles, images and amounts. Keep remote services, personal browser profiles, accounts and real cart state out of tests. Await the full response before asserting. Use the shared test rules with an empty baseline and the 30 second duration budget.

[Hosted tests](../tests/shop.test.ts) own public feed validation, escaping, the closed state and Fourthwall handoff. [Preview tests](../tests/preview.test.ts) own synthetic availability, query fragments and direct product routes. Run a focused case with `pnpm exec vitest run tests/preview.test.ts -t 'opens a photo link'`.

The pre-push hook runs the checks selected by [CI routing](../.github/ci-suites.json). CI runs `pnpm check` for storefront changes. The design audit scans source and public files, allowing the generated package under `vendor/xenon-design`. Oxlint checks browser module globals. Strict TypeScript checks server, tooling and test code.

## Vercel previews

The protected Preview build needs `SHOP_PREVIEW_CATALOG`. Keep the snapshot out of local development and CI. [Image tests](../tests/review.test.ts) supply generated images through a mock CDN. The build writes web assets to `dist/site` and the function-only catalog to `dist/review.json`. Run `VERCEL_ENV=production pnpm build:vercel` locally to verify the same directory contains only public assets. The browser suite exercises the shared renderer locally. The endpoint tests check that direct requests to the preview function return 404 outside Vercel Preview. On the PR, confirm the Vercel deployment matches the commit, then open a product and apply a filter. Verify the product photos match Fourthwall, including the thumbnail strip and full-resolution view. Never copy private product data or share links into test output or a PR.

## Browser checks

Install the pinned Playwright browsers once with `pnpm browsers:install`. On Linux runners use `pnpm run browsers:install --with-deps`. CI runs [the browser suite](../tests/browser.test.ts) as part of the storefront job in `pnpm check`. Either engine failing blocks CI Gate. Run just the browser suite with `pnpm test:browser`. Select a single failed scenario with its engine and name, for example `pnpm test:browser -t 'webkit storefront reuses a search count'`.

[The browser fixture](../tests/browser.test-support.ts) builds the Vite client, starts the same local server as the demo on disposable ports and unsets the launch flag. Each scenario gets a clean browser context. Unexpected external requests, page errors, HTTP failures and horizontal overflow fail the check. No running development server or Fourthwall login is required.

Chromium and WebKit exercise navigation, filtering, gallery and saved-item behavior. Native drag gestures use Chromium's touch protocol. For visual changes, use `pnpm dev:demo` to inspect the following states as well.

1. Filter by two types, sort by price, choose a size, remove one chip, search for a missing product and clear filters.
2. Open the Ink pullover, select M, choose Back and switch to Zip. The back view moves from the second photo to the third, M is unavailable and L shows the size-specific price.
3. Swipe in both directions, scroll vertically from the image, enlarge it and dismiss with Escape. One browser Back returns to the same catalog position.
4. Save two items, reload and compare prices for M. Remove one and open the other. Check the same direct route in a fresh tab.
5. With `pnpm dev` and no launch flag, confirm the root stays closed even with a product query. The demo client and sample assets must not be served.

Check desktop and the following mobile CSS sizes. Look for clipping, horizontal overflow, unreachable actions and focus loss.

| Outer portrait | Outer landscape | Inner portrait | Inner landscape | Split |
| --- | --- | --- | --- | --- |
| 382 × 580 | 594 × 368 | 669 × 867 | 951 × 585 | 385 × 571 |

Keep evidence outside Git. Never submit an order during verification.
