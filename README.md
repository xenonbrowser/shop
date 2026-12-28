# Xenon Shop

A server-rendered catalog for Xenon Browser. [Xenon Design](https://github.com/xenonbrowser/design) supplies the typography, controls and artwork. [Fourthwall](https://docs.fourthwall.com/shop-apis/shop-feeds) supplies the catalog and hosts the product pages, shopping cart, checkout and order support.

The storefront reads public collection feeds on the server. The first available collection supplies the hero. Product links take customers to the merchant domain to select options. The bag opens the same hosted cart. The shop never stores a cart, customer data or payment details.

## Local setup

Start with [the component map and development recipes](CONTRIBUTING.md). Run `pnpm dev:demo` after installation for a fully local interactive catalog with synthetic products.

Use Node from `.node-version` and the pinned pnpm version. Run `pnpm install --frozen-lockfile`, `git config core.hooksPath .githooks`, then `pnpm dev`. The default view is closed. Install the test browsers with `pnpm browsers:install` after setup or a Playwright update. Run `pnpm check` before pushing. See [testing](docs/testing.md).

## Pull request previews

Open the protected Vercel deployment on the pull request. Eligible branch pushes build the interactive shop using a private snapshot of Fourthwall listings and photos. Ordering is disabled. The local demo and CI use synthetic fixtures. Keep deployment and fork protection enabled. Only approve trusted PR code to run with Preview data.

Vercel stores the snapshot as a sensitive Preview-only variable named `SHOP_PREVIEW_CATALOG`. It contains display data and original photo references, never a merchant credential. To refresh it, export the approved listings as a JSON array matching [the review schema](scripts/review.ts), update that variable through Vercel and rebuild the preview. Do not commit the export. For larger snapshots, the build also accepts a `gzip:` prefix followed by a base64-encoded gzipped JSON array. Keep the uncompressed payload below 1 MiB. Use `concept: true` to identify provisional designs and register review-only lines in `previewCollections`. These lines do not trigger Fourthwall feed reads.

For multi-color listings, include the original fabric name in `garment`. Each entry in `alternatives` carries its own garment name, ordered photos and size options. Keep angle labels consistent across fabrics. Set `coverGarment` to an exact garment name to feature that color in the catalog while keeping existing product links stable. Design and cut remain separate from garment color. A missing or invalid catalog fails the build so reviewers never mistake sample products for current merchandise.

[The Vercel configuration](vercel.ts) routes preview requests to [the preview function](api/preview.ts). It skips automatic deployments from `main`. The project also skips non-preview Git builds through its Ignored Build Step. A production launch requires separate approval.

## Hosting

The Vercel entry point serves the catalog at the root and local assets from `public/`. Host this project on a different origin from the merchant domain in [catalog.ts](src/catalog.ts). The merchant domain must point at Fourthwall for product and cart links to work. No admin API credentials are needed.

Keep `SHOP_OPEN` unset until launch is approved. Setting it to `true` enables public feed reads only. It never changes product or collection visibility. Verify the collection slugs and merchant links against the live store before launch. A password redirect or an empty catalog leaves the coming-soon page in place. Feed errors show an unavailable page.

The install step copies Xenon Design and its [notices](https://github.com/xenonbrowser/design/blob/main/NOTICE.md), including the Unbounded font license. Keep preview images and draft catalog exports outside public assets and source control.

## Fourthwall theme

Run `pnpm theme` to generate `dist/header.html` from the design package. In Fourthwall’s Site Design editor use Style → Edit HTML code → Header code. Use `fourthwall/home.html` for the fallback home section. The hosted theme uses Unbounded for headings and the existing Xenon website for its brand artwork. Use the native product listing, cart and checkout controls. Preview changes before saving. Saving in the editor publishes the theme and is a separate owner decision.
