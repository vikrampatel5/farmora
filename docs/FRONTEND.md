# FARMORA storefront — architecture notes

## Why the rewrite

The original storefront was an 87 KB single HTML file (inline CSS + ~600 lines of string-templated JS) stored as a gzip/base64 payload. It worked, but:

- all markup was built with string concatenation and `innerHTML` (escaping was inconsistent);
- business rules (prices, coupons, delivery fees) lived in the browser and trusted browser state;
- there was no module structure, no types and no automated tests;
- hash routing hurt SEO and sharing; body text was 8–10 px, below comfortable reading size;
- `prompt()` was used for PIN entry and list names.

The new app keeps the FARMORA identity, copy and every feature, and moves business rules behind an API boundary so a real backend can be plugged in without touching UI code.

## Feature parity

| Original (hash route)         | New route                            | Notes                                                                                                                                                                |
| ----------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `#/home`                      | `/`                                  | Editorial hero, PIN check, trust strip, categories, featured, farm story, how it works, Daily Basket, collections, recipes, recently viewed                          |
| `#/shop`, `#/shop/<Category>` | `/shop`, `/shop/<slug>`              | Filters, search (URL-synced), sort, in-stock, pagination, skeletons, empty/error states                                                                              |
| `#/product/<id>`              | `/product/<slug>`                    | Pack-size radio cards, quantity, PIN availability, SKU, batch link, "often cooked together", similar, moderated reviews, JSON-LD                                     |
| `#/collections`               | `/collections`                       | Add whole basket; sold-out items skipped and reported                                                                                                                |
| `#/daily`                     | `/daily-basket`                      | Builder with pack sizes, frequency, day, time, household, address; saved as a subscription                                                                           |
| `#/recipes`, `#/recipe/<id>`  | `/recipes`, `/recipes/<slug>`        | Method steps added; add all ingredients                                                                                                                              |
| `#/farms`, `#/farm/<id>`      | `/farms`, `/farms/<slug>`            | "Not yet verified" badges                                                                                                                                            |
| `#/harvest`, `#/batch/<id>`   | `/harvest`, `/harvest/<batchNumber>` | Batch fields modelled; never shown as verified unless `verified` is true                                                                                             |
| `#/account/<tab>` (9 tabs)    | `/account/...`                       | Overview, orders, order detail with tracking timeline, repeat baskets, addresses, lists, rewards ledger, notifications, support requests, profile + account deletion |
| `#/login`                     | `/login`, `/register`                | Validated forms, password reset request, safe `next` redirects                                                                                                       |
| `#/checkout` (3 steps)        | `/checkout`                          | Address (saved/new, serviceability, zone minimum) → slot (capacity, same-day lead time) → review & pay (COD; online disabled); idempotent submit                     |
| `#/wishlist` + drawer         | `/wishlist` + drawer                 |                                                                                                                                                                      |
| Cart drawer                   | Cart drawer                          | Free-delivery progress, coupon, savings, save as list                                                                                                                |
| `#/support`, `#/policy/*`     | `/support`, `/policy/*`              |                                                                                                                                                                      |

## API surface used by the UI

All under `/api/v1`. Implemented in the local demo adapter (`src/api/local/handlers.ts`) and expected from the backend.

| Domain        | Endpoints                                                                                                                                                                                                                                           |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalogue     | `GET /categories`, `GET /products?q&category&sort&inStock&page&size`, `GET /products/featured`, `GET /products/suggestions?q`, `GET /products/{idOrSlug}`, `GET /products/{id}/recommendations`                                                     |
| Content       | `GET /bundles`, `GET /recipes`, `GET /recipes/{slug}`                                                                                                                                                                                               |
| Farms         | `GET /farms`, `GET /farms/{slug}`, `GET /farms/harvest-calendar`, `GET /batches?farm`, `GET /batches/{batchNumber}`                                                                                                                                 |
| Cart          | `GET /cart`, `POST /cart/items`, `POST /cart/items/bulk`, `PATCH /cart/items/{lineId}`, `DELETE /cart/items/{lineId}`, `PUT /cart/coupon`, `DELETE /cart/coupon`                                                                                    |
| Wishlist      | `GET /wishlist`, `PUT /wishlist/{productId}`, `DELETE /wishlist/{productId}`                                                                                                                                                                        |
| Delivery      | `GET /delivery/serviceability?pin`, `GET /delivery/slots?pin`                                                                                                                                                                                       |
| Auth          | `GET /auth/session`, `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`, `POST /auth/password-reset`                                                                                                              |
| Account       | `GET/PATCH/DELETE /me`, `GET/POST /me/addresses`, `DELETE /me/addresses/{id}`, `POST /me/addresses/{id}/default`, `GET/PUT /me/notification-preferences`, `GET /me/wallet`, `POST /me/wallet/redeem`, `GET/POST /me/lists`, `DELETE /me/lists/{id}` |
| Orders        | `GET /checkout/config`, `POST /orders` (Idempotency-Key), `GET /orders`, `GET /orders/{id}`, `POST /orders/{id}/cancel`                                                                                                                             |
| Subscriptions | `GET/POST /subscriptions`, `PUT /subscriptions/{id}`, `POST /subscriptions/{id}/{pause,resume,skip-next,cancel}`                                                                                                                                    |
| Engagement    | `GET/POST /products/{id}/reviews`, `GET/POST /support/tickets`, `POST /newsletter/subscriptions`                                                                                                                                                    |
| Demo only     | `POST /demo/orders/{id}/advance` (simulates fulfilment; not part of the real API)                                                                                                                                                                   |

Errors: `{ status, code, message, fieldErrors?, requestId? }` or RFC 7807 problem details.

## Decisions

- **Checkout requires an account** so orders, tracking and reorder work across devices once the backend is live.
- **What stays on the device:** chosen PIN code, recently viewed products, the Daily Basket draft and the preview-banner dismissal. Everything else goes through the API.
- **Accessibility:** native `<dialog>` for drawers and modals (focus trap, Escape, inert background), skip link, focus moved to `<main>` on navigation, labelled fields with `aria-invalid`/`aria-describedby`, combobox search, live regions for toasts and counts, reduced-motion support, AA contrast palette (muted text darkened to `#5c6b5f`). axe runs on key pages in CI.
- **Performance:** home and shop in the main bundle, other routes lazy-loaded; responsive `srcset` images with lazy loading and a high-priority hero; preconnect to fonts and image CDN; immutable caching for hashed assets.
- **SEO:** clean URLs, per-route title/description/canonical/Open Graph, Product and Organization JSON-LD, generated `sitemap.xml`, `robots.txt`, OG image.
- **Trust:** sample reviews and "★★★★★ sample rating" removed; reviews are shown only after moderation. Farm and batch screens state plainly that records are illustrative.
