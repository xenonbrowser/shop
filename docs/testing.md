# Testing

Run `pnpm check` for lint, formatting, types and tests. Run a single failed test with `pnpm exec vitest run tests/shop.test.ts -t 'name'`.

Use the feed fixture in the catalog tests to exercise the same input contract as the public collection feed. Use synthetic handles, images and amounts. Keep network, cookies, timers, accounts and saved cart state out of tests. Await the full response before asserting. Use the shared test rules with an empty baseline and the 30 second duration budget.

For visual checks run `pnpm dev` and inspect the closed state, catalog, collection links, search, empty results, product destinations and cart destination. Check widths 382, 594, 669, 951 and 385 at heights 580, 368, 867, 585 and 571 respectively. Include desktop, keyboard focus and reduced motion. Do not submit an order.
