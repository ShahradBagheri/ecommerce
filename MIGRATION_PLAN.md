# React to Angular migration

> Historical planning baseline: the React admin has since been removed; see the current architecture and progress documents.

## Scope and baseline

The storefront and admin deploy independently. Develop their replacements in a two-project Angular workspace in `angular/`. Keep the original Vite commands and deployments available during verification. Each Angular target owns its routes, styles and session policy. Share tool versions and public API address resolution. Spring Boot remains the contract owner.

| Area | Storefront | Admin |
| --- | --- | --- |
| Rendering | React 19, React Router 7, Vite 8, Tailwind 3 | React 19, React Router 7, Vite 6, Tailwind 4, TailAdmin |
| Shell and state | Layout, navbar, category menu, footer, cart drawer, auth/cart/theme contexts, store settings hook | ProtectedRoute, AppLayout, sidebar/backdrop, header, auth/theme/sidebar contexts |
| Presentation dependencies | i18next resources for fa/en/es/fr, Persian RTL, Lucide and Heroicons, Bootstrap dependency | SVG icon set, ApexCharts, vector maps, calendar, flatpickr, drag/drop, dropzone and swiper dependencies. Check actual mounted components before selecting adapters. |
| Data | Current TypeScript fetch client, public catalog, account profile, orders and cart | Typed fetch methods for references, products, inventory, order/invoice status and items, multipart content and branding |
| Session | Identifier login, phone signup, authUser and authToken, expiry timer, protected 401 clears session | Username/password plus persistent deviceId, startup validation, cookie refresh on 401/403 and one retry |
| Verification baseline | Vite build, separate TS and lint scripts, no frontend test script | Build includes TS, separate lint, no frontend test script |

## Implementation sequence

1. Inventory mounted routes, supporting components, API calls and existing test coverage. Use the existing pages and typed clients to trace individual workflows before porting them.
2. Initialize strict standalone Angular projects with independent build outputs, dev servers, browser tests and production compilation.
3. Give each application its own lazy routes and shell. Reuse public assets, design tokens and media breakpoints. Restore language, direction and theme on initial navigation.
4. Build injectable HttpClient feature services from the existing payloads. Scope bearer headers to the API. Preserve credentialed cookies, public catalog reads, paginated results, multipart boundaries and each client's expiry behavior.
5. Port shared UI in dependency order. Storefront needs catalog cards, carousels, filters and drawer. Admin needs fields, tables, dialogs, status actions and pagination.
6. Deliver vertical features and their tests. Track individual routes in MIGRATION_PROGRESS.md. Exercise failure, empty, retry and signed-out states alongside success.
7. Compare original and Angular desktop/mobile layouts, dialogs, keyboard behavior, dark theme and Persian RTL using the same API data.
8. Run production builds, lint, unit/component/router tests and end-to-end flows against the local Spring API and PostgreSQL. Cover stock variants, decimal prices, upload previews and order progression.
9. Cut over each deployment after parity checks. Keep deployment history fallback and public API configuration documented. Remove legacy code only after verification.

## Acceptance

Each feature needs a working route, accurate request and response handling, UI and responsive comparison, and appropriate automated coverage. Checkout currently stops at form submission. Backend JUnit tests cover services and auth but cannot verify browser sessions or UI. Generated output, credentials and local uploads stay outside patches.
