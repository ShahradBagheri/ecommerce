# Ecommerce

A full-stack ecommerce platform with a customer storefront, a staff administration dashboard, and a shared REST API. The project supports multilingual shopping, catalog and inventory management, configurable checkout, and order fulfillment.

## Features

### Storefront

- Browse, search and filter products by category, subcategory and brand.
- View product details, variants, prices, availability and related products.
- Create an account, sign in, manage a profile and review order history.
- Manage a shopping cart and check out with configurable shipping fees and tax.
- Select a delivery location on an interactive map and choose an available delivery slot.
- Simulate payment approval, decline, retry and cancellation.
- Browse in Persian (default, RTL), English, Spanish or French.

### Administration

- Manage products, brands, categories, variants, prices and units.
- Track shared or variant-level inventory and stock movements.
- Manage orders, fulfillment statuses and invoices.
- Configure store branding, showcase content, sales settings and delivery schedules.
- Import catalog data from Excel and use searchable selectors for management forms.

**Payment status:** Checkout currently uses a beta payment simulation. No real money is collected. Stock is reserved for 15 minutes while payment is pending and released on cancellation or expiry. A live payment gateway is not yet integrated.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Backend | Java 17, Spring Boot 3.5.6, Spring Security, Spring Data JPA, Maven |
| Frontend | Angular 21, TypeScript, RxJS, Tailwind CSS |
| Database | PostgreSQL |
| Authentication | JWT access tokens and HTTP-only refresh cookies |
| Testing | JUnit, Mockito, Vitest, Playwright |
| Deployment | GitHub Actions, Nginx, systemd |

## Project structure

```text
backend/ecommerce/          Spring Boot API and database scripts
angular/
  projects/
    admin/                  Staff administration application
    storefront/             Customer-facing application
    shared/                 Shared frontend utilities
  tools/                    Frontend configuration scripts
  e2e/                      Browser tests
.github/workflows/          CI/CD workflows
deploy/                     VPS deployment configuration
```

The Angular applications are the only supported frontends. Both communicate with the same API and maintain separate browser sessions.

## Getting started

### Prerequisites

- JDK 17 (set `JAVA_HOME` if necessary)
- Node.js 22.12 or later within the Node 22 series and npm
- PostgreSQL (17 is used in the local development setup)
- Google Chrome for browser tests
- Git

The Maven wrapper supplies Maven; a separate Maven installation is not required.

### 1. Configure PostgreSQL and the backend

Start PostgreSQL and create an `ecommerce` database owned by a dedicated database user. From the repository root, copy the configuration template:

```powershell
Copy-Item backend/ecommerce/.env.example backend/ecommerce/.env
```

On Linux or macOS, use `cp` instead of `Copy-Item`.

Edit `backend/ecommerce/.env` with your local settings:

```dotenv
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/ecommerce
SPRING_DATASOURCE_USERNAME=your_database_user
SPRING_DATASOURCE_PASSWORD=your_database_password
JWT_SECRET=your_random_secret
```

Replace the placeholders before starting the API. Use a securely generated JWT secret of at least 32 bytes. Keep values unquoted and never commit the actual `.env` file.

Use different credentials for development and production. Keep production credentials in server-side environment files or GitHub Actions secrets, never in the Angular configuration or public source code. Do not commit logs, database backups, real customer records, uploaded customer files, or private keys. If a credential is ever committed, rotate or revoke it immediately; deleting the file in a later commit does not remove it from Git history.

Optional settings include `FILE_UPLOAD_DIR` (an absolute, writable path for uploaded images), `DELIVERY_TIMEZONE` (defaults to `Asia/Tehran`) and `DELIVERY_BOOKING_DAYS` (defaults to 30). Set an upload directory explicitly on non-Windows systems.

Hibernate creates and updates the database schema automatically. A fresh database does not include a populated catalog; existing databases should be backed up before applying schema changes.

### 2. Start the API

Open a terminal in the backend module:

```powershell
cd backend/ecommerce
.\mvnw.cmd spring-boot:run
```

On Linux or macOS, run `./mvnw spring-boot:run`. Alternatively, use the IntelliJ **Backend** run configuration (main class `com.notshahrad.ecommerce.EcommerceApplication`, working directory `backend/ecommerce`). Keep Lombok and MapStruct annotation processing enabled.

Check that the API and database are responding at <http://localhost:8080/showcase/all>. An empty JSON array is valid for a fresh database.

On its first PostgreSQL startup after upgrading, the API preserves showcase IDs and banner details, converts catalog selections into individual links, and keeps the original rows in `showcase_item_legacy`. Deploy the API and both Angular applications together. Use a pre-upgrade database backup if you need to restore the previous application version after the migration completes.

### 3. Start the Angular applications

In another terminal, from the repository root:

```sh
cd angular
npm ci
npm run dev:storefront
```

Start the admin in a separate terminal:

```sh
cd angular
npm run dev:admin
```

| Application | Local URL |
| --- | --- |
| Storefront | http://localhost:4200 |
| Admin | http://localhost:4201 |
| REST API | http://localhost:8080 |
| PostgreSQL | localhost:5432 |

For custom API addresses or map settings, copy `angular/.env.storefront.example` to `angular/.env.storefront` and `angular/.env.admin.example` to `angular/.env.admin`, then edit the relevant values. If `VITE_API_BASE_URL` is empty, the applications use the browser hostname on port 8080. Frontend configuration is public and must not contain credentials.

Customer accounts can be registered through the storefront. Admin access requires an account with the `ADMIN` role. Configure delivery hours and populate the catalog and inventory before testing checkout.

## Verification

Run backend checks from `backend/ecommerce`:

```powershell
.\mvnw.cmd test
.\mvnw.cmd verify
```

Use `./mvnw` on Linux or macOS. The unit tests do not replace a smoke test against PostgreSQL.

Run frontend checks from `angular`:

```sh
npm run lint
npm test
npm run build
npm run e2e
```

The browser suite uses controlled API responses. Test real authentication, checkout and fulfillment flows against a running development API before deploying.

## Deployment

The [CI/CD workflow](.github/workflows/ci-cd.yml) runs backend and Angular checks on pull requests and pushes to `main`. Production deployment is separately enabled through GitHub Actions configuration.

The backend produces an executable JAR. The Angular build produces separate static bundles at `angular/dist/storefront/browser` and `angular/dist/admin/browser`. Nginx serves the applications and proxies API requests; systemd manages the backend service.

The [deployment configuration](deploy/) includes the Nginx and systemd files. Use separate production and development databases, credentials and upload directories. Real payment processing requires an additional gateway integration.
