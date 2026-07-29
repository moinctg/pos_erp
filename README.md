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

### Monthly Obligation (`/api/v1/members/monthly-obligation`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/members/monthly-obligation/check/{member_id}` | Check obligation for a member |
| GET | `/members/monthly-obligation/report` | Full obligation report |
| GET | `/members/monthly-obligation/summary` | Obligation summary stats |
| POST | `/members/monthly-obligation/waive/{obligation_id}` | Waive an obligation |
| GET | `/members/monthly-obligation/non-compliant` | List non-compliant members |
| POST | `/members/monthly-obligation/set-minimum` | Set minimum purchase amount |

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
| GET | `/ecommerce/products` | Public product listing |
| GET | `/ecommerce/products/{id}` | Single product details |
| GET | `/ecommerce/products/{id}/related` | Related products |
| GET | `/ecommerce/categories` | Category list |
| POST | `/ecommerce/checkout` | Guest checkout |
| GET | `/ecommerce/reviews/{product_id}` | Product reviews |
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

### Insights (`/api/v1/insights`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/insights/customer-360/{member_id}` | Customer 360 view |
| GET | `/insights/recommendations/{member_id}` | Product recommendations |
| GET | `/insights/dynamic-pricing/{product_id}` | Dynamic pricing |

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

## Database Models (52 tables)

| Module | Tables |
|--------|--------|
| **Users & Auth** | `users`, `oauth_connections` |
| **Members** | `members`, `member_family`, `member_contributions`, `member_cards` |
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

## Frontend Admin Routes (29 pages)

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
| `/members/[id]` | Member detail: profile, card preview, orders, contributions |
| `/members/[id]/card` | Printable member ID card with QR code |
| `/members/apply` | Member application form with photo upload |
| `/delivery` | Delivery management: assign, track, monitor |
| `/reports` | 9-tab reporting: overview, sales, products, categories, members, inventory, purchases, P&L, cashier |
| `/settings` | System settings: company, POS config, printers, barcode labels |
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

## Frontend Member Routes (24 pages)

| Route | Page |
|-------|------|
| `/` | Landing page: hero, flash sale, categories, featured products |
| `/login` | Member login (phone + membership number) |
| `/register` | Member self-registration |
| `/customer/login` | Guest/customer login |
| `/customer/register` | Guest/customer registration |
| `/products` | Product catalog with filter, search, sort |
| `/products/[id]` | Product detail: images, pricing, reviews, related |
| `/categories` | Category listing |
| `/cart` | Shopping cart with coupon |
| `/checkout` | Checkout: delivery, address, payment |
| `/orders` | Order history |
| `/orders/[id]` | Order detail with timeline |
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

## Local Development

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
