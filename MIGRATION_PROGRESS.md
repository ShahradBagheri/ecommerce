# Migration progress

Both Angular applications build independently. The React storefront remains the customer deployment; the React admin has been removed. The table records implemented behavior separately from live integration and visual acceptance.

| Phase | Status |
| --- | --- |
| 1. Analysis and plan | Route inventory, application boundaries, session contracts, dependencies and verification strategy documented in MIGRATION_PLAN.md. |
| 2. Initialization | Angular 21 workspace, two targets, strict templates, shared dependency lockfile, build, lint, Vitest and Playwright scripts. |
| 3. Routing and layouts | Lazy feature routes, signup/sign-in aliases, admin fallback and guards implemented. Shared page shells and landing routes pending. |
| 4. Services and authentication | Implemented customer login/signup, expiry, profile/order reads and update. Implemented admin login, validation, shared refresh, local sign-out and branding. Storefront logout controls and remaining API integrations pending. |
| 5. Shared presentation | Existing storefront translations, RTL and dark theme initialization, admin error and branding assets in use. Catalog cards, drawer, navigation, shared management dialogs and charts pending. |
| 6. Features | See route checklist below. |
| 7. UI comparison | Chrome exercises sign-in layouts at 1440 × 900 and 390 × 844. Full comparisons with React, keyboard checks and dark/RTL parity across remaining routes pending. |
| 8. Regression | Both production builds, lint and ten Angular tests pass. Browser tests cover protected navigation, Persian signup validation, profile editing and unit CRUD on desktop and mobile. HTTP responses are controlled in these suites. Live API/database checks remain open. |
| 9. Cutover | Preview commands and architecture documented. Deployment cutover and legacy retirement pending. |

## Storefront route checklist

| Original paths | Angular coverage | Remaining work |
| --- | --- | --- |
| `/login`, `/signin`, `/signup` | Customer auth forms, theme toggle, localized errors, cookie-enabled requests, profile navigation | Live cookie behavior, visual comparison and final home destination |
| `/profile` | Guard, parallel profile/order reads, empty history, formatted order details, editable contact form | Shared layout and live read/write acceptance |
| `/checkout` | Five-field responsive form, browser email validation, signed-in cart stock check | Shared layout and comparison. Deliberately omit customer details from console output. The original creates no order. |
| `/` | Preview root currently redirects to checkout | Home branding, slideshow, mini showcases, newest, best sellers and subcategory groups |
| `/products`, `/search` | Pending | Query/filter synchronization, sorting, cards, pagination, loading and empty states |
| `/product/:productId` | Pending | Detail gallery, variants, price/stock, quantity and cart integration |

The global navbar, category navigation, footer, language switching, cart drawer and cart reconciliation belong to the remaining storefront shell work.

## Admin route checklist

The Angular admin has routes for sign-in, dashboard, categories, subcategories, units, movement types, products, variants, prices, stock, stock movements, showcase items, store settings, orders and invoices. Live API/database and browser acceptance remain outstanding; route presence does not establish full parity.

## Verification still needed

The local database smoke endpoint on port 8080 did not respond during this pass. Run the signed-in flows against Spring Boot and PostgreSQL before accepting the replacements. Compare original and Angular screens at both viewport sizes using the same data. The next storefront dependency is the shared shell and cart. The admin requires live integration and responsive browser acceptance.
