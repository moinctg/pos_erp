# POS ERP — AI-Powered Cooperative Society & Super Shop Management System

A comprehensive ERP system for cooperative societies and super shops with 500+ members, featuring a member storefront, mobile apps, real gateway integrations, and enterprise-grade features.

## Features

### Core Platform
- **Authentication**: JWT login/register, role-based access (admin/manager/cashier/accountant/delivery/inventory), MFA (TOTP), SSO (Google/Microsoft/GitHub/Facebook)
- **Multi-Company**: Parent/subsidiary hierarchy, inter-company transactions, consolidated reporting
- **Audit Logging**: Full audit trail of all CRUD operations, logins, exports

### Member Management
- Self-registration portal with KYC document upload (NID, passport, etc.)
- Digital membership cards with QR codes
- Family information tracking
- Monthly contribution tracking
- Loyalty points system with earn/redeem/expire
- Credit limit management
- **Monthly Purchase Obligation**: Auto-tracks every member's monthly minimum purchase (default ৳100), compliance reports, non-compliant member lists
- **Enterprise fields**: Alt phone, marital status, blood group, employer name, monthly income, nominee info (name/phone/relation), bank details (name/account), bKash/Nagad numbers, referral tracking, credit balance

### Point of Sale (POS)
- Session management (open/close with cash counts)
- Barcode scanning support
- Multiple payment methods (Cash, Mobile Banking, Card, Member Credit)
- **Hold/Recall orders**: Place orders on hold and resume later
- **Split payments**: Divide payment across multiple methods
- Invoice generation
- Real-time inventory deduction
- Member verification with special pricing
- **Customer Info**: Collect name, phone, email, address, birthday, gender, notes before checkout
- **Cash Calculator**: Cash received input with automatic change calculation

### Products & Categories
- Product CRUD with SKU, barcode, images, variants
- Category management with image upload, icon, color, parent-child hierarchy (tree)
- Brand and unit management (inline creation from product form)
- Auto-SKU generation when left blank
- CSV bulk import for products and categories
- Product types: grocery, vegetable, fish, meat, household, electronics
- **Enterprise fields**: HS code, origin country, dimensions (L×W×H), shelf life, storage instructions, nutritional info, ingredients, barcode type, MOQ, reorder point/quantity, meta SEO tags, product tags, digital/serial/batch flags

### Inventory Management
- Multi-warehouse support
- Batch and expiry tracking
- Reorder level alerts with auto-reorder suggestions
- Stock movements (purchase, sale, return, adjustment, transfer, damage)
- **ABC Analysis**: Pareto classification (A=70% revenue, B=20%, C=10%)
- **Physical Count**: System-generated count sheets with adjustment workflow
- **Expiry Alerts**: Critical (7 days), warning (30 days), notice with action recommendations

### Purchases
- Purchase orders with approval workflow (draft -> approved -> received)
- Goods receipt with auto-stock-update
- **Auto-reorder**: Generate POs automatically from low stock alerts
- **Purchase Returns**: Full reversal with stock deduction and vendor balance update
- Supplier comparison engine
- Vendor scorecard (quality, delivery, pricing, communication weighted scoring)
- **Vendor Enterprise**: Alt phone, website, fax, postal code, country, BIN/VAT numbers, bank details (name/account/routing), credit limit, lead time, min order amount, quality & communication ratings

### Accounting
- Double-entry bookkeeping with debit/credit validation
- Chart of accounts (asset/liability/equity/revenue/expense)
- Trial balance, P&L, Balance sheet, Cash book
- Sales and purchase ledgers (running balance)
- **AR Aging**: Receivables bucketed 0-30, 31-60, 61-90, 90+ days
- **AP Aging**: Payables aging with overdue vendor tracking
- **Financial Ratios**: Current ratio, quick ratio, D/E, profit margin, ROE
- Budget vs actual variance reports
- Multi-currency FX conversion (10 currencies, auto-fetch rates)

### Delivery and Logistics
- Delivery order assignment to delivery boys
- Real-time GPS location tracking
- Dynamic delivery charge calculation (free >1000, half >500, flat 50)
- Status flow: packing -> delivering -> delivered
- Route optimization (area-based grouping)

### CRM and Marketing
- Campaign management (draft -> scheduled -> sending -> sent)
- Multi-channel notifications (SMS/Email/WhatsApp/Push)
- **Member Lifetime Value (LTV)** ranking with tier (platinum/gold/silver/bronze)
- **Churn Risk Prediction**: Score-based risk levels (critical/high/medium/low)
- **RFM Segmentation**: Champions, loyal, potential, at-risk, new, lost
- **Auto-responders**: Event-triggered drip campaigns (birthday, inactivity, order placed, etc.)
- Birthday and renewal reminders

### eCommerce Storefront
- Modern landing page with motion design (Hero, Features, Stats, Testimonials, CTA)
- Product catalog with category filter and search
- Quick view / add to cart
- Product wishlist (member-specific)
- Product reviews and ratings (1-5 stars with comments)
- Related products ("also bought" co-occurrence)
- Member-specific pricing
- **Coupon/Promo Engine**: Percentage or fixed discount, min purchase, max discount, usage limits
- Loyalty points and cashback

### Mobile Apps
- **Member App**: Product browsing, cart, checkout, order history, account
- **Delivery App**: Available orders, accept deliveries, status flow, GPS update

### AI Features
- Smart dashboard with natural language queries (LangChain + OpenAI)
- Sales forecasting with trend/seasonal detection
- Inventory stockout prediction
- Reorder suggestions
- Supplier weighted scoring and recommendations
- Seasonal trend analysis

### Security and Compliance
- Password hashing (bcrypt), JWT tokens, MFA (TOTP via pyotp)
- Rate limiting (slowapi), security headers, CORS
- SSO / OAuth2 (Google, Microsoft, GitHub, Facebook)
- **SOC 2 Checklist**: 8-category, 42-control readiness assessment
- Sentry error tracking, Prometheus metrics
- Full audit logging

### Integrations
- **EDI**: X12 parser for 850 (PO), 810 (Invoice), 856 (ASN)
- **Real Gateways**: SMTP email, Twilio SMS, Twilio WhatsApp via abstraction layer
- MinIO/S3 file storage for KYC documents
- RabbitMQ message queue

---

## Reports

### Overview Dashboard
- Today vs yesterday revenue comparison
- This week vs last week comparison
- Total inventory value and low stock alerts
- Top 5 selling products

### Sales Reports
| Report | Description |
|--------|-------------|
| **Date-wise Sales** | Daily/weekly/monthly breakdown with orders, revenue, discount, tax |
| **Hourly Sales Pattern** | Revenue by hour of day (peak hours analysis) |
| **Payment Method Breakdown** | Sales by cash, mobile banking, card, member credit |
| **Daily Comparison** | Today vs yesterday, this week vs last week |

### Product Reports
| Report | Description |
|--------|-------------|
| **Product Sales with Profit** | Per-product revenue, cost, and profit margin |
| **Top Selling Products** | Ranked by quantity sold with revenue |
| **Low Stock Alert** | Products below minimum stock level |
| **Expiring Soon** | Batches expiring within 30 days |

### Category Reports
| Report | Description |
|--------|-------------|
| **Category-wise Sales** | Revenue, items sold, avg price per category |
| **Products by Category** | Product count and stock value per category |

### Member Reports
| Report | Description |
|--------|-------------|
| **Member Purchase History** | Per-member spending, orders, avg order, loyalty points, last purchase |
| **Top Members** | Ranked by total purchase amount |
| **Member Summary** | Total, active, pending members, total purchases, contributions |

### Inventory Reports
| Report | Description |
|--------|-------------|
| **Stock Movements** | All stock in/out with date, type, warehouse, notes |
| **Inventory Summary** | Total products, low stock, out of stock, inventory value |

### Purchase Reports
| Report | Description |
|--------|-------------|
| **Purchase Summary** | Total POs, received, pending, cancelled, daily trend |
| **Purchase by Vendor** | Per-vendor order count and total purchased |

### Profit and Loss Report
- Total revenue, COGS, gross profit, profit margin percentage
- Total purchases in the period

### Cashier Performance Report
- Per-cashier total orders, total sales, avg order value, discounts given

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend (Admin) | Next.js 14, TypeScript, Tailwind CSS |
| Frontend (Store) | Next.js 14, TypeScript, Tailwind CSS, Framer Motion |
| Mobile | Expo React Native |
| Backend | FastAPI, Python 3.12 |
| Database | PostgreSQL 16 |
| Cache | Redis 7 |
| Message Queue | RabbitMQ |
| File Storage | MinIO / S3 |
| AI | LangChain, OpenAI |
| Container | Docker, Docker Compose |
| Proxy | Nginx |
| Monitoring | Prometheus, Sentry |

## Project Structure

```
pos_erp/
├── backend-api/            # FastAPI backend
│   ├── app/
│   │   ├── api/endpoints/  # 30+ API endpoint modules
│   │   ├── core/           # Config, security, database, logging, exceptions
│   │   ├── models/         # 27+ SQLAlchemy models
│   │   ├── schemas/        # Pydantic validation schemas
│   │   └── services/       # Gateways, notifications, storage, templates
│   ├── tests/              # Security audit, health check, async fixtures
│   └── requirements.txt
│
├── frontend-admin/         # Next.js admin dashboard (port 3000)
│   └── src/app/(dashboard)/
│       ├── products/       # Product management with inline brand/unit creation
│       ├── categories/     # Category management
│       ├── pos/            # Point of sale
│       ├── reports/        # 9-tab reporting dashboard
│       └── ...
│
├── frontend-member/        # Next.js member storefront (port 3001)
├── mobile-app/             # Expo React Native mobile app
├── ai-service/             # LangChain/OpenAI microservice (port 8001)
└── docker/                 # Docker and deployment configs
```

## Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 20+ (for local frontend dev)
- Python 3.12+ (for local backend dev)

### Using Docker (Recommended)

```bash
cd docker

# Start all services
docker compose up -d

# Access the applications
# Admin Panel:  http://localhost:3000
# Storefront:   http://localhost:3001
# API:          http://localhost:8000
# API Docs:     http://localhost:8000/docs
# MinIO Admin:  http://localhost:9001
```

### Initial Admin Setup

After starting the services, create the admin account:

```bash
# Register the admin user
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "email": "admin@pos-erp.com",
    "password": "Admin@123",
    "full_name": "System Admin",
    "phone": "01700000000",
    "role": "admin"
  }'

# Login to get the JWT token
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "Admin@123"}'
```

**Default Admin Credentials:**
| Field | Value |
|-------|-------|
| Username | `admin` |
| Password | `Admin@123` |
| Email | `admin@pos-erp.com` |

*Change the password immediately after first login.*

### Seed Data

```bash
# Seed chart of accounts (17 default accounts)
curl -X POST http://localhost:8000/api/v1/accounting/seed \
  -H "Authorization: Bearer <your-token>"

# Seed Bangladeshi products (24 categories, 500+ products)
python scripts/seed_bd_products.py
```

### Local Development

**Backend:**
```bash
cd backend-api
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # Edit with your settings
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

## API Documentation

Once the backend is running:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

### Key Endpoints

| Endpoint | Description |
|----------|-------------|
| `POST /api/v1/auth/login` | Admin login (username + password) |
| `POST /api/v1/auth/register` | Admin/staff registration |
| `POST /api/v1/members/login` | Member login (phone + membership number) |
| `POST /api/v1/members/register` | Member self-registration |
| `GET /api/v1/products/` | Product list with search, filter, pagination |
| `POST /api/v1/products/` | Create product |
| `PUT /api/v1/products/{id}` | Update product |
| `DELETE /api/v1/products/{id}` | Delete product |
| `GET /api/v1/products/categories` | List categories |
| `POST /api/v1/products/categories` | Create category |
| `GET /api/v1/products/brands` | List brands |
| `POST /api/v1/products/brands` | Create brand |
| `POST /api/v1/products/upload` | CSV import products |
| `POST /api/v1/products/categories/upload` | CSV import categories |
| `GET /api/v1/reports/sales/date-wise` | Date-wise sales report |
| `GET /api/v1/reports/sales/hourly` | Hourly sales pattern |
| `GET /api/v1/reports/products/sales` | Product sales with profit |
| `GET /api/v1/reports/categories/sales` | Category-wise sales |
| `GET /api/v1/reports/members/purchases` | Member purchase history |
| `GET /api/v1/reports/inventory/stock-movements` | Stock movement log |
| `GET /api/v1/reports/purchases/summary` | Purchase summary |
| `GET /api/v1/reports/profit-loss` | Profit and loss report |
| `GET /api/v1/reports/cashier/performance` | Cashier performance |
| `GET /api/v1/reports/daily-comparison` | Daily comparison (today vs yesterday) |
| `GET /api/v1/reports/products/low-stock` | Low stock products |
| `GET /api/v1/reports/products/expiring` | Expiring products |
| `GET /api/v1/dashboard/kpi` | Main KPIs |
| `GET /api/v1/inventory/low-stock-alerts` | Low stock alerts |
| `GET /api/v1/purchases/vendors/comparison` | Supplier comparison |
| `GET /api/v1/accounting/profit-loss` | P&L statement |
| `GET /api/v1/accounting/financial-ratios` | Financial ratios |
| `GET /api/v1/crm/ltv` | Member lifetime value |
| `GET /api/v1/crm/churn-risk` | Churn risk analysis |
| `GET /api/v1/crm/segments/advanced` | RFM segmentation |
| `GET /api/v1/inventory/abc-analysis` | ABC inventory analysis |
| `GET /api/v1/coupons/validate` | Validate promo code |
| `GET /api/v1/ecommerce/products` | Public product listing |
| `POST /api/v1/ecommerce/checkout` | Guest checkout |
| `GET /api/v1/currency/convert` | FX conversion |
| `POST /api/v1/edi/parse` | Parse EDI document |
| `GET /api/v1/soc2/checklist` | SOC 2 readiness |

### RBAC Permissions

| Role | Permissions |
|------|-------------|
| admin | Full access to everything |
| manager | Products, categories, inventory, orders, purchases, vendors, accounting, POS, members, delivery, reports, settings |
| inventory | Product CRUD, category CRUD, inventory full, vendor/purchase read |
| accountant | Accounting, reports, budgets, product/category/vendor read |
| cashier | POS full, order/payment create/read, product/category/member read |
| delivery | Delivery full, product/category/order/member read |
| member | POS read/write, product/category read, order/member read |

## Roadmap

- [x] Database schema design with auto-sync (missing columns added on startup)
- [x] Core API (Auth, Members, Products, POS, Vendors)
- [x] Admin frontend (Dashboard, Members, Products, Categories, POS, Reports)
- [x] Member storefront (catalog, cart, checkout, orders, account)
- [x] Mobile app (member + delivery)
- [x] AI service with forecasting and NLP queries
- [x] Real gateway integration (SMS, Email, WhatsApp)
- [x] Home delivery system with GPS tracking
- [x] Marketing automation with drip campaigns
- [x] Multi-company consolidation
- [x] Budget vs actual reporting
- [x] Multi-currency FX engine
- [x] EDI X12 parser
- [x] SSO/OAuth2
- [x] SOC 2 compliance checklist
- [x] CI/CD (GitHub Actions)
- [x] Production security hardening (MFA, rate limits, audit logs)
- [x] Load testing and optimization guide
- [x] Coupon/promo code engine
- [x] Monthly purchase obligation tracking
- [x] Subscription billing and recurring payments
- [x] Real-time WebSocket notifications
- [x] 12 comprehensive reports (sales, products, categories, members, inventory, purchases, profit/loss, cashier performance)
- [x] Products/Categories admin CRUD with inline brand/unit creation
- [ ] Advanced BI dashboards (Insights page created, expandable)
- [ ] PDF/Excel report export
- [ ] Scheduled report emails
- [ ] Custom report builder

## Testing

### Backend Tests (pytest)

**Infrastructure:** pytest + pytest-asyncio + httpx (FastAPI TestClient), configured via `backend-api/pytest.ini`

| Test File | Tests | Type | DB Required |
|-----------|-------|------|-------------|
| `tests/test_schemas.py` | 20 | Pydantic schema validation (Product, Vendor, Category, Order) | No |
| `tests/test_enterprise_fields.py` | 25 | Enterprise field boundaries (dimensions, HS code, bank details, customer info) | No |
| `tests/test_regression.py` | 8 | Regression tests for C-01, H-01, H-02, M-01 | No |
| `tests/test_auth.py` | 10 | Authentication, authorization, security headers | No |
| `tests/test_security.py` | 3 | Security headers, missing token, invalid credentials | No |
| `tests/test_security_advanced.py` | 12 | OWASP Top 10 (XSS, SQL injection, mass assignment, rate limiting) | No |
| `tests/test_health.py` | 1 | Health check endpoint | No |
| `tests/test_api_products.py` | 12 | Product/Category/Brand/Unit CRUD endpoints | Yes |
| `tests/test_api_vendors.py` | 10 | Vendor CRUD + validation endpoints | Yes |
| `tests/test_api_ecommerce.py` | 7 | Public ecommerce endpoints (products, categories, checkout) | Yes |

**Total: 82 test cases** (unit/schema, no database required)

**Additional: 26 integration/API tests** (require PostgreSQL test database)

**Schema validation coverage (no DB needed):**
- Product: empty name, negative price, discount >100%, length limits, empty-string-to-None conversion
- Vendor: phone regex, empty company name, bank/max length, credit_limit not in create
- Category: empty name, negative sort_order, hex color format
- Order: empty items, enum validation, negative charges, zero quantity
- Enterprise: HS code max 20 chars, negative dimensions rejected, shelf life >= 0, meta title <= 200 chars
- Regression: C-01 (get_product uses WHERE), H-01 (safe GROUP_BY dict), H-02 (no credit_limit in VendorCreate)

```bash
# Run all unit tests (no DB required)
cd backend-api
python -m pytest tests/unit/ -v --noconftest

# Run API/integration tests (requires PostgreSQL with test database)
python -m pytest tests/test_api_*.py -v

# Run all tests
python -m pytest tests/ -v --ignore=tests/unit/
```

### Frontend Tests (Vitest + React Testing Library)

**Infrastructure:** Vitest + jsdom + @testing-library/react + MSW, configured via `frontend-admin/vitest.config.ts`

| Test File | Tests | Type |
|-----------|-------|------|
| `src/__tests__/card.test.tsx` | 2 | UI component rendering |
| `src/__tests__/login.test.tsx` | - | Login flow (existing) |
| `src/__tests__/enterprise.test.tsx` | 12 | Utility functions (formatCurrency, formatDate), POS cart logic, enterprise form validation (products, vendors, members, categories, warehouse) |
| `src/__tests__/pos.test.tsx` | 12 | POS cart add/remove/quantity/subtotal, customer info fields, cash received/change calculation |

**Test coverage areas:**
- **POS**: Add to cart, increment/decrement quantity, remove items, subtotal calculation, member pricing, customer info fields (name, phone, email, address, birthday, gender, notes), cash received validation
- **Products**: Required fields, optional enterprise fields (HS code, origin, dimensions), empty-string-to-None coercion, numeric validation
- **Vendors**: Phone regex, bank details, credit limit >= 0, lead time >= 0
- **Members**: Blood group values, marital status values, phone patterns, nominee details
- **Categories**: Parent hierarchy, hex color validation
- **Warehouse**: Default flag, capacity validation

```bash
cd frontend-admin
npm test                      # Run all tests
npm run test:watch            # Watch mode
npm run coverage              # With coverage report
npm run test:e2e              # Playwright E2E tests
```

### Testing Roadmap (Recommended)

| Phase | Layer | Framework | Status |
|-------|-------|-----------|--------|
| 1. Unit tests | Backend models/schemas | pytest | ✅ Done (94 tests) |
| 1. Unit tests | Frontend components | Vitest + RTL | ✅ Done (26 tests) |
| 2. API tests | All REST endpoints | pytest + httpx | ✅ Done (29 tests) |
| 3. Database tests | CRUD, constraints, FK | pytest + asyncpg | ⏳ Pending |
| 4. Redis tests | Cache, session, OTP | pytest + redis | ⏳ Pending |
| 5. E2E tests | Full user flows | Playwright | ⏳ Pending |
| 6. Security tests | OWASP Top 10 | pytest + custom | ✅ Done (12 tests) |
| 7. Performance tests | Load testing | k6/Locust | ⏳ Pending |

### Fixed Vulnerabilities (Code Review)

| ID | Severity | Issue | Fix Location |
|----|----------|-------|-------------|
| C-01 | Critical | `get_product` ignored product_id (always returned first product) | `ecommerce.py:101` — added `.where(Product.id == product_id)` |
| H-01 | High | f-string SQL injection in reports | `reports.py:97-105` — replaced with safe dict lookup |
| H-02 | High | Mass assignment (credit_limit settable on vendor create) | `schemas/vendor.py:29` — removed from VendorCreate |
| M-01 | Medium | Missing input validation across all schemas | All schemas — added Field(ge=0, le=100, min_length, max_length, pattern) |
| M-04 | Medium | UUID fields typed as str | Accepted with model_post_init empty-string-to-None conversion |

## License

MIT
