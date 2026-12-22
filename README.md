# FARMORA storefront

**From Farms to Your Home** — the customer-facing web store for FARMORA, a farm-to-consumer produce brand that grows and sells its own produce in India (INR).

Live (current production): https://farmora-neon.vercel.app

## Stack

| Concern                    | Choice                                                            |
| -------------------------- | ----------------------------------------------------------------- |
| UI                         | React 19 + TypeScript (strict)                                    |
| Build                      | Vite 8                                                            |
| Styling                    | Tailwind CSS 4 with FARMORA brand tokens (`src/styles/index.css`) |
| Routing                    | React Router 8 (clean URLs, route-level code splitting)           |
| Server state               | TanStack Query 5                                                  |
| Forms & validation         | React Hook Form + Zod                                             |
| Unit / component tests     | Vitest + Testing Library (jsdom)                                  |
| End-to-end & accessibility | Playwright + axe-core (desktop and Pixel 7)                       |

Brand: forest `#1c412d`, leaf `#829b65`, gold `#dba64b`, cream `#f4f0e5`; Fraunces (display) and DM Sans (interface).

## Getting started

Requires Node.js 22+.

```bash
npm install
cp .env.example .env.local   # optional; defaults to the in-browser demo API
npm run dev                  # http://localhost:5173
```

| Script                               | What it does                                                                    |
| ------------------------------------ | ------------------------------------------------------------------------------- |
| `npm run dev`                        | Dev server with hot reload                                                      |
| `npm run build`                      | Type-check and build to `dist/` (also emits `sitemap.xml`)                      |
| `npm run preview`                    | Serve the production build on http://localhost:4173                             |
| `npm run lint` / `npm run typecheck` | ESLint / `tsc -b`                                                               |
| `npm test`                           | Unit, API-contract and component tests                                          |
| `npm run test:e2e`                   | Builds, serves and runs Playwright flows + axe checks                           |
| `npm run build:legacy`               | Rebuilds the original single-file storefront into `dist-legacy/` for comparison |

## How data flows (and how to connect the backend)

Every request goes through one API layer; components never call `fetch` directly.

```
UI components ─▶ feature hooks (TanStack Query) ─▶ src/api/endpoints.ts ─▶ Transport
                                                                             ├─ local  (src/api/local, in-browser demo)
                                                                             └─ http   (src/api/http.ts, FARMORA REST API)
```

- `src/api/types.ts` is the data contract the backend must return.
- `src/api/endpoints.ts` lists every call, grouped by domain, under `/api/v1`.
- **Local mode (default)** runs a demo implementation of those endpoints in the browser, using `localStorage`. It applies the same rules the backend will: server-side pricing, coupon validation, stock caps, PIN serviceability, slot capacity, idempotent checkout and role checks on account data. The UI clearly labels it as a preview store.
- **HTTP mode**: set `VITE_API_MODE=http` and `VITE_API_BASE_URL=https://api.example.com/api/v1`. The HTTP transport sends a bearer access token (kept in memory only), `X-Request-Id`, `Idempotency-Key` on checkout, `credentials: include` for an httpOnly refresh cookie, refreshes once on 401 and maps error bodies (including RFC 7807) to `ApiError`.

See [docs/FRONTEND.md](docs/FRONTEND.md) for the endpoint list, feature-parity table and design decisions.

## Project layout

```
src/
  api/          contract types, endpoints, transports (local demo + HTTP), errors
  app/          providers, routes, layout, auth guard, legacy URL redirects
  components/   layout (header, footer, nav), ui kit (Button, Dialog, Field, Toast…), product, cart, content
  features/     domain hooks and widgets: catalog, cart, checkout, delivery, auth, account, wishlist, support
  pages/        route screens (account/ holds the account area)
  data/seed.ts  sample catalogue used only by the local demo adapter
  lib/          formatting (₹, dates in IST), validation schemas, image helpers
e2e/            Playwright specs
legacy/         original production storefront (gzip+base64) and its build script
```

## Deployment

Vercel builds with `npm run build` and serves `dist/` (see `vercel.json`, which also adds security headers, immutable caching for hashed assets and SPA rewrites). Pull requests get Vercel preview deployments; production only changes when `main` changes.

**Rollback:** in Vercel → Deployments, promote the previous production deployment ("Instant Rollback"), or revert the merge commit on `main`. The original single-file storefront is preserved in `legacy/` and can be rebuilt with `npm run build:legacy`.

Old hash links (`/#/product/3`, `/#/daily`, …) are redirected to the new clean URLs.

**Service worker (offline + install):** `public/sw.js` is registered in production builds only. It caches the app shell, hashed `/assets/*` files and product photos; it never caches API calls. Vercel serves `sw.js` with `Cache-Control: no-cache`, so a new deploy reaches phones on their next visit. If it ever misbehaves, replace `public/sw.js` with this and deploy:

```js
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', () =>
  self.registration
    .unregister()
    .then(() => self.clients.matchAll())
    .then((cs) => cs.forEach((c) => c.navigate(c.url))),
);
```

## Shopper experience features

- **Hindi / English** switch in the top bar (`src/i18n/`). Covers navigation, shop, product cards, basket, home and the new sections; deeper pages are English for now. Products carry `localName` (Hindi) and `searchTerms` (e.g. "tamatar") so search works in both.
- **Voice search** in the search dialog, using the browser's own speech input (Hindi on Chrome for Android). Shown only where supported.
- **Farm stories, "Picked today", seasonal calendar (`/seasons`)** with content in `src/data/experience.ts`. Photos and harvest times are placeholders until Ambika Farm supplies real ones.
- **Quick view** sheet and **fly-to-basket** animation (skipped when the phone asks for reduced motion).
- **Recipe cooking mode**: large step-by-step view that keeps the screen awake where supported.
- **Send basket on WhatsApp**: set `VITE_WHATSAPP_NUMBER` (digits with country code) in Vercel to send lists straight to the farm's WhatsApp; without it the shopper picks the chat.
- **Installable app**: manifest icons, shortcuts and an install prompt.

## Visitor analytics

A private dashboard at `/admin/traffic` shows different people per day, week and month, visits, pages, time on page, location, devices, traffic sources and campaigns, the visit-to-order funnel, products, searches, PIN code demand, busy hours, return rates, speed and errors. It also shows who is on the site now. Click a channel, city or device to filter everything by it.

```
src/lib/analytics.ts ─▶ POST /api/visits ─▶ Postgres ─▶ GET /api/analytics/report ─▶ /admin/traffic
   (browser)               (api/, server/analytics: Vercel Functions)                (src/features/analytics)
```

**Setup (once, in Vercel):**

1. Project → Storage → create a **Neon** Postgres database in **Singapore** (next to the functions, `regions` in `vercel.json`) and connect it. This adds `DATABASE_URL`; the table is created on the first visit.
2. Project → Settings → Environment Variables → add `ANALYTICS_PASSWORD` (12+ characters).
3. Redeploy.

Until then nothing is stored and the dashboard shows these steps. Preview deployments count into a separate table.

**Locally**, `npm run dev` and `npm run preview` run the same functions on an in-memory database; the password is `farmora-local-dev`.

**Tagging links:** add `?utm_source=whatsapp&utm_campaign=diwali` to links you share. For printed QR codes use `?utm_source=leaflet&utm_medium=qr`.

**What is counted.** A visitor is a random code kept in the browser's local storage; a visit ends after 30 minutes without activity. No IP address, name, email, phone number or address is stored. Browsers sending Do Not Track or Global Privacy Control get no code and are counted once a day. Anyone can opt out on `/policy/privacy`. Records are deleted after 400 days. To count something new, add its name to `EventKind` in `src/lib/analytics.ts` and to `LABELS` in `server/analytics/collect.ts`.

## Not live yet — read before launch

This is still a **preview store** until the FARMORA backend is connected:

- Accounts, baskets, orders, Daily Baskets, rewards, reviews and support requests are stored in the shopper's browser only. Passwords are never stored.
- Orders in the traffic dashboard are these preview orders, not sales.
- No payment is taken. Cash on delivery is shown; online payments are disabled.
- Prices, stock, coupons, delivery zones, slots and fees are sample values (`src/data/seed.ts`).
- Farm profiles and batch records are illustrative and are labelled "not verified". Never present them as verified provenance.
- Do not describe produce as certified organic, chemical-free or pesticide-free without evidence.
- Policy pages are drafts pending legal review.
