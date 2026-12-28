# Xenon Shop

A server-rendered catalog for Xenon Browser. [Xenon Design](https://github.com/xenonbrowser/design) supplies the typography, controls and artwork. [Fourthwall](https://docs.fourthwall.com/shop-apis/shop-feeds) supplies the catalog and hosts the product pages, shopping cart, checkout and order support.

The storefront reads public collection feeds on the server. The hero cycles through populated collections. Visitors can pause it or move between collections, and reduced motion starts it paused. Product links take customers to the merchant domain to select options. The bag opens the same hosted cart. The shop never stores a cart, customer data or payment details.

## Local setup

Start with [the component map and development recipes](CONTRIBUTING.md). Run `pnpm dev:demo` after installation for a fully local interactive catalog with synthetic products.

Use Node from `.node-version` and the pinned pnpm version. Run `pnpm install --frozen-lockfile`, `git config core.hooksPath .githooks`, then `pnpm dev`. The default view is closed. Install the test browsers with `pnpm browsers:install` after setup or a Playwright update. Run `pnpm check` before pushing. See [testing](docs/testing.md).

## Pull request previews

Every protected preview running the runtime catalog reads the same private Vercel Blob store on request. A refresh picks up the latest review data, including on an existing deployment. Ordering is disabled. Local development and CI use synthetic fixtures. Keep deployment and fork protection enabled. Connect a dedicated private store only to Preview. Only trusted branches may run with its credentials, which can also write to the review store. Never supply Fourthwall admin credentials.

## Update merchandise without deploying

**Public shop** — Once launch is approved, the server reads Fourthwall's [public collection feeds](https://docs.fourthwall.com/shop-apis/shop-feeds) on each request. The all-products feed fills gaps in the featured collections. Use `Line name · Product name` for a new line. Unprefixed items outside featured collections appear under More products. Fourthwall owns stock, options and checkout.

**Protected previews** — Private offers and unlisted concepts aren't available from the public feeds. From a trusted checkout linked to the shop's Vercel project, use the authenticated CLI and the Preview environment. A catalog push updates every compatible preview. It never modifies Fourthwall.

1. Run `vercel env run --environment preview -- pnpm catalog pull` to create the ignored `.preview/catalog.json`. Pull refuses to overwrite an existing file. Move any previous copy aside within `.preview/` first.
2. Update `items` from approved Fourthwall listings or design exports using [the review schema](scripts/review.ts). Keep the revision field intact. Include display data and original CDN photo references only. Use `concept: true` for provisional designs. New `collection` and `type` slugs work immediately. Optional `collectionName`, `collectionIntro`, `section` and `typeName` control their presentation. Keep shared labels consistent across items.
3. Run `vercel env run --environment preview -- pnpm catalog push`. It validates the catalog, reuses existing photo derivatives by source URL, uploads new images, then replaces the manifest conditionally. For a stale revision, pull a fresh copy and reapply the edits. For a new empty store only, start with an object containing just `items`.
4. Refresh the same protected preview. Check the product, filters, colors and gallery. To undo an edit, restore the previous items with the current revision and push again. Never commit private exports, paste them into logs or upload them as build assets.

For multi-color listings, include the original fabric name in `garment`. Each entry in `alternatives` carries its own garment name, ordered photos and size options. Keep angle labels consistent across fabrics. Set `coverGarment` to an exact garment name to feature that color in the catalog while keeping existing product links stable. Design and cut remain separate from garment color. If the private catalog is unavailable the preview returns 503. There is no sample fallback.

[The Vercel configuration](vercel.ts) routes preview requests to [the preview function](api/preview.ts). It skips automatic deployments from `main`. The project also skips non-preview Git builds through its Ignored Build Step. A production launch requires separate approval.

## Hosting

The Vercel entry point serves the catalog at the root and local assets from `public/`. Host this project on a different origin from the merchant domain in [catalog.ts](src/catalog.ts). The merchant domain must point at Fourthwall for product and cart links to work. No admin API credentials are needed.

Keep `SHOP_OPEN` unset until launch is approved. Setting it to `true` enables public feed reads only. It never changes product or collection visibility. Verify the collection slugs and merchant links against the live store before launch. A password redirect or an empty catalog leaves the coming-soon page in place. Feed errors show an unavailable page.

The install step copies Xenon Design and its [notices](https://github.com/xenonbrowser/design/blob/main/NOTICE.md), including the Unbounded font license. Keep preview images and draft catalog exports outside public assets and source control.

## Fourthwall theme

Run `pnpm theme` to generate `dist/header.html` from the design package. In Fourthwall’s Site Design editor use Style → Edit HTML code → Header code. Use `fourthwall/home.html` for the fallback home section. The hosted theme uses Unbounded for headings and the existing Xenon website for its brand artwork. Use the native product listing, cart and checkout controls. Preview changes before saving. Saving in the editor publishes the theme and is a separate owner decision.
