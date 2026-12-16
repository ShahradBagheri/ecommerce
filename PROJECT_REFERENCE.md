# Ecommerce project reference

## Which application owns a feature?

The two React apps provide the full storefront and admin interfaces. Both call the same Spring Boot API, which persists commerce data in PostgreSQL and serves uploaded media from disk. Two separately served Angular previews implement a subset of the React routes.

| Application | Start here | Default local port |
| --- | --- | --- |
| Customer storefront | [React routes](store-frontend/src/App.tsx), [providers](store-frontend/src/main.tsx), [API client](store-frontend/src/services/apiService.ts), [response and request types](store-frontend/src/types/api.ts) | 3002 |
| Staff admin | [React routes](admin-frontend/src/App.tsx), [management pages](admin-frontend/src/pages), [typed API client](admin-frontend/src/services/apiService.ts) | 5173 |
| API | [Maven module](backend/ecommerce/pom.xml), [controllers][controllers], [runtime settings](backend/ecommerce/src/main/resources/application.properties) | 8080 |
| Angular previews | [Customer routes](angular/projects/storefront/src/app/routes.ts), [admin routes](angular/projects/admin/src/app/routes.ts), [shared API address](angular/projects/shared/api-base.ts) | 4200 customer, 4201 admin |

## Follow a request

**Catalog browsing.** The React home page combines showcase content with newest, best-selling and subcategory product groups. Both `/products` and `/search` open the search page. Its client calls `getProductCards` with filters and paging and receives a Spring page of cards. The product page at `/product/:productId` requests a separate detail model with variants. For a list/detail discrepancy, follow the corresponding method in the storefront client through `ProductController` and `ProductServiceImpl`. Card filtering, stock, price and sorting also depend on the [custom product query](backend/ecommerce/src/main/java/com/notshahrad/ecommerce/repository/impl/ProductRepositoryImpl.java).

**Pricing and inventory.** Staff manage products, variants, prices, stocks, movement types and stock movements on separate pages. Prices have variant-specific effective dates. Price windows use inclusive dates. Price writes lock the variant, close an earlier open price the day before its successor starts, and reject other overlaps. For legacy overlapping rows, cards, details and carts select the active price with the latest start date, then the highest ID. Stock can belong to the product (`SHARED`) or variant (`VARIANT`). Saving a new movement resolves one stock owner and applies the movement type's direction to adjust stock. Editing a movement updates its record through a separate method. Trace these operations in `ProductPriceServiceImpl`, `StockMovementServiceImpl` and `ProductStockServiceImpl` under [service implementations][services].

**Sign-in and sessions.** Customer login and signup call `/auth/store/login` and `/auth/store/signup`. Staff login calls `/auth/login`. The API issues bearer access tokens and an HTTP-only refresh cookie. The React admin request wrapper attempts one refresh and retry on eligible 401/403 responses. The storefront auth context schedules expiry using the access token's expiration time. For a session issue, match the specific client's handling to [AuthController][auth] and the [JWT filter and security configuration][security].

**Cart and checkout.** [CartContext](store-frontend/src/contexts/CartContext.tsx) loads the signed-in user's cart, replaces its state with the cart returned by an add, and derives the badge count and subtotal from item quantities and prices. `POST /cart/add` merges repeated additions for the same variant. On add or quantity change, the [cart controller][cart] prices the entire edited line using the active sale price or base price and stores it as a decimal. Older clients may still send a price field, which the API ignores. A variant needs an active price for either write. Checkout rechecks the signed-in cart against current inventory through `POST /cart/me/check-stock`. This read-only check does not reserve stock. Completing the form creates neither an order nor a payment.

**Profile, orders and invoices.** The storefront profile reads and updates `/profile/me` and loads the customer's order history from `GET /order/me`. For staff actions, start at `OrderManagement.tsx` or `InvoiceManagement.tsx`, then follow its API client method into the [admin controllers][admin]. Invoices derive their customer from the linked order on every read. Older requests can still send a user ID, which is ignored. Orders and invoices each have their own item controller and status enum. Staff order progression is pending → confirmed → shipped → delivered, with cancellation handled separately.

**Branding, images and languages.** Staff store management updates settings with multipart requests. The storefront reads branding through [useStoreSettings](store-frontend/src/hooks/useStoreSettings.ts). Product and showcase images also use multipart writes. The backend stores images in `C:\Website Repository\Photos` by default and serves them at `/uploads/**`. Set `FILE_UPLOAD_DIR` to an absolute path for another location. Clients resolve returned image paths against the API base. For storefront text or direction changes, start with [i18next initialization](store-frontend/src/i18n/config.js) and the [four locale resources](store-frontend/src/locales). Persian is the default and fallback.

## How stock is stored

PostgreSQL holds the current balance in `product_stock.quantity`. The [ProductStock entity](backend/ecommerce/src/main/java/com/notshahrad/ecommerce/entity/ProductStock.java) maps the quantity as a Java `BigDecimal` initialized to zero. It has two one-to-one associations. The normal creation paths populate one owner per row, according to the product's `productStockType`.

| Mode | How the row is created | What the quantity means |
| --- | --- | --- |
| `SHARED` | Saving a new product creates one zero-balance row with `product_id` set and `product_variant_id` empty. | All variants draw from the product's base units. With 23 units on hand, a variant requiring 5 units per pack has 4 whole packs available. |
| `VARIANT` | Saving each new variant creates its own zero-balance row with `product_variant_id` set and `product_id` empty. The variant links back to its product. | The quantity is already in units of that variant. A balance of 6 means the cart can request up to 6 of that variant. |

**Balance changes.** Store Management lets staff enable `allowNegativeStock` for admin inventory writes. It defaults to false. Disabling it blocks further withdrawals below zero while allowing receipts against an existing deficit. Customer cart and checkout checks always require the requested stock. Admin stock updates can replace the balance directly. Increases and decreases apply a signed decimal amount to the current balance in a single database update, so concurrent adjustments accumulate. A new [stock movement](backend/ecommerce/src/main/java/com/notshahrad/ecommerce/service/impl/StockMovementServiceImpl.java) records its product or variant, decimal amount and movement type in `stock_movement`. Creating the movement and applying its direction to the balance run in one transaction. If either write fails, both roll back. Direct adjustments do not create a movement, and editing an existing movement does not recalculate the balance. Summing movement history can therefore give a different result from the stored quantity.

**Availability reads.** The [product-card SQL](backend/ecommerce/src/main/java/com/notshahrad/ecommerce/repository/impl/ProductRepositoryImpl.java) looks up both stock owners for each currently priced variant. A shared product needs enough base units for one pack of that variant. A variant-owned balance needs at least one unit. The card prefers an available variant, then the lowest effective price. A missing balance counts as unavailable and the priced product still appears. For shared stock, the [cart controller][cart] sums the base units required by every cart line for that product, counting the edited line at its proposed quantity. Variant-owned stock is checked independently. Adding an item leaves the balance unchanged.

**Changing stock mode.** The [product update](backend/ecommerce/src/main/java/com/notshahrad/ecommerce/service/impl/ProductServiceImpl.java) saves the mode and converts its balances in one transaction. Switching to shared adds up each variant quantity multiplied by its base-unit amount. Switching to variant allocates the shared balance once, to the smallest pack size that can represent it exactly at two decimal places (lowest variant ID breaks ties). Each other variant keeps its existing balance or starts at zero. For example, 15 shared base units become 7.50 units of a size-2 variant. Cart quantities are whole numbers, so 7 are immediately orderable. The conversion preserves total base units but does not reconstruct the previous split among variants. If a nonzero balance cannot be represented exactly, the update rolls back. See the [conversion methods](backend/ecommerce/src/main/java/com/notshahrad/ecommerce/service/impl/ProductStockServiceImpl.java) and [stock regression tests](backend/ecommerce/src/test/java/com/notshahrad/ecommerce/service/impl/CatalogStockTest.java).

**Manual row creation.** The admin stock-save endpoint takes a different path from automatic product and variant creation. Its [request mapper](backend/ecommerce/src/main/java/com/notshahrad/ecommerce/dto/productstock/ProductStockMapper.java) ignores both owner associations, while the stock service's generic save method requires both. As written, manual creation fails the service's owner validation.

## Angular migration

The customer preview implements login, signup, profile and checkout, with the root redirecting to checkout. The admin preview implements sign-in, guarded unit management and a fallback page, with the root redirecting to units. Both use the existing API. Each preview has a separate browser origin and session from its React counterpart. Consult the [route-by-route progress checklist](MIGRATION_PROGRESS.md) for missing features and live acceptance work, and the [Angular architecture guide](ARCHITECTURE.md) for build configuration, test suites and deployment.

## Existing account data

Before deploying these changes on an existing PostgreSQL database, run [the account migration](backend/ecommerce/db/normalize-account-identifiers.sql) with the application stopped. It trims usernames, lowercases and trims optional emails, strips phone formatting, and installs one unique constraint per identifier. Duplicate normalized values abort the transaction so account ownership can be reviewed. Fresh Hibernate-created schemas receive the constraints from the User mapping.

## Running and checking a change

| Working directory | Development and verification |
| --- | --- |
| `backend/ecommerce` | Start PostgreSQL, supply the local settings described in [AGENTS.md](AGENTS.md), then launch the IntelliJ **Backend** configuration. Run `.\mvnw.cmd test` on Windows. A GET to `http://localhost:8080/showcase-item/all` exercises the database path. An empty array is valid. |
| `store-frontend` | Install with `npm ci`, start with `npm run dev`. Run `npm run type-check`, `npm run build` and `npm run lint`. Edit the active TypeScript client when same-name legacy JavaScript files exist. |
| `admin-frontend` | Install with `npm ci`, start with `npm run dev`. Run `npm run build` (includes TypeScript) and `npm run lint`. |
| `angular` | Install with `npm ci`. Run `npm run dev:storefront` or `npm run dev:admin`. Checks include `npm run build`, `npm run lint`, `npm test` and `npm run e2e`. The browser suite uses controlled API responses. |

For an API contract change, trace the controller's request and response [DTOs and mappers][dto], its service, and the repository query. Search for the endpoint in both React clients and the implemented Angular features. For local port, hostname or upload URL issues, see [NETWORK_SETUP.md](NETWORK_SETUP.md).

[controllers]: backend/ecommerce/src/main/java/com/notshahrad/ecommerce/controller
[admin]: backend/ecommerce/src/main/java/com/notshahrad/ecommerce/controller/admin
[auth]: backend/ecommerce/src/main/java/com/notshahrad/ecommerce/controller/AuthController.java
[cart]: backend/ecommerce/src/main/java/com/notshahrad/ecommerce/controller/CartController.java
[services]: backend/ecommerce/src/main/java/com/notshahrad/ecommerce/service/impl
[security]: backend/ecommerce/src/main/java/com/notshahrad/ecommerce/security
[dto]: backend/ecommerce/src/main/java/com/notshahrad/ecommerce/dto
