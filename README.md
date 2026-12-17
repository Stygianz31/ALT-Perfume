# ALT Perfume

React 19, Vite 7, TypeScript and Supabase storefront and administration.

## Local setup

For a fresh project, follow the [Supabase setup guide](supabase/README.md). It includes the SQL installation, the first administrator, Auth redirects, catalog setup and a read-only verification script.

Use Node 24 and run `npm ci`. Create a private `.env.local` in the project root with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for your own Supabase project. Only the publishable key belongs in the browser. Keep private keys out of all Vite variables.

Start with `npm run dev`. Use `npm test`, `npm run lint` and `npm run build` for checks. A build without configuration displays a setup notice. Restart the server after changing the local environment.

## Store configuration

- In `src/store.ts`, add verified contact and social links, pickup point, bestselling product IDs and top, heart and base notes when available. Missing optional content stays hidden. The main collection features active items with available stock first.
- Product photos accept a local image path or HTTPS link. Bundled assets include responsive WebP files. Keep original paths and case intact.
- Allow the local site origin and its `/reset-password` path in the Supabase authentication redirects. Test a real email link before launch.
- Keep the existing delivery fee in `src/constants.ts` aligned with server calculations. Only single-unit home delivery incurs a fee. Payment is cash at delivery or pickup.

## Database verification before accepting real orders

The [database bootstrap](supabase/01_setup.sql) targets a new, empty Supabase project. It includes the 21 starter products with stock set to zero. Run the [verification checks](supabase/03_verify.sql) in your new project after setup.

- Verify anonymous, customer and administrator access separately. Customers must never assign roles, modify inventory, change order status or see other customers' profiles, orders, line items or notifications.
- Check ownership enforcement on profiles and orders, active-only public product access, administrator-only product writes and per-administrator notifications.
- Verify that create_order derives identity from the session, validates and aggregates positive quantities, calculates authoritative totals and decrements inventory atomically. Test two simultaneous orders for the last bottle.
- Check execution privileges and role checks for update_order_status and cancel_order. Enforce legal transitions and restore stock exactly once on cancellation.
- Enable the expected Realtime events on products, orders and admin_notifications and verify them with two real sessions.
- A local pending flag prevents immediate retries after uncertain responses. The current RPC has no idempotency key, so check purchase history before retrying after a lost response.
