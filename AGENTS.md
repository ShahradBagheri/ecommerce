# Ecommerce project context

Use [the project reference](PROJECT_REFERENCE.md) to trace customer and staff workflows across the API, React applications and Angular previews.

This repository contains one Spring Boot API and two independently built React applications. Use the relevant application's working directory for build and run commands. Each frontend has its own `package.json` and lockfile.

## Application map

| Area | Entry points | Local port |
| --- | --- | --- |
| [Backend](backend/ecommerce/pom.xml) | `com.notshahrad.ecommerce.EcommerceApplication`, Maven wrapper, Spring Boot 3.5.6 | 8080 |
| [Admin](admin-frontend/src/App.tsx) | `admin-frontend/src/main.tsx` and `App.tsx`, React 19, TypeScript, Vite 6, Tailwind 4 and TailAdmin | 5173 |
| [Storefront](store-frontend/src/App.tsx) | `store-frontend/src/main.tsx` and `App.tsx`, React 19, TypeScript, Vite 8, Tailwind 3 and i18next | 3002 |
| PostgreSQL | Local development database `ecommerce` | 5432 |

Both Vite servers listen on `0.0.0.0` and can choose another port if the configured port is occupied. Both API clients read `VITE_API_BASE_URL` first and otherwise use the browser hostname on port 8080, with `localhost` for local loopback access. See [NETWORK_SETUP.md](NETWORK_SETUP.md) for LAN development. Check the actual Vite output for the port. Frontend `VITE_*` values are public client configuration.

## Backend setup and verification

- The Maven module is `backend/ecommerce`. It targets Java 17 and the wrapper downloads Maven 3.9.11. From that directory, use `.\mvnw.cmd compile` or `.\mvnw.cmd test` on Windows and `./mvnw compile` or `./mvnw test` on Unix. Set `JAVA_HOME` to a JDK before using the wrapper if Java is unavailable to the shell.
- For this Windows checkout, the saved IntelliJ **Backend** Spring Boot configuration runs `EcommerceApplication` with `$PROJECT_DIR$/backend/ecommerce` as its working directory. IntelliJ's bundled JBR 25 has worked for the IDE and Maven. JDK 27 failed during annotation processing in this setup. Keep Lombok and MapStruct annotation processing enabled for IntelliJ builds.
- [application.properties](backend/ecommerce/src/main/resources/application.properties) imports `./.env` as a Java properties file. Copy [the backend template](backend/ecommerce/.env.example) to `backend/ecommerce/.env` when setting up a fresh checkout. Supply `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, and `JWT_SECRET`. Use unquoted `KEY=value` entries and a random JWT secret of at least 32 bytes. Keep the actual backend `.env` ignored and out of patches, logs, and documentation.
- Start PostgreSQL before the backend. The local Windows setup uses PostgreSQL 17 in `%LOCALAPPDATA%\EcommercePostgreSQL`, with a shortcut that starts it at sign-in. IntelliJ's Database tool window has a local `ecommerce@localhost` connection. These are workstation settings. The application uses PostgreSQL, and Hibernate updates the schema at startup with `ddl-auto=update`. The repository has no versioned database migrations or seed scripts.
- Use `GET http://localhost:8080/showcase-item/all` for a read-only smoke check that reaches the database. An empty JSON list is valid for a fresh database. Unit tests alone do not exercise PostgreSQL.
- The IntelliJ main-class configuration is the verified launch path for this checkout. `NETWORK_SETUP.md` and `.vscode/tasks.json` reference the `spring-boot:run` goal. Check Maven plugin resolution if using that goal.
- The Maven test suite lives in `src/test/java` under the same package as production code. It covers authentication, refresh tokens, cart and catalog services, store settings, order history, exception handling, and file storage. Generated output is under `target/`. Existing Maven warnings include duplicate Lombok declarations, an invalid `annotationProcessor` dependency scope, and unmapped MapStruct fields during compilation.
- In this Windows checkout, the generated `target/classes/application.properties` and `target/classes/static/admin.html` have sometimes had the read-only attribute set. Check the generated copies if Maven reports access denied during resource processing.
- If Mockito stalls while self-attaching in a restricted shell, pass `-DargLine=-javaagent:<path-to-mockito-core.jar>` to Maven using the resolved Mockito JAR from the local Maven cache. All 37 backend tests passed with JBR 25 and this launch option during the repository scan.

## Backend code map

Paths in this section are relative to `backend/ecommerce/src/main/java/com/notshahrad/ecommerce/`.

| Area | Where to start |
| --- | --- |
| HTTP and request validation | `controller/`, `controller/admin/`, and feature packages in `dto/`. Check `exception/GlobalExceptionHandler.java` and `dto/ErrorResponse.java` for error response conventions. |
| Business logic and persistence | Interfaces in `service/`, implementations in `service/impl/`, JPA entities in `entity/`, and Spring Data repositories in `repository/`. Common IDs, timestamps, and CRUD live in `base/`. Feature DTOs and MapStruct mappers typically live together. |
| Authentication | `controller/AuthController.java`, `security/config/AuthenticationService.java`, `security/config/SecurityConfig.java`, `security/jwt/JwtService.java`, `security/filter/JwtAuthenticationFilter.java`, and `service/impl/RefreshTokenServiceImpl.java`. |
| Catalog and inventory | `ProductController`, `ProductServiceImpl`, and `repository/impl/ProductRepositoryImpl.java` for product cards and filtering. Examine `ProductVariant`, `ProductPrice`, `ProductStock`, `StockMovement`, and their services together when changing stock or pricing. |
| Accounts and commerce | `ProfileController`, `CartController`, `OrderController`, and admin controllers for orders, order items, invoices, and invoice items. `OrderStatus` and `InvoiceStatus` define status values. |
| Store content and files | `ShowcaseItemController`, `StoreSettingsController`, `StoreSettingsServiceImpl`, `util/FileStorageService.java`, and `security/config/CorsConfig.java`. Store settings use a cached singleton. |

- Public catalog reads include categories, subcategories, product cards and details, showcase items, and store settings. Customer account flows use `/profile/me`, `/cart/me` and cart item routes, and `GET /order/me`. Admin management uses `/admin/*`. Check method-level authorization as well as the request matcher, especially for writes outside the `/admin` prefix.
- Auth uses bearer JWT access tokens and an HTTP-only refresh cookie. Admin login uses `/auth/login`, storefront login and signup use `/auth/store/login` and `/auth/store/signup`, and both clients have their own refresh handling. Follow the auth controller, service, and consuming frontend together when changing token or cookie behavior.
- `ProductStockType` distinguishes `SHARED` and `VARIANT` inventory. Product cards come from a custom SQL repository with stock, prices, filtering, and sorting. When changing the storefront, check the card and detail DTOs as well as entity CRUD.
- Product and showcase image writes and admin store-settings updates use multipart requests. Uploaded files are stored in `C:\Website Repository\Photos` by default and served at `/uploads/**`. Set `FILE_UPLOAD_DIR` to an absolute path to use a different directory. Both clients resolve returned image paths against the API base URL.
- Admin orders and invoices have separate item and status flows. Admin order progression is pending, confirmed, shipped, and delivered, with cancellation handled separately. The current storefront checkout flow ends at a server-side stock check. Order creation and payments remain unimplemented in that flow.

## Admin frontend

- `src/App.tsx` contains the routes. `src/components/auth/ProtectedRoute.tsx`, `src/context/AuthContext.tsx`, and `src/layout/` form the signed-in app shell. Start with `src/pages/*Management.tsx` for catalog, inventory, order, invoice, or store branding changes. TailAdmin examples and shared components also live in `src/pages/` and `src/components/`.
- The backend also has a standalone `src/main/resources/static/admin.html` document. The Vite admin application lives in `admin-frontend/`.
- [The API client](admin-frontend/src/services/apiService.ts) contains request and response types, authenticated requests, refresh handling, and endpoint methods. [TOKEN_REFRESH.md](admin-frontend/TOKEN_REFRESH.md) explains the intended refresh flow. Use the implementation as the source of truth for current behavior.
- Run `npm ci`, `npm run dev`, `npm run build`, or `npm run lint` from `admin-frontend/`. The build runs `tsc -b` before Vite.

## Storefront

- `src/main.tsx` installs the theme, auth, cart and error boundary providers. `src/App.tsx` maps the home page, catalog search, product detail, checkout, profile, login and signup routes. `src/layout/Layout.tsx` owns the shared storefront shell.
- `FrontPage.tsx` and `MiniShowcase.tsx` show curated and grouped products. `SearchProductsPage.tsx` and `ProductPage.tsx` use the card/detail API. `src/contexts/CartContext.tsx` owns cart state and `ProfilePage.tsx` loads profile and order history. `src/hooks/useStoreSettings.ts` loads storefront branding and settings.
- [The TypeScript API client](store-frontend/src/services/apiService.ts) and [API types](store-frontend/src/types/api.ts) define frontend contracts. Legacy same-name JavaScript and JSX files are still present for the API client, theme context, and auth buttons. The Vite resolver prefers `.tsx` and `.ts`; follow the active imports before editing a duplicate.
- i18next is initialized in `src/i18n/config.js`. Translation resources are in `src/locales/{fa,en,es,fr}/translation.json`. Persian is the default and fallback. See [the i18n guide](store-frontend/src/I18N_GUIDE.md) for translation changes and check RTL layouts. Some integration TODOs in [STRUCTURE.md](store-frontend/STRUCTURE.md) predate the code.
- Run `npm ci`, `npm run dev`, `npm run build`, `npm run type-check`, or `npm run lint` from `store-frontend/`. Its Vite build and TypeScript check are separate. A Node 22 release at or above 22.12 meets both frontends' locked Vite engine requirements.

## Working across applications

- When changing an API contract, trace the controller, DTO, mapper, service, and repository involved. Find consumers in both API clients and update their types and pages as needed. Pay particular attention to pagination, stock variants, decimal prices, and multipart writes.
- Use Maven for the backend. IntelliJ can generate `gradle.xml` migration metadata, which is ignored in both project settings directories. The root `.idea/misc.xml` links the Maven POM. Keep generated output and local credentials out of commits.
- No frontend test command or CI workflow was found in the repository. Use the package build, type-check, and lint scripts for relevant frontend changes and exercise the affected browser flow when available.
