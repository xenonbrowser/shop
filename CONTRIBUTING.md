# Working on Xenon Shop

Read [AGENTS.md](AGENTS.md) for the working agreement and publication boundaries. The shop uses Node's TypeScript support, server-rendered HTML, native browser modules and the pinned Xenon Design package. The demo builds its client automatically and needs no store account.

## Run a clean checkout

Use the Node major in [.node-version](.node-version) and the pnpm version in [package.json](package.json). From the repository root run the following.

```sh
pnpm install --frozen-lockfile
pnpm browsers:install
git config core.hooksPath .githooks
pnpm dev:demo
```

Open [the local catalog](http://127.0.0.1:4173/) or [a product with an unavailable size](http://127.0.0.1:4173/?view=sample-ink-zip&pick=M). Set `PORT` to use another port. Node watches server modules and Vite rebuilds the demo client when its files change. Refresh after a rebuild. Run `pnpm check` before handing off changes.

| Entry | What it exercises |
| --- | --- |
| `pnpm dev` | [The hosted handler](api/shop.ts) with the same launch gate as Vercel. The default response is Coming soon. |
| `pnpm dev:demo` | [The interactive preview](src/preview.ts) with [sample data](scripts/demo.ts) and [local illustrations](scripts/sample-art.ts). Purchases are disabled. |
| `pnpm theme` | [The separate Fourthwall header generator](scripts/theme.ts). Saving a hosted theme is a publication step. |

Both web entries use the same shell, catalog, filters and controls. The hosted entry takes product and cart links from the merchant configuration and public feed. The interactive demo adds richer detail data that the public feed adapter does not currently supply. Keep private review data outside the checkout's tracked files. Protected PR previews use the same renderer with a Fourthwall snapshot. Keep illustrations confined to local development and CI. A branch push rebuilds the preview from the configured snapshot. See [PR previews](README.md#pull-request-previews).

## Package boundaries

- Validate Fourthwall feed envelopes, products and USD variants with Zod on the server. A bad envelope fails the collection. A bad row or price only drops that row or price.
- The shop has one server route. Keep shareable selections in the URL and use TanStack History in [browse.js](src/client/browse.js) to manage entries, Back and Forward. Keep focus, scroll and gallery behavior local to the appropriate component.
- Use TanStack Query Core in [filters.js](src/client/filters.js) for request deduplication and reuse of server-rendered results. The preview count and submitted list must use the same key. Keep product and photo selections out of it.
- Use Xenon Design tokens and controls for styling. Lightning CSS bundles the pinned styles on installation. Vite builds the interactive JS and CSS in [scripts/client.ts](scripts/client.ts). Run `pnpm build:client` to inspect compressed sizes. The hosted storefront renders without the interactive bundle.

## Component map

| To change | Start here | Keep this contract |
| --- | --- | --- |
| Collection order and merchant links | [Catalog adapter](src/catalog.ts) | Validate feed records before rendering. Keep money in integer cents until `priceLabel`. |
| Product attributes and categories | [Product model](src/products.ts) | Define one category key, section and display name. Each photo owns its angle, thumbnail, display image and original. |
| Search, availability and order | [Query and results](src/filters.ts) | The server returns matching rows, price for the selected size and normalized query state. |
| Header, footer and closed state | [Page shell](src/page.ts) | Both entries use the [hero controls](src/client/hero.js). Only Preview loads the full browsing client. |
| Hero, collection or product row | [Catalog components](src/components/catalog.ts) | Use the shared photo and product row renderers. |
| Icon, action or custom dropdown | [UI primitives](src/components/ui.ts) | Escape text and attributes. Only pass constant markup as extra button attributes. |
| Filter popup, count and removable chips | [Filter panel](src/components/filters.ts) and [form behavior](src/client/filters.js) | Keep repeated type parameters and remove one chip at a time. |
| Product, options, comparison or viewer markup | [Product components](src/components/product.ts) | Keep the same markup for a direct link and an in-page visit. |
| Navigation and option changes | [Browse](src/client/browse.js) and [selection](src/client/selection.js) | Push product visits, replace photo and style changes, restore catalog position on Back. |
| Photo, zoom and touch gestures | [Gallery](src/client/gallery.js) and [swipe](src/client/swipe.js) | Preserve vertical scrolling and cancellation. Load originals only on demand. |
| Saved items and comparison | [Saved items](src/client/saved.js) | Store only product slugs in the browser. Resolve prices and availability from the current product templates. |
| Styling | [Shared catalog](public/shop.css), [detail](src/client/detail.css), [dialogs](src/client/dialogs.css), [comparison](src/client/comparison.css) | Use `--xn-*` tokens and `data-xn-*` controls. Change shared artwork, fonts and tokens in [Xenon Design](https://github.com/xenonbrowser/design). |

## Add a collection or product

1. Follow [the catalog update workflow](README.md#update-merchandise-without-deploying). No code change is needed to add a product, line or type. Keep new catalog entries out of Git. The hero rotates through populated groups in display order.
2. To exercise a new shape locally, extend [the sample catalog](scripts/demo.ts). Give a detail product a unique slug, collection and category slugs, at least one option and at least one photo. Keep the same angle names across related styles even when the image order changes. Use the same family for products that can switch color or cut.
3. Check the filtered list, direct product link, unavailable size, saved comparison and Back navigation. Include a synthetic feed case in [the hosted tests](tests/shop.test.ts) if the adapter changed.

## Add a filter or action

Set `section` and `typeName` in the review data for new filter groups and searchable type names. For a new filter dimension, update `results`, the panel and chip, and the query keys in the browser's `filters` helper. Verify a direct URL and an in-page change produce the same rows. Check that clearing the filter preserves the others.

For a new action, reuse `action` and an existing icon where possible. Register the event once in the owning browser module because navigation replaces the main content. Use a link for navigation. Use the shared picker for choices. A submit label can show the actual result count.

See [testing](docs/testing.md) for the checks enforced by CI and the browser scenarios to exercise manually.
