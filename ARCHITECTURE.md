# Angular application architecture

The Angular workspace lives in `angular/`. Its two browser projects compile to separate bundles and run on separate origins. The storefront and admin have independent route tables, injectors, styles, assets and session handling. The React deployments still serve as the reference for features listed in [the progress checklist](MIGRATION_PROGRESS.md).

## Running the applications

Use Node 22.12 or later in the Node 22 series. From `angular/`, run `npm ci`. In separate terminals run `npm run dev:storefront` and `npm run dev:admin`. The storefront listens on port 4200 and admin on 4201. Open `/signup` or `/profile` for customer accounts and `/unit` for protected admin unit management.

Run `npm run build` for both production bundles, `npm run lint` for Angular and TypeScript lint rules, and `npm test` for the Angular TestBed and router suites. Run `npm run e2e` with Google Chrome installed for desktop and mobile-width browser checks. The browser suite builds both applications, serves their outputs on loopback ports 4300 and 4301, and exercises flows using controlled HTTP responses.

## Configuration and deployment

The npm lifecycle scripts prepare each application's HTML entry point. They read the public `VITE_API_BASE_URL` from the process environment or the corresponding React frontend's local `.env` file. An empty value selects the browser host on port 8080, with loopback normalized to localhost. The generated index includes only the escaped public API setting. The Angular applications also build independently of the React directories when the environment provides configuration or the default address is sufficient.

Production outputs are `dist/storefront/browser` and `dist/admin/browser` under the Angular workspace. Serve each output on its own origin with history fallback to its own index. Frontend session storage is origin-scoped. Preview ports therefore have separate sign-ins from the React servers.

## Application structure

- Each `projects/<app>/src/main.ts` bootstraps a standalone root with Router and HttpClient providers. Route components load on demand. OnPush components expose signals for intermediate UI state and typed reactive forms for user input.
- `projects/shared/api-base.ts` owns the injected API address. Angular feature services own endpoints, methods and payloads. Storefront models and translation resources are initially copied from the typed React implementation so the bundles can deploy independently.
- Storefront account requests use credentialed customer login and signup. The session persists the access token and user summary under the existing storage keys and handles token expiry. Scoped customer requests carry a bearer token. A protected 401 clears the session and navigates to login. Profile and order reads run concurrently.
- The admin validates protected navigation through the text response from `GET /auth/validate`. Its functional HTTP interceptor attaches credentials for API requests and shares an in-flight cookie refresh across concurrent authorization failures. Unit list/create/update/delete calls are isolated in `UnitService`.
- Storefront account screens use the original Tailwind 3 utility classes and translations. The admin preview uses scoped layout classes, the original 404 and branding SVG assets, and the Outfit font. The preview shells still need the navigation and interactions tracked in the progress checklist.

The workspace targets Angular 21 with strict template checking, TypeScript 5.9 and Vitest. The selected versions match the local Node 22 toolchain. [Angular version compatibility](https://angular.dev/reference/versions) · [Angular testing guide](https://angular.dev/guide/testing)
