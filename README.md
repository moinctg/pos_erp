# POS ERP — AI-Powered Cooperative Society & Super Shop Management System

A comprehensive ERP system for cooperative societies and super shops with 500+ members, featuring a member storefront, mobile apps, real gateway integrations, and enterprise-grade features. Built with FastAPI + Next.js + PostgreSQL + Docker.

---

## Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 20+ (local dev)
- Python 3.12+ (local dev)

### Using Docker

```bash
cd docker
docker compose up -d
```

| Service | URL |
|---------|-----|
| Admin Panel | http://localhost:3000 |
| Storefront  | http://localhost:3001 |
| API         | http://localhost:8000 |
| API Docs    | http://localhost:8000/docs |
| MinIO Admin | http://localhost:9001 |

### Initial Admin Setup

```bash
# Register admin
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","email":"admin@pos-erp.com","password":"Admin@123","full_name":"System Admin","phone":"01700000000","role":"admin"}'

# Login to get JWT token
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin@123"}'
```

**Default credentials:** `admin` / `Admin@123` / `admin@pos-erp.com`

### Seed Data

```bash
# Run all seed scripts
docker exec pos_erp_api python scripts/init_and_seed.py

# Or individually:
# python scripts/seed_admin.py
# python scripts/seed_company_accounts.py
# python scripts/seed_master_data.py
# python scripts/seed_bd_products.py
# python scripts/seed_members.py
```

**Seed output:** 1 admin user, 1 company, 17 accounts, 20 brands, 3 warehouses, 5 vendors, 24 categories, 603+ products, 10 members, 10 member cards.

---

## Recent Changes

### 1. Mandatory-field markers (`***`) & relaxed validation in admin forms

All admin module forms now follow a single convention:

- **Truly mandatory fields** are marked with `***` next to the label *and* keep the HTML `required` attribute (products name/category/price, categories name, vendors company/phone, members full name/phone, inventory product/warehouse/quantity, budgets account/amount, users credentials, etc.).
- **Optional fields** no longer carry the `required` attribute — they may be left blank (coupons min-purchase/max-discount, delivery notes, product SKU, brand/unit details, addresses, etc.).

Applied fix: product **SKU** label no longer shows `*` (it is optional and auto-generated as `SKU-<timestamp>` when left empty). See `frontend-admin/src/app/(dashboard)/products/page.tsx`.

### 2. Products & categories CRUD + image upload verified

Verified end-to-end wiring (frontend ↔ backend):

- **Products**: create / edit / delete / toggle-active, plus per-product image upload (`POST /products/{id}/image`) and gallery management. Backend routes in `backend-api/app/api/endpoints/products.py`.
- **Categories**: create / edit / delete, plus image upload (`POST /categories/{id}/image`). Category CRUD lives under the `/products/categories/...` routes; frontend in `frontend-admin/src/app/(dashboard)/categories/page.tsx`.
- **Image upload** uses multipart `file` with `Authorization: Bearer <token>`; deletes replace/remove the stored object. Entry point `validate_image` / `upload_image` / `delete_file` in `backend-api/app/services/storage.py`.

### 3. POS now requires customer user info on every order

- **Frontend** (`frontend-admin/src/app/(dashboard)/pos/page.tsx`): checkout is blocked unless a verified member is selected **or** customer Name + Phone are filled (`Customer Info` section now labels `Name *` / `Phone *`).
- **Backend** (`backend-api/app/api/endpoints/pos.py`, `create_order`): returns `400 Customer information is required...` unless `customer_name` and `customer_phone` are present OR a verified active member is attached. Previously only credit orders required a member.

### 4. Admin-managed flash sale / hot sale / dynamic storefront banners

New **Storefront Management** admin page (`/storefront`, roles admin/manager) that controls everything shown on the member storefront homepage:

- **Hero / Hot Sale / Dynamic Info banners** — create, edit, delete, toggle, reorder via section (`hero` / `hot_sale` / `info`), title, subtitle, CTA, link, gradient, emoji.
- **Flash sale** — set the countdown end time and add discounted products (flash price, stock left / total).

New backend modules:

- `backend-api/app/models/storefront.py` — `StoreBanner`, `FlashSaleConfig`, `FlashSaleItem` (created automatically via `init_db`).
- `backend-api/app/api/endpoints/storefront.py` — admin CRUD router `/api/v1/storefront/**` (gated by `promotion:*` — already granted to admin & manager).
- Public read endpoints for the storefront (no auth):
  - `GET /api/v1/ecommerce/banners` — active banner slides.
  - `GET /api/v1/ecommerce/flash-sale` — active flash sale with discounted products.

Member storefront (`frontend-member`):

- `HeroBanner.tsx`, `FlashSale.tsx`, and the new `PromoStrip.tsx` fetch live data and **fall back to the previous hard-coded content** when no admin content exists (or on API failure), so the homepage never renders empty.

---

## Features

### Core Platform
- **Authentication**: JWT login/register, role-based access (admin/manager/cashier/accountant/delivery/inventory/member), MFA (TOTP via pyotp), SSO (Google/Microsoft/GitHub/Facebook)
- **Multi-Company**: Parent/subsidiary hierarchy, inter-company transactions, consolidated reporting, Bangla/English legal names
- **Audit Logging**: Full audit trail of all CRUD operations, logins, exports with action enums

### Member Management
- Self-registration portal with KYC document upload (NID, passport, etc.), document verification workflow
- Digital membership cards (credit-card format: 85.6mm×53.98mm) with QR codes linking to public profile
- Family information tracking, monthly contribution tracking with history
- **Monthly Purchase Obligation**: Auto-tracks every member's monthly minimum purchase (default ৳100), compliance reports, non-compliant member lists, waive capability
- Loyalty points system with earn/redeem/expire transactions
- Credit limit management
- Enterprise fields: alt phone, marital status, blood group, employer name, monthly income, nominee info (name/phone/relation), bank details (name/account), bKash/Nagad numbers, referral tracking, credit balance
- Public member profile page (no-auth, accessible via QR scan)

### Point of Sale (POS)
- Session management (open/close with cash counts)
- Barcode scanning support
- Multiple payment methods (Cash, Mobile Banking/bKash/Nagad, Card, Member Credit, Bangla QR)
- Hold/Recall orders — place orders on hold and resume later
- Split payments — divide payment across multiple methods
- Invoice generation and receipt/boucher printing with auto-print
- Real-time inventory deduction
- Member verification with special pricing (member_price field)
- Customer info collection: name, phone, email, address, birthday, gender, notes before checkout
- Cash Calculator: cash received input with automatic change calculation

### Products & Categories
- Product CRUD with SKU, barcode, images, variants
- Category management with image upload, icon, color, parent-child hierarchy (tree), subcategories
- Brand and unit management (inline creation from product form)
- Auto-SKU generation when left blank
- CSV bulk import for products and categories
- Product types: grocery, vegetable, fish, meat, household, electronics
- Enterprise fields: HS code, origin country, dimensions (L×W×H), shelf life, storage instructions, nutritional info, ingredients, barcode type, MOQ, reorder point/quantity, meta SEO tags, product tags, digital/serial/batch flags
- Product barcode lookup endpoint

### Inventory Management
- Multi-warehouse support with CRUD
- Stock tracking with quantity, available/reserved/reorder levels
- Batch and expiry tracking with critical/warning/notice alerts
- Reorder level alerts with auto-reorder PO generation
- Stock movements: purchase, sale, return, adjustment, transfer, damage
- ABC Analysis: Pareto classification (A=70% revenue, B=20%, C=10%)
- Physical Count: system-generated count sheets with adjustment workflow
- Expiry Alerts: Critical (7 days), Warning (30 days), Notice with action recommendations
- Low stock alerts dashboard endpoint

### Purchases
- Purchase orders with full approval workflow: **Draft → Submit → Pending → Approve → Approved → Receive → Received**
- Goods receipt with auto-stock-update, receipt number generation (GRN format)
- Partial receive support (PARTIALLY_RECEIVED status), cancel at any non-final stage
- Auto-reorder: Generate POs automatically from low stock alerts
- Purchase Returns: full reversal with stock deduction and vendor balance update
- Supplier comparison engine with weighted scoring (quality/delivery/price/communication)
- Vendor scorecard with tier system (Platinum/Gold/Silver/Bronze)
- Vendor performance dashboard: total orders, total spent, quality/delivery/price ratings
- Vendor enterprise fields: alt phone, website, fax, postal code, country, BIN/VAT numbers, bank details (name/account/routing), credit limit, lead time, min order amount, quality & communication ratings

### Accounting
- Double-entry bookkeeping with debit/credit validation
- Chart of accounts (17 default accounts: assets/liabilities/equity/revenue/expense)
- Trial balance, Profit & Loss, Balance sheet, Cash book reports
- Sales and purchase ledgers with running balance
- AR Aging: receivables bucketed 0-30, 31-60, 61-90, 90+ days
- AP Aging: payables aging with overdue vendor tracking
- Financial Ratios: current ratio, quick ratio, D/E, profit margin, ROE
- Budget vs actual variance reports with budget scenarios
- Multi-currency FX conversion (10 currencies, auto-fetch rates from external API)

### Orders
- Order creation from both POS and eCommerce
- Order tracking (order number + phone, no login required)
- Status flow: pending → confirmed → packing → delivering → delivered
- Cancellation support
- Order management with search, filter, pagination
- Invoice generation (HTML and JSON formats)

### Payments
- Multi-gateway support: SSLCommerz, bKash, Nagad, Rocket, Bangla QR
- Payment initiation, status checking, IPN handling
- Payment transactions history with gateway filtering
- Fake payment simulation for testing
- POS split payment across multiple methods

### Delivery and Logistics
- Delivery order assignment to delivery boys
- Real-time GPS location tracking (lat/lng updates)
- Dynamic delivery charge calculation (free >৳1000, half >৳500, flat ৳50)
- Status flow: packing → delivering → delivered
- Route optimization (area-based grouping)
- Delivery dashboard with pending/in-transit/completed stats
- Public order tracking by order number + phone

### eCommerce Storefront
- Modern landing page with motion design (Hero, Features, Stats, Testimonials, CTA)
- Product catalog with category filter, search, sort, grid/list toggle
- Quick view / add to cart with quantity selector
- Product wishlist (member-specific, add/remove/list)
- Product reviews and ratings (1-5 stars with comments, reported-by tracking)
- Related products ("also bought" co-occurrence analysis)
- Member-specific pricing (member_price vs selling_price)
- Coupon/Promo Engine: percentage or fixed discount, min purchase, max discount, usage limits
- Loyalty points and cashback display
- Shopping cart with coupon application
- Checkout: delivery method (pickup/delivery), address selection, payment gateway selection
- Product comparison page (localStorage-based)
- Guest/customer registration and login
- Account dashboard, order history, address book, wishlist, vouchers
- Public member profile page (via QR code scan)
- Notifications inbox
- Payment success/fail/cancel pages
- Invoice printing

### CRM and Marketing
- Campaign management (draft → scheduled → sending → sent)
- Multi-channel notifications (SMS/Email/WhatsApp/Push via abstraction layer)
- Member Lifetime Value (LTV) ranking with tier (platinum/gold/silver/bronze)
- Churn Risk Prediction: score-based risk levels (critical/high/medium/low)
- RFM Segmentation: Champions, loyal, potential, at-risk, new, lost
- Auto-responders: event-triggered drip campaigns (birthday, inactivity, order placed, etc.)
- Birthday and renewal reminders with auto-generated notifications
- Customer 360 view: comprehensive member data with purchase history
- Dynamic pricing recommendations per product
- Route optimization for delivery

### Mobile Apps
- **Member App** (Expo React Native): product browsing, cart, checkout, order history, account
- **Delivery App** (Expo React Native): available orders, accept deliveries, status flow, GPS update

### AI Features
- Smart dashboard with natural language queries (LangChain + OpenAI via microservice)
- Sales forecasting with trend/seasonal detection per product
- Inventory stockout prediction
- Reorder suggestions based on low stock
- Supplier weighted scoring and recommendations
- Seasonal trend analysis with date range filtering

### Security and Compliance
- Password hashing (bcrypt), JWT access/refresh tokens, MFA (TOTP via pyotp)
- Rate limiting (slowapi), security headers, CORS
- SSO / OAuth2 (Google, Microsoft, GitHub, Facebook) with connection management
- SOC 2 Checklist: 8-category, 42-control readiness assessment
- Sentry error tracking, Prometheus metrics
- Full audit logging with action types

### Integrations
- EDI: X12 parser for 850 (PO), 810 (Invoice), 856 (ASN) with document storage
- Real Gateways: SMTP email, Twilio SMS, Twilio WhatsApp via abstraction layer
- MinIO/S3 file storage for KYC documents, product images
- RabbitMQ message queue for async processing
- WebSocket for real-time notifications (connection status endpoint)

### Additional Modules
- **Subscriptions**: recurring orders with weekly/monthly frequency, auto-pay, pause/cancel
- **Coupons**: promo code engine with percentage/flat discount, min purchase, max discount, usage limits, active/inactive toggle
- **Currency**: multi-currency FX rate management with auto-fetch, converter tool
- **EDI**: Electronic Data Interchange document upload, parsing, and storage
- **Settings**: company profile, general config, POS settings (thermal format, printer), barcode label config
- **Insights**: business intelligence with sales trends, member segments, top products, customer 360 view, personalized recommendations, dynamic pricing

---

## Reports (20 reports)

| Module | Reports |
|--------|---------|
| **Dashboard** | KPI summary, top products, revenue chart, AI query, AI forecast, AI inventory alerts, AI supplier recommendations, AI trends |
| **Sales** | Date-wise sales (daily/weekly/monthly), hourly sales pattern, payment method breakdown, daily comparison (today vs yesterday, week vs week) |
| **Products** | Product sales with profit, top selling products, low stock alert, expiring soon, products by category |
| **Categories** | Category-wise sales (revenue, items, avg price), products by category (count, stock value) |
| **Members** | Member purchase history, top members (by spending), member summary (total/active/pending, purchases, contributions) |
| **Inventory** | Stock movements (all in/out), inventory summary (total, low stock, out of stock, value), ABC analysis, expiry alerts |
| **Purchases** | Purchase summary (total POs, received, pending, cancelled, daily trend), purchase by vendor |
| **Accounting** | Trial balance, P&L, balance sheet, cash book, sales/purchase ledgers, AR aging, AP aging, financial ratios, budget vs actual |
| **Profit & Loss** | Total revenue, COGS, gross profit, profit margin %, total purchases in period |
| **Cashier** | Per-cashier total orders, total sales, avg order value, discounts given |
| **CRM** | LTV ranking, churn risk, RFM segments, birthday/renewal lists |

---

## Data Backup & Restore

Automatic, continuous backup for **both the POS ERP and eCommerce systems** (they share one PostgreSQL database, so a backup covers everything).

### How backups work

| Mode | Trigger | When |
|------|---------|------|
| **Scheduled** | `BACKUP_INTERVAL_HOURS` (default `6`) | A full backup is written every N hours |
| **On-write** | `BACKUP_ON_MUTATION` (default `true`) | Any write request (POST/PUT/PATCH/DELETE by any user) marks data as changed; a full backup is written once the debounce window (`BACKUP_MUTATION_DEBOUNCE_MINUTES`, default `30`) has passed since the last backup |
| **Manual** | Any logged-in user with `backup:write` permission calls `POST /backups` | On demand |
| **Retention** | `BACKUP_RETENTION_DAYS` (default `30`) | Old backups are auto-deleted (see cleanup) |

### Backup path

The backup directory is configurable via `BACKUP_PATH`:

- **Docker (dev):** `../backups` is bind-mounted from the host to `/app/backups` inside the container → files appear in the repo `backups/` folder.
- **Docker (prod):** a named `backup_data` volume is mounted at `/app/backups`.
- **Local dev:** `backups/` relative to the backend working directory (configurable).

Backup files follow the naming convention `pos_erp_<scope>_backup_<timestamp>.<ext>`, where `<scope>` is `full`, `pos`, or `ecommerce`.

**Formats:**
- **`pg_dump` custom format (`.dump`)** — used when `pg_dump`/`pg_restore` are available (installed in the backend Docker image). Full PostgreSQL dump, supports automated restore.
- **Gzipped JSON fallback (`.json.gz`)** — used when `pg_dump` is not installed. Row-level dump of every table (or the scoped tables). Archival/download only; not auto-restorable.

### Backup API

All endpoints are under `/api/v1` and require a JWT token. Permissions: `backup:read`, `backup:write`, `backup:restore`, `backup:delete` (granted to **admin** and **manager** by default; any user can be granted access via the RBAC permission matrix).

| Method | Path | Description |
|--------|------|-------------|
| GET | `/backups` | List all backups (name, size, scope, created_at, format) |
| GET | `/backups/status` | Backup config, last backup, disk usage, mutation counter |
| POST | `/backups` | Create a backup. Body: `{"scope": "full"\|"pos"\|"ecommerce", "reason": "manual"}` |
| GET | `/backups/{name}/download` | Download a backup file |
| POST | `/backups/restore` | Restore a `.dump` backup. Body: `{"filename": "pos_erp_full_backup_....dump"}` |
| POST | `/backups/cleanup` | Run retention cleanup now |
| DELETE | `/backups/{name}` | Delete a single backup |

### Example usage

```bash
# Login to get a token
TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin@123"}' | python -c "import sys,json;print(json.load(sys.stdin)['access_token'])")

# Create a full backup (any user with backup:write)
curl -X POST http://localhost:8000/api/v1/backups \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"scope":"full","reason":"manual"}'

# List backups
curl http://localhost:8000/api/v1/backups -H "Authorization: Bearer $TOKEN"

# Backup status
curl http://localhost:8000/api/v1/backups/status -H "Authorization: Bearer $TOKEN"

# Download the latest backup
curl -OJ http://localhost:8000/api/v1/backups/pos_erp_full_backup_YYYYMMDD_HHMMSS.dump/download \
  -H "Authorization: Bearer $TOKEN"

# Restore (DANGEROUS — overwrites current data, admin only)
curl -X POST http://localhost:8000/api/v1/backups/restore \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"filename":"pos_erp_full_backup_YYYYMMDD_HHMMSS.dump"}'
```

### Configuration (.env)

```bash
BACKUP_ENABLED=true
BACKUP_PATH=backups            # docker: /app/backups
BACKUP_INTERVAL_HOURS=6        # scheduled full backup interval
BACKUP_ON_MUTATION=true        # backup after user write activity
BACKUP_MUTATION_DEBOUNCE_MINUTES=30
BACKUP_RETENTION_DAYS=30       # auto-delete older backups
BACKUP_AUTO_CLEANUP=true
BACKUP_CLEANUP_INTERVAL_HOURS=24
BACKUP_VERIFY_PG_TOOLS=true
```

### Implementation notes

- Backup engine: `backend-api/app/services/backup_service.py`
- API routes: `backend-api/app/api/endpoints/backups.py`
- Scheduler runs inside the FastAPI lifespan (`app/main.py`) and wakes every minute.
- Every write request increments a mutation counter in `app/core/middleware.py`; the scheduler uses it to decide when a post-write backup is due.
- Backup creation/restore are audit-logged (`audit_logs` table).
- Backup files are excluded from Git (`.gitignore`).

---

## API Endpoints (100+)

### Authentication (`/api/v1/auth`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/login` | Login with username/password, returns JWT tokens |
| POST | `/auth/login/mfa` | Login with TOTP code for MFA-enabled accounts |
| POST | `/auth/register` | Register a new admin/staff user |
| POST | `/auth/refresh` | Refresh expired access token |
| POST | `/auth/mfa/setup` | Generate MFA secret + QR code |
| POST | `/auth/mfa/enable` | Enable MFA after TOTP verification |
| POST | `/auth/mfa/disable` | Disable MFA |
| GET | `/auth/mfa/status` | Check MFA status |
| GET | `/auth/mfa/qrcode` | Get MFA QR code image |

### Members (`/api/v1/members`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/members/` | List members (paginated, searchable, filterable) |
| GET | `/members/{id}` | Get single member details |
| GET | `/members/{id}/card` | Get member card data with purchase stats |
| POST | `/members/` | Create member with auto-generated card |
| PUT | `/members/{id}` | Update member info |
| POST | `/members/{id}/approve` | Approve pending member registration |
| POST | `/members/{id}/family` | Add family member |
| GET | `/members/{id}/contributions` | List contribution history |
| POST | `/members/{id}/contributions` | Record a contribution |
| POST | `/members/register` | Self-register as new member (public) |
| POST | `/members/{id}/documents` | Upload KYC document |
| GET | `/members/{id}/documents` | List uploaded documents |
| POST | `/members/{id}/documents/{doc_id}/verify` | Verify/reject a document |
| POST | `/members/login` | Member login (phone + membership number) |
| GET | `/members/me` | Get current member profile |
| PUT | `/members/me` | Update current member profile |
| GET | `/members/me/contributions` | Get own contributions |
| **POST** | **`/members/{id}/points`** | **Add/remove loyalty points with reason (audit logged)** |
| **GET** | **`/members/{id}/points/logs`** | **Paginated points adjustment history** |
| **PUT** | **`/members/{id}/credit`** | **Update credit limit/balance with reason (audit logged)** |
| **GET** | **`/members/{id}/credit/logs`** | **Paginated credit change history** |

### Monthly Obligation (`/api/v1/members/monthly-obligation`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/members/monthly-obligation/check/{member_id}` | Check obligation for a member |
| GET | `/members/monthly-obligation/report` | Full obligation report |
| GET | `/members/monthly-obligation/summary` | Obligation summary stats |
| POST | `/members/monthly-obligation/waive/{obligation_id}` | Waive an obligation |
| GET | `/members/monthly-obligation/non-compliant` | List non-compliant members |
| POST | `/members/monthly-obligation/set-minimum` | Set minimum purchase amount (persistent via system_settings, default ৳100) |

### Products (`/api/v1/products`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/products/` | List products (search, filter, paginate) |
| GET | `/products/{id}` | Get single product |
| GET | `/products/barcode/{barcode}` | Lookup product by barcode |
| POST | `/products/` | Create product (auto-SKU, inline brand/unit) |
| PUT | `/products/{id}` | Update product |
| DELETE | `/products/{id}` | Delete product |
| GET | `/products/{id}/variants` | List product variants |
| POST | `/products/{id}/variants` | Create variant |
| PUT | `/variants/{variant_id}` | Update variant |
| DELETE | `/variants/{variant_id}` | Delete variant |
| GET | `/products/categories` | List categories |
| POST | `/products/categories` | Create category |
| PUT | `/products/categories/{category_id}` | Update category |
| DELETE | `/products/categories/{category_id}` | Delete category |
| POST | `/products/categories/upload` | CSV import categories |
| GET | `/products/brands` | List brands |
| POST | `/products/brands` | Create brand |
| PUT | `/products/brands/{brand_id}` | Update brand |
| GET | `/products/units` | List units |
| POST | `/products/units` | Create unit |
| POST | `/products/upload` | CSV import products |

### Inventory (`/api/v1/inventory`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/inventory/warehouses` | List warehouses |
| POST | `/inventory/warehouses` | Create warehouse |
| PUT | `/inventory/warehouses/{id}` | Update warehouse |
| GET | `/inventory/stock` | List stock levels |
| GET | `/inventory/stock/{product_id}` | Get stock for product |
| POST | `/inventory/stock-in` | Stock in |
| POST | `/inventory/stock-out` | Stock out |
| POST | `/inventory/transfer` | Transfer between warehouses |
| POST | `/inventory/adjust` | Stock adjustment |
| POST | `/inventory/reorder-level` | Set reorder level |
| GET | `/inventory/movements` | List stock movements |
| GET | `/inventory/batches` | List batches |
| POST | `/inventory/batches` | Create batch |
| GET | `/inventory/low-stock-alerts` | Low stock alerts |
| GET | `/inventory/abc-analysis` | ABC Pareto analysis |
| POST | `/inventory/physical-count` | Generate count sheets |
| POST | `/inventory/physical-count-adjust` | Adjust from physical count |
| GET | `/inventory/expiry-alerts` | Expiry alerts |
| GET | `/inventory/auto-reorder-suggestions` | Auto-reorder suggestions |

### Purchases (`/api/v1/purchases`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/purchases/` | List purchase orders |
| GET | `/purchases/{po_id}` | Get single PO |
| POST | `/purchases/` | Create PO (auto PO number) |
| PUT | `/purchases/{po_id}` | Update draft/pending PO |
| POST | `/purchases/{po_id}/submit` | Submit DRAFT → PENDING |
| POST | `/purchases/{po_id}/approve` | Approve PENDING → APPROVED |
| POST | `/purchases/{po_id}/receive` | Receive goods (auto-stock-update) |
| POST | `/purchases/{po_id}/cancel` | Cancel PO |
| DELETE | `/purchases/{po_id}` | Delete PO (not received) |
| POST | `/purchases/auto-reorder` | Auto-generate POs from low stock |
| POST | `/purchases/return` | Return goods to vendor |
| GET | `/purchases/vendors/performance` | Vendor performance dashboard |
| GET | `/purchases/comparison/suppliers` | Supplier comparison engine |

### POS (`/api/v1/pos`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/pos/sessions` | Open POS session |
| GET | `/pos/sessions` | List sessions |
| POST | `/pos/sessions/{id}/close` | Close session with cash count |
| POST | `/pos/orders` | Create POS order |
| GET | `/pos/orders` | List POS orders |
| GET | `/pos/orders/{id}` | Get POS order |
| GET | `/pos/orders/{id}/boucher` | Get receipt/boucher |
| GET | `/pos/today/summary` | Today's POS summary |
| POST | `/pos/orders/{id}/hold` | Hold an order |
| POST | `/pos/orders/recall` | Recall held orders |
| POST | `/pos/orders/{id}/resume` | Resume held order |
| GET | `/pos/orders/hold` | List held orders |
| POST | `/pos/orders/{id}/cancel` | Cancel POS order |
| POST | `/pos/split-payment/{id}` | Split payment across methods |

### Orders (`/api/v1/orders`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/orders/` | List orders |
| POST | `/orders/` | Create order |
| GET | `/orders/{id}` | Get order details |
| GET | `/orders/track` | Track order (order number + phone) |
| **POST** | **`/orders/{id}/cancel`** | **Cancel pending/confirmed order (stock restoral, audit log)** |
| **POST** | **`/orders/{id}/reorder`** | **Re-create order from completed order (one-click reorder)** |

### Payments (`/api/v1/payments`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/payments/initiate` | Initiate payment |
| POST | `/payments/bangla-qr/initiate` | Bangla QR initiation |
| GET | `/payments/bangla-qr/status/{trx_id}` | Bangla QR status |
| GET | `/payments/status/{trx_id}` | Payment status |
| GET | `/payments/success` | Payment success callback |
| GET | `/payments/fail` | Payment fail callback |
| POST | `/payments/ipn` | IPN webhook |
| GET | `/payments/sslcommerz/status` | SSLCommerz status |
| GET | `/payments/gateways` | List payment gateways |
| GET | `/payments/transactions` | Payment transactions history |
| POST | `/payments/fake-simulate` | Fake payment simulation |
| GET | `/payments/{order_id}/invoice` | Get order invoice (HTML) |
| GET | `/payments/{order_id}/invoice/json` | Get order invoice (JSON) |

### eCommerce (`/api/v1/ecommerce`) — Public (no auth)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/ecommerce/products` | Public product listing (sort, min_price, max_price, rating) |
| **GET** | **`/ecommerce/products/suggest`** | **Live search autocomplete (2+ chars)** |
| GET | `/ecommerce/products/{id}` | Single product details |
| GET | `/ecommerce/products/{id}/related` | Related products |
| GET | `/ecommerce/categories` | Category list |
| POST | `/ecommerce/checkout` | Guest checkout (COD, bkash, nagad, rocket, sslcommerz, credit) |
| GET | `/ecommerce/reviews/{product_id}` | Product reviews |
| **POST** | **`/ecommerce/back-in-stock/{product_id}`** | **Notify me when back in stock** |
| GET | `/ecommerce/members/{member_id}/profile` | Public member profile |

### eCommerce (`/api/v1/ecommerce`) — Member Auth
| Method | Path | Description |
|--------|------|-------------|
| GET | `/ecommerce/wishlist` | List wishlist |
| POST | `/ecommerce/wishlist/{product_id}` | Add to wishlist |
| DELETE | `/ecommerce/wishlist/{product_id}` | Remove from wishlist |
| POST | `/ecommerce/reviews/{product_id}` | Submit review |
| GET | `/ecommerce/my/wishlist` | My wishlist |
| POST | `/ecommerce/my/wishlist/{product_id}` | Add to my wishlist |
| DELETE | `/ecommerce/my/wishlist/{product_id}` | Remove from my wishlist |
| GET | `/ecommerce/my/reviews` | My reviews |
| POST | `/ecommerce/my/reviews/{product_id}` | Submit my review |
| GET | `/ecommerce/member/{member_id}/recommendations` | Personalized recommendations |

### Vendors (`/api/v1/vendors`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/vendors/` | List vendors |
| GET | `/vendors/{id}` | Get vendor details |
| POST | `/vendors/` | Create vendor (auto code) |
| PUT | `/vendors/{id}` | Update vendor |
| DELETE | `/vendors/{id}` | Delete vendor |
| GET | `/vendors/scorecard` | Vendor scorecard |

### Accounting (`/api/v1/accounting`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/accounting/seed` | Seed 17 default accounts |
| GET | `/accounting/accounts` | List chart of accounts |
| POST | `/accounting/accounts` | Create account |
| PUT | `/accounting/accounts/{id}` | Update account |
| POST | `/accounting/journal-entries` | Create journal entry |
| GET | `/accounting/journal-entries` | List journal entries |
| GET | `/accounting/trial-balance` | Trial balance |
| GET | `/accounting/ledger/{account_id}` | General ledger |
| GET | `/accounting/profit-loss` | P&L statement |
| GET | `/accounting/balance-sheet` | Balance sheet |
| GET | `/accounting/cash-book` | Cash book |
| GET | `/accounting/sales-ledger` | Sales ledger |
| GET | `/accounting/purchase-ledger` | Purchase ledger |
| GET | `/accounting/aging-receivables` | AR aging report |
| GET | `/accounting/aging-payables` | AP aging report |
| GET | `/accounting/financial-ratios` | Financial ratios |

### Reports (`/api/v1/reports`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/reports/sales/summary` | Sales summary |
| GET | `/reports/sales/by-payment` | Sales by payment method |
| GET | `/reports/sales/date-wise` | Date-wise sales breakdown |
| GET | `/reports/sales/hourly` | Hourly sales pattern |
| GET | `/reports/products/top-selling` | Top selling products |
| GET | `/reports/products/sales` | Product sales with profit |
| GET | `/reports/products/low-stock` | Low stock products |
| GET | `/reports/products/expiring` | Expiring products |
| GET | `/reports/products/by-category` | Products by category |
| GET | `/reports/categories/sales` | Category-wise sales |
| GET | `/reports/members/purchases` | Member purchase history |
| GET | `/reports/members/summary` | Member summary |
| GET | `/reports/members/top` | Top members |
| GET | `/reports/inventory/summary` | Inventory summary |
| GET | `/reports/inventory/stock-movements` | Stock movement log |
| GET | `/reports/purchases/summary` | Purchase summary |
| GET | `/reports/purchases/by-vendor` | Purchase by vendor |
| GET | `/reports/profit-loss` | Profit & loss report |
| GET | `/reports/cashier/performance` | Cashier performance |
| GET | `/reports/daily-comparison` | Daily comparison |

### Dashboard (`/api/v1/dashboard`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/dashboard/summary` | Main KPIs |
| GET | `/dashboard/top-products` | Top 5 products |
| GET | `/dashboard/revenue-chart` | Revenue chart data |
| GET | `/dashboard/ai-ask` | Natural language query |
| GET | `/dashboard/ai/forecast/{product_id}` | Sales forecast |
| GET | `/dashboard/ai/inventory-alerts` | AI inventory alerts |
| GET | `/dashboard/ai/supplier-recommendations` | Supplier recommendations |
| GET | `/dashboard/ai/trends` | Seasonal trends |

### CRM (`/api/v1/crm`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/crm/segments` | Member segments |
| GET | `/crm/segments/advanced` | RFM segmentation |
| GET | `/crm/campaigns` | List campaigns |
| POST | `/crm/campaigns` | Create campaign |
| PUT | `/crm/campaigns/{id}` | Update campaign |
| POST | `/crm/campaigns/{id}/send` | Send campaign |
| DELETE | `/crm/campaigns/{id}` | Delete campaign |
| GET | `/crm/notifications` | List notifications |
| POST | `/crm/notifications` | Create notification |
| GET | `/crm/birthdays` | Birthday list |
| GET | `/crm/renewals` | Renewal reminders |
| GET | `/crm/ltv` | Member lifetime value |
| GET | `/crm/churn-risk` | Churn risk prediction |
| GET | `/crm/auto-responders` | Auto-responder campaigns |
| GET | `/crm/customer-360/{member_id}` | Customer 360 view |
| GET | `/crm/recommendations/{member_id}` | Personalized recommendations |
| GET | `/crm/dynamic-pricing/{product_id}` | Dynamic pricing suggestions |

### Delivery (`/api/v1/delivery`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/delivery/boys` | List delivery boys |
| GET | `/delivery/orders` | List delivery orders |
| POST | `/delivery/assign` | Assign delivery |
| POST | `/delivery/status` | Update delivery status |
| POST | `/delivery/calculate-charge` | Calculate delivery charge |
| GET | `/delivery/my-deliveries` | My deliveries (boy) |
| GET | `/delivery/dashboard` | Delivery dashboard |
| GET | `/delivery/route-optimize` | Route optimization |

### Tracking (`/api/v1/tracking`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/tracking/location` | Update GPS location |
| GET | `/tracking/{order_id}` | Get tracking info |
| GET | `/tracking/{order_id}/history` | Tracking history |

### Coupons (`/api/v1/coupons`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/coupons/` | List coupons |
| POST | `/coupons/` | Create coupon |
| GET | `/coupons/validate` | Validate coupon code |
| POST | `/coupons/{id}/toggle` | Toggle active/inactive |
| DELETE | `/coupons/{id}` | Delete coupon |

### Subscriptions (`/api/v1/subscriptions`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/subscriptions/` | List subscriptions |
| POST | `/subscriptions/` | Create subscription |
| POST | `/subscriptions/{id}/cancel` | Cancel subscription |

### Budgets (`/api/v1/budgets`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/budgets/` | List budgets |
| POST | `/budgets/` | Create budget |
| GET | `/budgets/variance` | Budget vs actual variance |

### Companies (`/api/v1/companies`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/companies/` | List companies |
| GET | `/companies/default` | Get default company |
| POST | `/companies/` | Create company |
| PUT | `/companies/{id}` | Update company |
| POST | `/companies/{id}/logo` | Upload company logo |
| GET | `/companies/consolidated` | Consolidated report |

### Currency (`/api/v1/currency`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/currency/rates` | List FX rates |
| POST | `/currency/rates` | Create/update rate |
| POST | `/currency/rates/fetch` | Auto-fetch rates |
| GET | `/currency/convert` | Convert currency |

### EDI (`/api/v1/edi`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/edi/parse` | Parse EDI document |
| GET | `/edi/documents` | List EDI documents |

### SSO (`/api/v1/auth/sso`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/sso/login` | SSO login |
| GET | `/auth/sso/providers` | List SSO providers |
| POST | `/auth/sso/link` | Link SSO account |
| DELETE | `/auth/sso/link/{provider}` | Unlink SSO |
| GET | `/auth/sso/connections` | List SSO connections |

### Marketing (`/api/v1/marketing`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/marketing/drips` | List drip campaigns |
| POST | `/marketing/drips` | Create drip campaign |
| DELETE | `/marketing/drips/{id}` | Delete drip campaign |

### Settings (`/api/v1/settings`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/settings/` | List settings |
| GET | `/settings/groups` | List setting groups |
| PUT | `/settings/{key}` | Update setting |
| POST | `/settings/` | Create setting |
| GET | `/settings/printers` | List printer configs |
| POST | `/settings/printers` | Create printer config |
| PUT | `/settings/printers/{id}` | Update printer config |
| DELETE | `/settings/printers/{id}` | Delete printer config |

### Backups (`/api/v1/backups`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/backups` | List all backups |
| GET | `/backups/status` | Backup config + last backup status |
| POST | `/backups` | Create a backup (full/pos/ecommerce) |
| GET | `/backups/{name}/download` | Download a backup file |
| POST | `/backups/restore` | Restore database from a `.dump` backup |
| POST | `/backups/cleanup` | Run retention cleanup now |
| DELETE | `/backups/{name}` | Delete a single backup |

### Insights (`/api/v1/insights`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/insights/customer-360/{member_id}` | Customer 360 view |
| GET | `/insights/recommendations/{member_id}` | Product recommendations |
| GET | `/insights/dynamic-pricing/{product_id}` | Dynamic pricing |

### Permissions (`/api/v1/permissions`) — Dynamic RBAC
| Method | Path | Description |
|--------|------|-------------|
| **GET** | **`/permissions/modules`** | **List all modules with available actions (add/edit/delete/view)** |
| **GET** | **`/permissions/roles`** | **List all roles and their current permissions** |
| **GET** | **`/permissions/roles/{role}`** | **Get specific role permissions (JSONB)** |
| **PUT** | **`/permissions/roles/{role}`** | **Update role permissions (custom matrix)** |
| **DELETE** | **`/permissions/roles/{role}`** | **Reset role to hardcoded defaults** |

### Users (`/api/v1/users`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/users/` | List admin users |
| POST | `/users/` | Create user |
| GET | `/users/{id}` | Get user |
| PUT | `/users/{id}` | Update user |
| DELETE | `/users/{id}` | Delete user |
| GET | `/users/roles/list` | List available roles |

### SOC 2 (`/api/v1/soc2`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/soc2/checklist` | SOC 2 readiness checklist |

### Addresses (`/api/v1/addresses`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/addresses/` | List addresses |
| POST | `/addresses/` | Create address |
| GET | `/addresses/{id}` | Get address |
| PUT | `/addresses/{id}` | Update address |
| DELETE | `/addresses/{id}` | Delete address |

### WebSocket (`/api/v1/ws`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/ws/status` | WebSocket connection status |

---

## Database Models (55 tables)

| Module | Tables |
|--------|--------|
| **Users & Auth** | `users`, `oauth_connections`, **`role_permissions`** |
| **Members** | `members`, `member_family`, `member_contributions`, `member_cards`, **`member_points_logs`**, **`member_credit_logs`** |
| **Products** | `categories`, `subcategories`, `brands`, `units`, `products`, `product_variants` |
| **Inventory** | `warehouses`, `inventory`, `batches`, `stock_movements` |
| **Purchases** | `purchase_orders`, `purchase_order_items`, `purchase_receipts` |
| **Orders** | `orders`, `order_items` |
| **POS** | `pos_sessions`, `pos_payments`, `pos_invoices` |
| **Accounting** | `accounts`, `journal_entries`, `journal_lines` |
| **Payments** | `payment_transactions` |
| **eCommerce** | `wishlists`, `product_reviews` |
| **Vendors** | `vendors`, `vendor_products` |
| **CRM** | `notifications`, `campaigns`, `drip_campaigns` |
| **Loyalty** | `loyalty_transactions` |
| **Monthly Obligation** | `monthly_obligations` |
| **Delivery** | `delivery_tracking` |
| **Shipping** | `shipping_addresses` |
| **Subscriptions** | `recurring_orders`, `recurring_order_history` |
| **Coupons** | `coupons` |
| **Budgets** | `budgets`, `budget_scenarios` |
| **Companies** | `companies`, `inter_company_transactions` |
| **Currency** | `fx_rates` |
| **EDI** | `edi_documents` |
| **Documents** | `documents` |
| **Settings** | `system_settings`, `pos_printer_configs` |
| **Audit** | `audit_logs` |

---

## Frontend Admin Routes (30 pages)

| Route | Page |
|-------|------|
| `/dashboard` | Main dashboard: KPIs, top products, revenue chart, AI assistant |
| `/products` | Product CRUD with search, bulk upload, variants |
| `/categories` | Category tree management with image/icon/SEO |
| `/inventory` | Multi-tab: stock, in/out, transfers, batches, movements, alerts |
| `/orders` | Order management: search, filter, cancel, detail modal |
| `/pos` | Full POS: barcode, cart, member lookup, payments, split, hold |
| `/pos/receipt` | Print-friendly receipt/boucher |
| `/purchases` | PO management: create, submit/approve/receive workflow, performance |
| `/vendors` | Vendor CRUD with ratings, bank/tax info, credit limits |
| `/accounting` | Double-entry: overview, journal, accounts, trial balance, ledger, cashbook |
| `/members` | Member management: list, create, approve, credit, contributions |
| `/members/[id]` | **Member detail: points management (add/remove), credit limit management, audit logs** |
| `/members/[id]/card` | Printable member ID card with QR code |
| `/members/apply` | Member application form with photo upload |
| `/delivery` | Delivery management: assign, track, monitor |
| `/reports` | 9-tab reporting: overview, sales, products, categories, members, inventory, purchases, P&L, cashier |
| `/settings` | System settings: company, POS config, printers, barcode labels |
| **`/settings/permissions`** | **Role-based permission matrix: module-action toggles, save/reset** |
| **`/backups`** | **Data backup & restore: create (full/pos/ecommerce), download, restore, retention cleanup** |
| `/users` | Staff user management with roles |
| `/coupons` | Coupon/discount code management |
| `/marketing` | Drip campaign automation |
| `/tracking` | Delivery tracking by order ID |
| `/insights` | BI insights: trends, segments, customer 360 |
| `/edi` | EDI document upload and parsing |
| `/subscriptions` | Recurring subscription management |
| `/currency` | Multi-currency rate management + converter |
| `/soc2` | SOC 2 compliance checklist dashboard |
| `/crm` | CRM: segments, campaigns, notifications, birthdays, renewals |
| `/companies` | Multi-company management |
| `/budgets` | Budget planning and variance analysis |

## Frontend Member Routes (31 pages)

| Route | Page |
|-------|------|
| `/` | Landing page: hero, flash sale, categories, featured products |
| `/login` | Member login (phone + membership number) |
| `/register` | Member self-registration |
| `/customer/login` | Guest/customer login |
| `/customer/register` | Guest/customer registration |
| `/products` | Product catalog with filter, search, sort |
| `/products/[id]` | Product detail: images, pricing, **Buy Now**, reviews, related |
| `/categories` | Category listing |
| `/cart` | Shopping cart with coupon (quantity +/- , remove, **COD support**) |
| `/checkout` | Checkout: delivery method, **delivery area checker + EDD**, address, **COD payment**, payment |
| `/orders` | Order history with **cancel (pending/confirmed)** and **reorder (completed)** buttons |
| `/orders/[id]` | Order detail with timeline, **cancel/reorder actions** |
| `/orders/[id]/invoice` | Printable invoice |
| `/account` | Account dashboard |
| `/addresses` | Address book |
| `/wishlist` | Wishlist |
| `/compare` | Product comparison |
| `/vouchers` | Available coupons |
| `/notifications` | Notification inbox |
| `/track-order` | Order tracking (no login) |
| `/member/[memberId]` | Public member profile (QR scan) |
| `/payment/success` | Payment success |
| `/payment/fail` | Payment failure |
| `/payment/cancel` | Payment cancellation |
| **`/about`** | **About company: mission, values, feature cards** |
| **`/contact`** | **Contact: form, WhatsApp, address/phone/email** |
| **`/faq`** | **FAQ: searchable accordion (ordering, payment, delivery, returns, etc.)** |
| **`/privacy`** | **Privacy policy** |
| **`/terms`** | **Terms & conditions** |

---

## RBAC Permissions

| Role | Permissions |
|------|-------------|
| admin | `["*"]` — Full access to all modules |
| manager | Full CRUD: products, categories, inventory, orders, purchases, vendors, accounting, POS, members, delivery, reports, dashboard, settings |
| inventory | Product CRUD, category CRUD, inventory full, vendor read, purchase read, order read |
| accountant | Product read, category read, vendor read, accounting full, reports, purchase read, order read, payments read |
| cashier | Product read, category read, member read, POS full, order create/read, payment create/read |
| delivery | Product read, category read, delivery full, order read, member read |
| member | Product read, category read, POS read/write, order read, member read |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend (Admin) | Next.js 14, TypeScript, Tailwind CSS |
| Frontend (Store) | Next.js 14, TypeScript, Tailwind CSS, Framer Motion |
| Mobile | Expo React Native |
| Backend | FastAPI, Python 3.12, SQLAlchemy 2.0 (async) |
| Database | PostgreSQL 16 |
| Cache | Redis 7 |
| Message Queue | RabbitMQ |
| File Storage | MinIO / S3 |
| AI | LangChain, OpenAI |
| Container | Docker, Docker Compose |
| Proxy | Nginx |
| Monitoring | Prometheus, Sentry |

---

## Project Structure

```
pos_erp/
├── backend-api/              # FastAPI backend (port 8000)
│   ├── app/
│   │   ├── api/endpoints/    # 31 endpoint modules (100+ endpoints)
│   │   ├── core/             # Config, security, database, logging
│   │   ├── models/           # 27 model files (52 tables)
│   │   ├── schemas/          # 12 Pydantic schema files
│   │   └── services/         # Gateways, notifications, storage
│   ├── scripts/              # 10 seed/init scripts
│   └── tests/                # Unit, API, security tests
│
├── frontend-admin/           # Next.js admin dashboard (port 3000)
│   └── src/app/(dashboard)/  # 29 route pages
│
├── frontend-member/          # Next.js member storefront (port 3001)
│   └── src/app/              # 24 route pages
│
├── mobile-app/               # Expo React Native mobile apps
├── ai-service/               # LangChain/OpenAI microservice (port 8001)
├── docker/                   # Docker Compose configuration
├── scripts/                  # Dev/prod startup scripts
└── docs/                     # Demo guide, documentation
```

---

---

## Module Improvement Recommendations (Pre-Deployment)

Comprehensive gap analysis against **SAP S/4HANA**, **Odoo 17**, **ERPNext v15**, and **Oracle Cloud ERP**.  
Each module shows: ✅ Already Implemented → 🔶 Enterprise Enhancements Available.

---

### 1. VENDORS / SUPPLIER MANAGEMENT

**✅ Already Built:**
- Full CRUD with vendor code, company name, contact person, phone/alt/email/website/fax
- Enterprise fields: trade license, TIN, BIN, VAT number, bank details (name/account/routing)
- Payment terms, credit limit, due balance tracking
- Quality/delivery/price/communication ratings with overall score
- Vendor products table (supplier_sku, price, lead_time, is_preferred)
- Vendor scorecard API, vendor performance dashboard
- Supplier comparison engine (weighted scoring)

**🔶 Enterprise Enhancements (SAP/Odoo/ERPNext):**

| Feature | SAP | Odoo | ERPNext | Oracle | Priority |
|---------|-----|------|---------|--------|----------|
| **Vendor Portal** — vendor logs in, views POs, submits invoices, tracks payments | SAP Supplier Portal | Odoo Vendor Portal | ERPNext Supplier Portal | Oracle SCM | **P1** |
| **Purchase Contracts / Blanket Agreements** — quarterly/yearly rate contracts with release orders | SAP Contract Mgmt | Odoo Purchase Agreement | ERPNext Blanket Order | Oracle Procurement | **P1** |
| **RFQ / Tender Management** — send RFQ to multiple vendors, collect quotes, auto-select best | SAP RFQ | Odoo RFQ | ERPNext Supplier Quotation | Oracle Sourcing | **P2** |
| **Vendor Document Management** — upload/store contracts, trade licenses, insurance certs | SAP DMS | Odoo Documents | ERPNext Document | Oracle WebCenter | **P2** |
| **Vendor Self-Registration** — vendor applies to become supplier via public form | SAP Supplier Lifecycle | Odoo Vendor Portal | — | Oracle Supplier Portal | **P2** |
| **Purchase History Timeline** — per-vendor interactive timeline of all POs, GRNs, invoices, payments | SAP MM History | Odoo Partner Ledger | ERPNext Purchase Analytics | Oracle Procurement | **P2** |
| **Vendor Category / Approval Status** — classify vendors (approved/blacklisted/under-review), approval workflow | SAP Vendor Mgmt | Odoo Vendor Blacklist | ERPNext Supplier Status | Oracle Supplier | **P1** |
| **Debit / Credit Note** — handle returns from vendor with financial adjustment | SAP MM | Odoo Vendor Credit Note | ERPNext Purchase Return | Oracle Payables | **P1** |
| **Multi-Company Vendor Sharing** — share vendor across subsidiaries with local settings | SAP BP | Odoo Multi-Company | ERPNext Group Company | Oracle Trading Community | **P3** |

---

### 2. PRODUCT MANAGEMENT

**✅ Already Built:**
- Full CRUD with SKU, barcode, name, slug, description, product_type
- Category tree hierarchy (parent_id) with image, icon, color, SEO meta
- Subcategories, Brands, Units (all with CRUD)
- Multi-pricing: purchase_price, selling_price, wholesale_price, member_price
- Discount %, Tax %, VAT amount
- Reorder point/quantity, min/max stock level
- Batch/expiry/serial flags (has_expiry, has_serial, has_batch)
- Product images (multiple), weight, dimensions, HS code, origin country
- Shelf life, storage instructions, nutritional info, ingredients
- Barcode type, MOQ, SEO meta tags, tags, is_featured, is_digital
- CSV bulk import, barcode lookup
- Product variants (attribute1/2/3 name+value, own SKU/barcode/pricing)
- Auto-SKU generation

**🔶 Enterprise Enhancements (SAP/Odoo/ERPNext):**

| Feature | SAP | Odoo | ERPNext | Oracle | Priority |
|---------|-----|------|---------|--------|----------|
| **Variant Matrix Editor** — bulk generate variant combinations (size×color) with auto SKU | SAP VC | Odoo Product Variants | ERPNext Item Variant | Oracle Configurator | **P1** |
| **BOM / Kit / Assembly Products** — composite products that auto-deduct component stock on sale | SAP BOM | Odoo BOM | ERPNext BOM | Oracle BOM | **P1** |
| **Bulk Price Update** — upload Excel with SKU → new price mapping, schedule price changes | SAP Condition | Odoo Price Lists | ERPNext Price Update | Oracle Pricing | **P2** |
| **Barcode Label Printing** — configurable label templates (ZPL/DYMO), print from product page | SAP Label | Odoo Barcode | ERPNext Print Format | Oracle WMS | **P2** |
| **Product Supplier/Price History** — track supplier price changes over time, negotiate better | SAP Info Record | Odoo Product Supplier | ERPNext Purchase Analytics | Oracle Procurement | **P2** |
| **Product Bundle / Pack** — sell multiple products as a bundle with discount allocation | SAP VC | Odoo Bundle | ERPNext Pack Item | Oracle CPQ | **P2** |
| **Alternative / Substitute Products** — suggest alternatives when product out of stock | SAP Material Substitution | Odoo Alternative | ERPNext Alternative Item | Oracle | **P2** |
| **Customer-Specific Pricing** — set special price per customer/member group | SAP Customer Price | Odoo Pricelist | ERPNext Price List | Oracle Customer Pricing | **P1** |
| **Promotional Pricing (time-based)** — flash sale / BOGO / discount schedule per product | SAP Promotions | Odoo Coupon | ERPNext Promotional Scheme | Oracle Promotions | **P2** |
| **Product Lifecycle Management** — stages: new → active → discontinued → obsolete | SAP PLM | Odoo Lifecycle | ERPNext End of Life | Oracle PLM | **P2** |
| **Multi-UOM / UOM Conversion** — sell by piece but stock by carton, auto-convert | SAP Units | Odoo UOM | ERPNext UOM Conversion | Oracle UOM | **P1** |
| **eCommerce Channel Integration** — publish/unpublish per channel, sync inventory across Amazon/Daraz | SAP Omnichannel | Odoo eCommerce | ERPNext Website Item | Oracle Commerce | **P3** |
| **Product Approval Workflow** — draft → submitted → approved → published | SAP Workflow | Odoo Product Template | ERPNext DocShare | Oracle | **P2** |
| **Gift Cards / Vouchers** — sell digital gift cards with unique codes | — | Odoo Gift Card | ERPNext Gift Card | Oracle | **P3** |

---

### 3. INVENTORY & WAREHOUSE MANAGEMENT

**✅ Already Built:**
- Multi-warehouse CRUD (name, code, location, capacity, contact, is_default)
- Stock tracking with quantity, available_quantity, reserved_quantity, reorder_level
- Bin location fields (aisle, shelf, bin) on inventory records
- Stock movements: purchase, sale, return, adjustment, transfer, damage
- Batch tracking (batch_number, mfg_date, expiry_date, quantity, supplier)
- Low stock alerts, expiry alerts (critical/warning/notice)
- ABC Pareto analysis (A=70%/B=20%/C=10%)
- Physical count generation with adjustment workflow
- Auto-reorder suggestions
- Stock transfer between warehouses
- Stock adjustments (positive/negative)

**🔶 Enterprise Enhancements (SAP/Odoo/ERPNext):**

| Feature | SAP | Odoo | ERPNext | Oracle | Priority |
|---------|-----|------|---------|--------|----------|
| **Serial Number Tracking UI** — scan/assign/verify serials per product, full lifecycle trace | SAP Serial Nr | Odoo Serial | ERPNext Serial No | Oracle Serial | **P1** |
| **Bin/Rack Location Management** — slot products to shelf/bin, print location labels, pick-path optimization | SAP WM | Odoo SLocation | ERPNext Warehouse | Oracle WMS | **P1** |
| **Cycle Counting** — schedule cycle counts per zone (A-items weekly, B monthly, C quarterly) | SAP Cycle Count | Odoo Cycle Counts | ERPNext Stock Reconciliation | Oracle Cycle Count | **P1** |
| **Transfer Order with In-Transit** — inter-warehouse transfer with in-transit status, track shipment | SAP Stock Transport | Odoo Transfer | ERPNext Material Transfer | Oracle WMS | **P2** |
| **Inventory Valuation (FIFO/LIFO/Weighted Avg)** — configure valuation method per product | SAP Valuation | Odoo Automated Valuation | ERPNext Valuation | Oracle Cost Mgmt | **P1** |
| **Reserved Stock Visibility** — see promised but not yet delivered quantities in real time | SAP ATP | Odoo Reservations | ERPNext Projected Qty | Oracle ATP | **P1** |
| **Pick / Pack / Ship Workflow** — wave picking, packing station, shipping manifest | SAP WM | Odoo Batch Transfer | ERPNext Pick List | Oracle WMS | **P2** |
| **Replenishment Rules** — min/max/order-up-to, auto-generate transfer/PO | SAP Replenishment | Odoo Reordering Rules | ERPNext Reorder Level | Oracle Replenishment | **P2** |
| **Stock Aging Report** — aged stock analysis (90+ days, 180+ days, slow-moving) | SAP Aging | Odoo Inventory Aging | ERPNext Item-wise History | Oracle | **P2** |
| **Dropship Support** — PO directly to vendor, ship to customer, no warehouse receipt | SAP Drop Ship | Odoo Dropship | ERPNext Drop Ship | Oracle Dropship | **P2** |
| **Multi-Warehouse Visibility per Product** — see stock across all warehouses in one screen | SAP MARD | Odoo Quant | ERPNext Bin Report | Oracle Inv | **P1** |
| **Inventory Turns / KPI Dashboard** — turnover ratio, days of supply, dead stock | SAP Analytics | Odoo Inventory Dashboard | ERPNext Stock Analytics | Oracle BI | **P2** |

---

### 4. PURCHASING & PROCUREMENT

**✅ Already Built:**
- Full PO lifecycle: Draft → Submit → Pending → Approve → Approve → Partial Receive → Received
- Auto PO number generation, goods receipt with GRN format
- Partial receive support (PARTIALLY_RECEIVED status)
- Cancel at any non-final stage
- Auto-reorder: generate POs from low stock alerts
- Purchase returns with stock reversal and vendor balance update
- Supplier comparison engine (weighted scoring)
- Vendor performance dashboard

**🔶 Enterprise Enhancements (SAP/Odoo/ERPNext):**

| Feature | SAP | Odoo | ERPNext | Oracle | Priority |
|---------|-----|------|---------|--------|----------|
| **Landed Cost** — distribute freight, insurance, customs, handling across received items | SAP Landed Cost | Odoo Landed Cost | ERPNext Landed Cost | Oracle Landed Cost | **P1** |
| **PDF PO Generation & Email** — generate professional PO PDF, email to vendor with template | SAP SmartForms | Odoo PDF | ERPNext Print Format | Oracle BIP | **P1** |
| **Purchase Request / Requisition** — staff request → manager approve → auto-create PO | SAP PR | Odoo Purchase Requisition | ERPNext Material Request | Oracle Purchasing | **P2** |
| **Blanket Purchase Agreements** — yearly rate contract with release orders against it | SAP Contract | Odoo Blanket Order | ERPNext Purchase Order | Oracle Contract | **P1** |
| **3-Way Matching** — match PO + GRN + Invoice before vendor payment | SAP MM-IV | Odoo 3-Way Match | ERPNext Purchase Invoice | Oracle Payables | **P2** |
| **Purchase Budget Control** — check PO against department budget before approval | SAP Budget | Odoo Purchase Budget | ERPNext Budget Control | Oracle Budget | **P2** |
| **Request for Quotation (RFQ)** — send RFQ to multiple vendors, collect + compare quotes | SAP RFQ | Odoo RFQ | ERPNext Supplier Quotation | Oracle Sourcing | **P2** |
| **Multi-Currency PO** — create PO in vendor's currency, auto-convert | SAP Foreign Currency | Odoo Multi-Currency | ERPNext Currency | Oracle | **P2** |
| **Scheduled / Recurring Orders** — auto-PO for regular supplies (weekly/monthly) | SAP Scheduling Agreement | Odoo Reordering | ERPNext Subscription | Oracle | **P3** |
| **Supplier Quality / Delivery Score** — automatic scoring based on GRN data | SAP QM | Odoo Vendor Dashboard | ERPNext Supplier Scorecard | Oracle Supplier | **P2** |
| **Purchase Analytics Dashboard** — spend by vendor/category/month, budget vs actual | SAP Spend Analytics | Odoo Purchase Dashboard | ERPNext Purchase Analytics | Oracle BI | **P2** |
| **Procurement Approval Workflow** — multi-level approval (department → finance → director) | SAP Workflow | Odoo Approval | ERPNext Workflow Engine | Oracle Approvals | **P1** |

---

### 5. POINT OF SALE (POS)

**✅ Already Built:**
- Session management (open/close with cash counts)
- Barcode scanning, product search with debounced lookup
- Cart management with quantity +/- , remove
- Member lookup (phone search + auto-fill customer info: name, phone, email, address, birthday, gender)
- Member pricing (member_price auto-applied)
- Multi-payment: Cash, bKash, Nagad, Rocket, Card, Member Credit, Bangla QR
- Split payment across multiple methods
- Hold/Resume orders, recall held orders
- Receipt/boucher printing (80mm thermal format)
- Today's POS summary
- Cash calculator with change calculation

**🔶 Enterprise Enhancements (SAP/Odoo/ERPNext):**

| Feature | SAP | Odoo | ERPNext | Oracle | Priority |
|---------|-----|------|---------|--------|----------|
| **Offline Mode** — cache products/prices locally (IndexedDB), queue orders, sync when online | SAP Offline POS | Odoo IoT Box | — | Oracle Xstore | **P0** |
| **Customer-Facing Display** — second screen showing running total, items, loyalty points | SAP POS | Odoo Customer Screen | ERPNext POS | Oracle POS | **P1** |
| **Per-Line Discount Override** — cashier inputs custom discount % per line item | SAP Discount | Odoo POS Discount | ERPNext Discount | Oracle | **P1** |
| **Product Images in Cart** — show product thumbnail next to each cart item | — | Odoo POS | ERPNext POS | Oracle | **P1** |
| **Quick Keys / Favorites Grid** — configurable product shortcut buttons for fast checkout | SAP Favorites | Odoo POS Favorites | ERPNext POS | Oracle | **P1** |
| **Kitchen Display Screen (KDS)** — real-time order display in kitchen, auto-deduct stock | — | Odoo KDS | ERPNext KDS | Oracle | **P2** |
| **Customer Display / Rating Prompt** — after payment, prompt customer to rate service | — | Odoo POS | — | Oracle | **P2** |
| **Multi-Store / Multi-Outlet** — switch between store outlets, separate cash drawers | SAP Store POS | Odoo Multi-Company | ERPNext Warehouse POS | Oracle | **P2** |
| **Gift Card Issuance / Redemption** — sell and accept gift cards at POS | SAP Gift Card | Odoo Gift Card | ERPNext Gift Card | Oracle | **P2** |
| **Cash Management** — cash in/out during shift (petty cash, cash pickup) | SAP Cash Mgmt | Odoo POS Cash | ERPNext POS | Oracle | **P2** |
| **Discount Approval Workflow** — supervisor key/PIN for discounts > threshold | SAP Authorization | Odoo POS Manager | ERPNext Discount Approval | Oracle | **P2** |
| **Loyalty Points Earn/Redeem at POS** — real-time points calculation and redemption | SAP Loyalty | Odoo Loyalty | ERPNext Loyalty | Oracle | **P1** |
| **Customer Queue Management** — virtual queue, ticket system for peak hours | — | — | — | Oracle | **P3** |
| **Multi-Tender per Order** — already built via split payment, document better | — | — | — | — | **Done** |

---

### 6. ORDERS & SALES

**✅ Already Built:**
- Order creation from POS and eCommerce
- Order tracking by order number + phone (no login)
- Status flow: pending → confirmed → packing → delivering → delivered
- Order cancellation (with stock restoral)
- Reorder from completed orders (one-click)
- Invoice generation (HTML + JSON)
- Order search, filter by status, pagination in admin
- Coupon validation and application
- Member pricing auto-application

**🔶 Enterprise Enhancements (SAP/Odoo/ERPNext):**

| Feature | SAP | Odoo | ERPNext | Oracle | Priority |
|---------|-----|------|---------|--------|----------|
| **Refund / Return Workflow** — full refund with payment reversal, stock restoral, credit note | SAP Return | Odoo Return | ERPNext Delivery Note | Oracle Order Mgmt | **P0** |
| **Partial Fulfillment** — ship available items, backorder rest, partial invoice | SAP Delivery Split | Odoo Partial Delivery | ERPNext Partial | Oracle | **P2** |
| **Sales Quotation** — create quotation for customer, convert to order on acceptance | SAP Quotation | Odoo Quotation | ERPNext Quotation | Oracle Quoting | **P2** |
| **Blanket Sales Agreement** — customer rate contract with release orders | SAP Scheduling | Odoo Blanket | ERPNext Blanket Order | Oracle | **P2** |
| **Order Confirmation Email/SMS** — automatic order confirmation + delivery updates | SAP BRF+ | Odoo Email | ERPNext Email Alert | Oracle Notification | **P1** |
| **Backorder Management** — notify customer, auto-fulfill when stock arrives | SAP Backorder | Odoo Backorder | ERPNext Back Order | Oracle | **P2** |
| **E-Invoice (VAT/TAX compliant)** — generate BD VAT invoice format, API to NBR | SAP eDocument | Odoo E-Invoice | ERPNext E-Invoice | Oracle | **P2** |
| **Credit Limit Check at Order** — block order if member exceeds credit limit | SAP Credit Mgmt | Odoo Credit Limit | ERPNext Credit Limit | Oracle Credit | **P1** |
| **Sales Commission Calculation** — per-cashier/salesperson commission on orders | SAP Commission | Odoo Commission | ERPNext Sales Person | Oracle | **P2** |
| **Order History Export** — export customer order history to Excel/PDF | — | Odoo Report | ERPNext Report | Oracle | **P2** |

---

### 7. MEMBERS / COOPERATIVE MANAGEMENT

**✅ Already Built:**
- Member registration (self + admin), approval workflow
- Full member profile: NID, DOB, gender, blood group, occupation, employer, income
- Address (present + permanent), division/district/upazila
- Nominee (name, phone, relation, NID)
- Family member tracking
- Contribution recording with month/year tracking
- KYC document upload + verification workflow
- Digital member ID card (credit-card format with QR)
- Public profile page (via QR scan)
- Monthly purchase obligation tracking + compliance reports
- Member credit limit management with audit log
- Member loyalty points (add/remove with reason, history log)
- Member pricing tier (member_price field)

**🔶 Enterprise Enhancements (SAP/Odoo/ERPNext):**

| Feature | SAP | Odoo | ERPNext | Oracle | Priority |
|---------|-----|------|---------|--------|----------|
| **Member Statement (PDF)** — monthly/quarterly statement of purchases, dues, payments, points | SAP Fiori | Odoo Partner Statement | ERPNext Account Statement | Oracle | **P1** |
| **Bulk SMS/Email Campaign from Member Segment** — select RFM segment, send promo | SAP Marketing | Odoo Mailing | ERPNext Newsletter | Oracle Responsys | **P2** |
| **Member Dashboard (Storefront)** — spending charts, obligation status, points history | SAP Fiori | Odoo Portal | ERPNext Customer Portal | Oracle | **P2** |
| **Referral Program** — member referral code, reward points when referred member purchases | SAP Loyalty | Odoo Loyalty | ERPNext Referral | Oracle | **P2** |
| **Member Loan Management** — society loan with EMI, interest, collateral tracking | SAP Loans | Odoo Loan | ERPNext Loan | Oracle | **P2** |
| **Member Dividend / Profit Share** — calculate annual profit share based on contribution + purchases | SAP Cooperatives | — | ERPNext Shareholder | Oracle | **P2** |
| **Member Meeting / Event Management** — AGM notices, event registration, attendance | — | Odoo Events | ERPNext Event | Oracle | **P3** |
| **Member Grievance / Complaint** — complaint submission, tracking, resolution | SAP Service | Odoo Helpdesk | ERPNext Ticket | Oracle | **P3** |
| **Savings Account Integration** — member savings balance, deposit/withdrawal, interest | SAP Banking | Odoo Accounting | ERPNext Loan | Oracle Banking | **P3** |
| **Member Tier Upgrade/Downgrade** — auto-upgrade based on spend/points, downgrade on inactivity | SAP Loyalty Tiers | Odoo Loyalty | ERPNext Membership | Oracle | **P2** |

---

### 8. ACCOUNTING & FINANCE

**✅ Already Built:**
- Double-entry bookkeeping (debit/credit validation)
- Chart of Accounts (17 default accounts, parent-child hierarchy)
- Journal entries with lines, auto entry number
- Trial balance, Profit & Loss, Balance sheet, Cash book
- Sales ledger, Purchase ledger (with running balance)
- AR Aging (0-30/31-60/61-90/90+ days)
- AP Aging with overdue vendor tracking
- Financial Ratios (current ratio, quick ratio, D/E, profit margin, ROE)
- Budget vs actual variance with budget scenarios
- Multi-currency FX conversion (10 currencies, auto-fetch)

**🔶 Enterprise Enhancements (SAP/Odoo/ERPNext):**

| Feature | SAP | Odoo | ERPNext | Oracle | Priority |
|---------|-----|------|---------|--------|----------|
| **Bank Reconciliation** — import bank statement (CSV/MT940), auto-match transactions | SAP Bank Rec | Odoo Bank Reconciliation | ERPNext Bank Reconciliation | Oracle Cash Mgmt | **P0** |
| **Fiscal Year Management** — open/close periods, lock past periods, audit trail | SAP FI Fiscal Year | Odoo Fiscal Year | ERPNext Fiscal Year | Oracle GL | **P1** |
| **Tax Reporting (VAT/Mushak)** — generate BD VAT 6.1, 6.3, Mushak-9.1 reports | SAP VAT | Odoo Tax Report | ERPNext VAT Return | Oracle Tax | **P2** |
| **Audit Trail Viewer** — searchable change log per account, transaction, user action | SAP Audit | Odoo Audit Log | ERPNext Audit Trail | Oracle Audit | **P2** |
| **Cheque Management** — cheque printing, register, clearance, dishonor tracking | SAP Cheque | Odoo Check Printing | ERPNext Cheque | Oracle Payments | **P2** |
| **Deferred Revenue / Accruals** — recognize revenue over time for subscriptions | SAP RAR | Odoo Deferred | ERPNext Deferred | Oracle Revenue | **P2** |
| **Cost Center / Profit Center Accounting** — track income/expense by department/location | SAP CO | Odoo Analytic | ERPNext Cost Center | Oracle CO | **P2** |
| **Inter-Company Accounting** — auto create JE between companies for inter-co transactions | SAP EC-CS | Odoo Multi-Company | ERPNext Inter-Company | Oracle Consolidation | **P2** |
| **Fixed Asset Register** — asset categorization, depreciation (SL/WDV), disposal | SAP AA | Odoo Asset | ERPNext Asset | Oracle Assets | **P3** |
| **Cash Flow Statement** — direct/indirect method cash flow report | SAP Cash Flow | Odoo Cash Flow | ERPNext Cash Flow | Oracle | **P1** |
| **Account Reconciliation** — match GL balance to sub-ledger (AP/AR) | SAP Reconciliation | Odoo Reconcile | ERPNext Reconciliation | Oracle | **P2** |
| **Expense Management** — employee expense claims, approval, reimbursement | SAP Concur | Odoo Expense | ERPNext Expense Claim | Oracle Expenses | **P3** |

---

### 9. CRM & SALES AUTOMATION

**✅ Already Built:**
- Member segments (basic + advanced RFM)
- Campaign management (draft → scheduled → sending → sent)
- Multi-channel notifications (SMS/Email/WhatsApp/Push)
- Birthday & renewal reminders
- LTV analysis (platinum/gold/silver/bronze)
- Churn risk prediction (critical/high/medium/low)
- Customer 360 view
- Drip campaign automation (event-triggered)
- Product recommendations

**🔶 Enterprise Enhancements (SAP/Odoo/ERPNext):**

| Feature | SAP | Odoo | ERPNext | Oracle | Priority |
|---------|-----|------|---------|--------|----------|
| **Lead / Opportunity Pipeline** — kanban board, stages (new/contacted/qualified/won/lost) | SAP C4C | Odoo CRM Pipeline | ERPNext Lead | Oracle Sales | **P2** |
| **Email Composer with Templates** — rich HTML email editor, template library, tracking | SAP Marketing | Odoo Mailing | ERPNext Newsletter | Oracle Eloqua | **P2** |
| **Campaign Analytics** — open rate, click rate, conversion rate, ROI tracking | SAP Marketing | Odoo Campaign Dashboard | ERPNext Email Analytics | Oracle CX | **P2** |
| **Customer Interaction Timeline** — unified log of calls, emails, meetings, notes per customer | SAP Interaction | Odoo Chatter | ERPNext Timeline | Oracle TCA | **P2** |
| **Auto-Segmentation Rules** — segment customers based on spend/region/last purchase frequency | SAP Segmentation | Odoo Segment | ERPNext Auto-Segment | Oracle Responsys | **P2** |
| **Web Push Notifications** — browser push notifications for promotions & order updates | — | Odoo Push | — | Oracle | **P3** |
| **Survey / NPS** — measure customer satisfaction, net promoter score | SAP Qualtrics | Odoo Survey | ERPNext Feedback | Oracle CX | **P3** |
| **Social Media Integration** — post promotions to Facebook/Instagram from CRM | SAP Social | Odoo Social | — | Oracle Social | **P3** |

---

### 10. DELIVERY & LOGISTICS

**✅ Already Built:**
- Delivery boy assignment, status flow (packing → delivering → delivered)
- Real-time GPS location tracking (lat/lng updates)
- Dynamic delivery charge calculation (free > ৳1000, half > ৳500, flat ৳50)
- Route optimization (area-based grouping)
- Delivery dashboard with pending/in-transit/completed stats
- Public order tracking (order number + phone)

**🔶 Enterprise Enhancements (SAP/Odoo/ERPNext):**

| Feature | SAP | Odoo | ERPNext | Oracle | Priority |
|---------|-----|------|---------|--------|----------|
| **Live Map Tracking** — show delivery boy on Google Maps/Leaflet with real-time movement | SAP LP | Odoo Fleet | ERPNext Delivery | Oracle OTM | **P1** |
| **Courier API Integration** — auto-label generation for Pathao/Steadfast/Sundarban | SAP EDI | Odoo Delivery | ERPNext Shipping | Oracle | **P2** |
| **Delivery Route Optimization** — Google OR-Tools for optimal route by area | SAP TM | Odoo Route | ERPNext Route | Oracle OTM | **P2** |
| **Proof of Delivery (POD)** — capture recipient signature/photo on delivery | SAP POD | Odoo Signature | ERPNext Delivery Note | Oracle | **P2** |
| **Delivery Time Slot Booking** — customer selects delivery window at checkout | SAP ESD | Odoo Delivery Slots | ERPNext Delivery | Oracle | **P2** |
| **Return Pickup** — schedule reverse pickup for returns | SAP Reverse Logistics | Odoo Return | ERPNext Return | Oracle | **P2** |
| **Delivery Boy App (Polished)** — push notifications, navigation integration, earnings dashboard | SAP Fiori | Odoo Driver | ERPNext Driver App | Oracle | **P2** |

---

### 11. REPORTING & BUSINESS INTELLIGENCE

**✅ Already Built (20 reports):**
- Sales: summary, by-payment-method, date-wise, hourly, daily comparison
- Products: top-selling, product sales with profit, low stock, expiring, by-category
- Categories: category sales, products by category
- Members: purchase history, top members, member summary
- Inventory: summary, stock movements, ABC analysis, expiry alerts
- Purchases: summary, by-vendor, vendor performance
- Accounting: trial balance, P&L, balance sheet, cash book, ledgers, AR/AP aging, financial ratios
- Cashier performance
- P&L report
- CRM: LTV, churn risk, RFM segments, birthdays, renewals

**🔶 Enterprise Enhancements (SAP/Odoo/ERPNext):**

| Feature | SAP | Odoo | ERPNext | Oracle | Priority |
|---------|-----|------|---------|--------|----------|
| **PDF/Excel Export for All Reports** — download every report as PDF/Excel with one click | SAP ALV | Odoo Reporting | ERPNext Report Export | Oracle BIP | **P1** |
| **Scheduled Report Emails** — auto-email daily/weekly/monthly reports to stakeholders | SAP Background | Odoo Scheduled | ERPNext Auto Mail | Oracle | **P2** |
| **Drill-Down Reports** — click summary number to see detail transactions | SAP Drilldown | Odoo Drilldown | ERPNext Drill Down | Oracle BI | **P2** |
| **Custom Report Builder** — drag-drop fields to create custom reports, save as template | SAP Query | Odoo Studio | ERPNext Custom Report | Oracle OTBI | **P3** |
| **Dashboard Charts & Graphs** — line/bar/pie/donut charts using Recharts or Chart.js | SAP Analytics Cloud | Odoo Dashboard | ERPNext Chart | Oracle BI | **P1** |
| **KPI Scorecard** — visual KPI cards with trend arrows, target vs actual | SAP KPI | Odoo KPI | ERPNext Dashboard | Oracle | **P2** |
| **Comparative Period Analysis** — this period vs last period vs same period last year | SAP BPC | Odoo Comparison | ERPNext Period Compare | Oracle | **P2** |
| **Cashier Z-Report** — end-of-day cashier summary with payment breakdown | SAP POS Report | Odoo POS Report | ERPNext POS Closure | Oracle | **P1** |
| **Executive Dashboard** — CEO-level summary with key metrics, trends, alerts | SAP Fiori | Odoo Executive | ERPNext Analytics | Oracle | **P2** |

---

### 12. ADDITIONAL MODULES — Enterprise Comparisons

#### HR / Payroll (Not Yet Built)
| Feature | SAP | Odoo | ERPNext | Oracle | Priority |
|---------|-----|------|---------|--------|----------|
| Employee master, attendance, leaves | SAP HCM | Odoo HR | ERPNext HR | Oracle HCM | **P2** |
| Payroll processing, tax calculation | SAP Payroll | Odoo Payroll | ERPNext Payroll | Oracle Payroll | **P3** |
| Employee loan management | SAP Loans | Odoo Loan | ERPNext Loan | Oracle | **P2** |
| Recruitment / Applicant tracking | SAP SuccessFactors | Odoo Recruitment | ERPNext Job Opening | Oracle Recruit | **P3** |
| Employee expense claims | SAP Concur | Odoo Expense | ERPNext Expense | Oracle Expenses | **P3** |
| Appraisal / Performance review | SAP PM | Odoo Appraisal | ERPNext Appraisal | Oracle Performance | **P3** |

#### Manufacturing / Production (Not Yet Built)
| Feature | SAP | Odoo | ERPNext | Oracle | Priority |
|---------|-----|------|---------|--------|----------|
| Production orders, work orders | SAP PP | Odoo Manufacturing | ERPNext Work Order | Oracle Mfg | **P3** |
| Shop floor control / routing | SAP Routing | Odoo Routing | ERPNext BOM | Oracle | **P3** |
| Capacity planning | SAP Capacity | Odoo MRP | ERPNext MRP | Oracle | **P3** |
| Quality control / inspection | SAP QM | Odoo Quality | ERPNext QC | Oracle Quality | **P3** |

#### Project Management (Not Yet Built)
| Feature | SAP | Odoo | ERPNext | Oracle | Priority |
|---------|-----|------|---------|--------|----------|
| Projects, tasks, milestones | SAP PS | Odoo Project | ERPNext Project | Oracle Projects | **P3** |
| Timesheets / billing | SAP CATS | Odoo Timesheet | ERPNext Timesheet | Oracle Billing | **P3** |
| Project profitability | SAP CO | Odoo Profitability | ERPNext Project Profit | Oracle | **P3** |

---

### PRIORITY ROADMAP (Summary)

| Priority | Focus | Count | Target |
|----------|-------|-------|--------|
| **P0** | Ship-blocking fixes (offline POS, refund, bank rec, docker volumes, init_db) | 5 | **Before launch** |
| **P1** | Core module enhancements (serial/bins, landed cost, vendor portal, multi-price, live map, chart lib) | 25 | Sprint 1-2 |
| **P2** | Post-launch growth (RFQ, cycle count, pipeline, VAT return, email composer, courier API, i18n) | 35 | Month 1-2 |
| **P3** | Strategic (manufacturing, HR, projects, assets, AI, blockchain) | 15 | Q2 2027+ |

### Quick Wins (< 2 Hours Each)

1. **Add volume mounts** to docker-compose.yml for live reload
2. **Add loading skeleton** components to admin pages
3. **Custom Modal component** — replace all `confirm()` calls
4. **PDF/Excel export buttons** on reports (server-side generation)
5. **Fix `init_db()` sync_columns** async/sync mismatch
6. **Product image in POS cart** — quick frontend change
7. **Product count badge** in sidebar category links
8. **"Today vs Yesterday"** comparison on POS summary
9. **Return/Print button** on admin order detail modal
10. **Per-line discount field** in POS cart

All seed data is preserved — only new features are added on top.

---

**Backend:**
```bash
cd backend-api
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # Edit as needed
python run.py
```

**Frontend (Admin):**
```bash
cd frontend-admin
npm install
npm run dev
# Opens at http://localhost:3000
```

**Frontend (Storefront):**
```bash
cd frontend-member
npm install
npm run dev
# Opens at http://localhost:3001
```

---

## Testing

### Backend (pytest — 108+ tests)

| Test File | Tests | Type | DB Required |
|-----------|-------|------|-------------|
| `tests/test_schemas.py` | 20 | Pydantic schema validation | No |
| `tests/test_enterprise_fields.py` | 25 | Enterprise field boundaries | No |
| `tests/test_regression.py` | 8 | Regression (C-01, H-01, H-02, M-01) | No |
| `tests/test_auth.py` | 10 | Authentication and authorization | No |
| `tests/test_security.py` | 3 | Security headers, tokens | No |
| `tests/test_security_advanced.py` | 12 | OWASP Top 10 (XSS, SQLi, mass assignment, rate limiting) | No |
| `tests/test_health.py` | 1 | Health check | No |
| `tests/test_api_products.py` | 12 | Product/Category/Brand/Unit CRUD | Yes |
| `tests/test_api_vendors.py` | 10 | Vendor CRUD + validation | Yes |
| `tests/test_api_ecommerce.py` | 7 | Public ecommerce endpoints | Yes |

```bash
cd backend-api
# Unit tests (no DB)
python -m pytest tests/unit/ -v --noconftest

# API tests (requires PostgreSQL)
python -m pytest tests/test_api_*.py -v

# All tests
python -m pytest tests/ -v --ignore=tests/unit/
```

### Frontend (Vitest + RTL — 26+ tests)

| Test File | Tests | Type |
|-----------|-------|------|
| `src/__tests__/card.test.tsx` | 2 | UI component rendering |
| `src/__tests__/enterprise.test.tsx` | 12 | Utilities, POS cart, form validation |
| `src/__tests__/pos.test.tsx` | 12 | POS cart, customer info, cash/change |

```bash
cd frontend-admin
npm test                     # Run all tests
npm run test:watch           # Watch mode
npm run coverage             # With coverage report
```

---

## Roadmap

- [x] Database schema design (52 tables, auto-sync)
- [x] Core API: Auth, Members, Products, POS, Vendors
- [x] Admin frontend: Dashboard, Members, Products, Categories, POS, Reports
- [x] Member storefront: catalog, cart, checkout, orders, account
- [x] Mobile apps (member + delivery)
- [x] AI service: forecasting, NLP queries, recommendations
- [x] Real gateway integration (SMS, Email, WhatsApp)
- [x] Home delivery system with GPS tracking
- [x] Marketing automation with drip campaigns
- [x] Multi-company consolidation
- [x] Budget vs actual reporting
- [x] Multi-currency FX engine
- [x] EDI X12 parser (850, 810, 856)
- [x] SSO/OAuth2 (Google, Microsoft, GitHub, Facebook)
- [x] SOC 2 compliance checklist
- [x] Security hardening (MFA, rate limits, audit logs)
- [x] Coupon/promo code engine
- [x] Monthly purchase obligation tracking
- [x] Subscription billing and recurring payments
- [x] WebSocket real-time notifications
- [x] 20 comprehensive reports (sales, products, categories, members, inventory, purchases, P&L, cashier, CRM)
- [x] Member ID card with QR code (credit-card format)
- [x] Public member profile page (no-auth, QR-accessible)
- [x] Bangladeshi product seed data (603 products, 24 categories)
- [ ] Advanced BI dashboards
- [ ] PDF/Excel report export
- [ ] Scheduled report emails
- [ ] Custom report builder

---

## License

MIT
