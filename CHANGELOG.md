# ALT Perfume

## Storefront and security
- Added mobile campaign layouts, swipe and keyboard controls, a synchronized progress indicator, and improved page and menu transitions.
- Refined product cards, photo zoom, catalog search and filters, and cart feedback. Added a development-only catalog preview.
- Updated Vite to 7.3.8, limited sign-in return paths, verified browser configuration and image URLs, isolated purchase history by customer and added browser policies.

## Inventory and setup verification
- Saving stock now keeps the product's new timestamp. An administrator can edit the same product immediately, while a competing edit still requires a refresh.
- Added two regression tests for consecutive and conflicting saves.
- The read-only Supabase checks now detect unexpected column grants and display the catalog counts alongside all ten results.

## New Supabase project
- Added a transactional SQL bootstrap, starter catalog, admin promotion and read-only checks in `supabase/`.
- Added a [setup walkthrough](supabase/README.md) and a blank environment template.

## Phase 1
- Isolated admin data by verified account and added recovery routes.
- Rechecked inventory and prices before checkout, corrected phone validation and guarded uncertain submissions.
- Protected competing stock edits, improved history refresh and fixed product QR destinations.
- Database policies, transactions and exactly-once order creation still need server verification.

## Phase 2
- Split routes, shared components, admin sections, hooks, styles and order helpers.
- Added lazy routes, a global error boundary, skeleton loading and cart feedback.

## Phase 3
- Refined the blush storefront with locally hosted fonts, scent families, FAQ, filters, product zoom and related scents.
- Added an accessible mobile drawer, explicit order review and responsive admin controls.
- Unverified store links, rankings, pickup details and note pyramids remain optional in src/store.ts.

## Phase 4
- Added route and scroll motion, back navigation restoration, image and quiz transitions and cart feedback.
- Added slideshow controls, hover and keyboard pausing, and reduced-motion handling.

## Phase 5
- Fixed duplicate headers after navigation and improved initial load and mobile controls.
- Added six regression tests and recorded browser and Lighthouse results in VERIFICATION.md.
