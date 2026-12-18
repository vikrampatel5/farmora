# FARMORA

**From Farms to Your Home**

FARMORA is a premium farm-to-home produce storefront frontend. The current live preview is available at **https://farmora-neon.vercel.app**.

Repository: https://github.com/vikrampatel5/farmora

## What is included

- Responsive storefront homepage, product catalogue, search, category filters, sorting and stock filters.
- Product detail views with pack-size variants.
- Cart drawer, quantity controls, coupon handling and delivery-threshold calculations.
- Produce bundles and a Daily Basket recurring-basket preview.
- Farm profiles, harvest calendar and batch detail views (illustrative content).
- Recipe listing and detail views.
- Customer-facing account screens for profile, addresses, orders, subscriptions, wallet/rewards, notifications, shopping lists and support.
- Delivery, quality/returns, privacy and terms information pages.
- Three-step checkout interface and mobile navigation.
- Browser-local persistence for the demo experience.

## Source layout

The storefront is a self-contained HTML application. To preserve the exact production-tested source through the GitHub text-file API, the original HTML is stored as a gzip-compressed, Base64-encoded payload:

- `storefront.html.gz.b64` — compressed storefront source.
- `build.sh` — decodes the payload and writes `dist/index.html`.
- `vercel.json` — configures the build output and client-side route fallback.

The generated `dist/` directory is a build artifact and should not be committed.

## Build locally

Requirements: Bash, GNU `base64`, and `gzip`.

```bash
bash build.sh
```

To preview the generated site locally:

```bash
cd dist
python -m http.server 8000
```

Then open http://localhost:8000.

## Deploy to Vercel

Import this repository into Vercel. The included `vercel.json` runs `bash build.sh`, publishes `dist`, and rewrites application routes to the storefront entry point.

## Important: frontend prototype, not live commerce infrastructure

This repository contains the storefront frontend only. The following capabilities are demo/mock implementations and must be connected to trusted backend services before accepting real customer orders or payments:

- Authentication is not production authentication and does not provide secure account management.
- Cart, order, profile and address state is persisted in the browser's local storage; it is not a server-side source of truth.
- Payments are not integrated; no real payment is collected.
- Delivery PIN/serviceability checks, delivery-slot capacity and fulfilment operations are not connected.
- Product inventory, prices, weights, stock, coupons and fees are sample values.
- Subscription screens do not create recurring orders or charge customers.
- Newsletter and support forms are mock frontend submissions.
- Farm and batch-origin information is illustrative placeholder content and is not verified provenance.

Do not describe the produce as certified organic or make chemical-free/safety claims without supporting evidence. Replace all sample data and connect the required backend, payment, inventory and fulfilment services before commercial launch.

## QA notes

The production-tested source was audited across 26 application routes. The latest automated checks reported no unlabeled form controls, duplicate element IDs or JSDOM runtime errors; cart, checkout-step rendering, pack variants and key account/storefront screens were smoke-tested.

Responsive behavior was checked against the mobile/tablet CSS breakpoints and reduced-motion rules. This was not a substitute for real-device, cross-browser or screen-reader testing.

## Brand

- Forest green: `#1c412d`
- Leaf green: `#829b65`
- Gold: `#dba64b`
- Warm cream: `#f4f0e5`
- Display type: Fraunces
- Interface type: DM Sans
