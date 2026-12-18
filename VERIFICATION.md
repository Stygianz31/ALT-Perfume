# Phase 5 verification

## Scope

The local production build was exercised in headless Chrome with synthetic customer, product, order and admin data. The browser intercepted Supabase requests and simulated Realtime messages. No customer records, live credentials, database policies or deployed site were used. These tests assess client behavior. Server-side verification is still required.

## Results

| Scenario | Local result | Observed behavior |
| --- | --- | --- |
| Shop → product → pickup | PASS | A ₱150 bottle totaled ₱150. No address was sent. Double-clicking placed one request. |
| Shop → product → delivery | PASS | Required address fields were supplied, the fee was ₱10 and the total was ₱160. |
| Login, signup and logout | PASS | Simulated sessions entered the expected routes and signing out protected the account page again. |
| Password recovery | PASS | The request and password update screens completed with simulated Auth responses. Real email delivery and link expiry were not exercised. |
| Scent quiz | PASS | Six answers produced a recommendation in the selected price range. |
| Purchase history | PASS | Both simulated order references appeared. |
| Order status | PASS | An admin advanced an order to Confirmed. History reflected the change after refresh and a simulated Realtime event updated open history. |
| Admin product lifecycle | PASS | Added, renamed and deleted a test product. |
| Sold out | PASS | Product and cart controls blocked unavailable items. A stock change between review and submission stopped the RPC. |
| Lost response | PASS | Uncertain submission prevented immediate retries, including after refresh. |
| Access controls | PASS | Guest redirected, customer denied, failed lookup under a changed identity removed the dashboard. |
| Navigation | PASS | Mobile menu opened, closed and navigated. Search survived reload, and Back restored the prior scroll position. |

## Performance and layout

Mobile Lighthouse on the local home page with gzip compression, synthetic catalog and simulated Realtime transport scored 96 performance, 100 accessibility, 100 best practices and 100 SEO. These are lab measurements on a test server. Compare again against real latency and data when a live environment exists.

Checked 360, 768, 1024 and 1440 px widths, including customer pages, checkout, admin orders, board, products and notifications. The original 360 px notifications clipping was resolved.

## Supabase setup and inventory follow-up

All eight automated tests, lint and the production build passed. Two new tests use the Supabase client with a simulated API to check consecutive saves and a conflicting edit.

In a browser with a simulated backend, an administrator changed a product from zero to six units, saved stock and immediately renamed it without a refresh. After sign-out, the shop displayed the new name, six available units and an enabled Add to Cart button. The other zero-stock products remained sold out.

On a temporary PostgreSQL 17 database with simulated Supabase identities, the setup imported 21 active products with zero stock. The catalog matched the source data and all 63 original and responsive image files were present. The verification query showed nine passing checks before administrator promotion and ten afterward. It also detected test grants on individual columns of the roles and products tables.

An administrator saved stock and then edited the product using the timestamp returned by the stock update. The database rejected a stale edit and blocked a customer stock update. Two buyers competing for the last bottle produced one order at the catalog price. The other buyer could see neither the order nor its items. The administrator received a notification, and cancelling twice restored stock only once.

## Storefront and security follow-up

All 12 tests, lint and local production builds passed. Tests cover sign-in return paths, image links, browser key validation and network policy. After updating Vite to 7.3.8, npm audit reported zero known vulnerabilities.

Checked the storefront at 360, 768, 1024 and 1440 px. With a simulated backend, search preserved the selected scent family, filtering found a single matching product, and photo zoom and cart feedback worked. Opening the admin page as a guest led to login. Signing in with a simulated admin session opened the dashboard, and signing out returned to login.

The local catalog preview showed 21 products with all order buttons disabled. Opening the account, cart and admin routes displayed the preview notice. Production builds excluded the catalog preview. The earlier Lighthouse scores refer to the original Phase 5 build.

## Outstanding verification

See the [Supabase guide](supabase/README.md) for hosted checks and src/store.ts for merchant-supplied content. Local tests cannot confirm hosted email delivery, API access, Realtime delivery or the settings of the new project. The inventory fix preserves the existing schema, RPC signatures and payment rules.
