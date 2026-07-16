# POS ERP — AI-Powered Cooperative Society & Super Shop Management System

A comprehensive ERP system for cooperative societies and super shops with 500+ members, featuring a member storefront, mobile apps, real gateway integrations, and enterprise-grade features.

## Features

### 🏪 Core Platform
- **Authentication**: JWT login/register, role-based access (admin/manager/cashier/accountant/delivery/inventory), MFA (TOTP), SSO (Google/Microsoft/GitHub/Facebook)
- **Multi-Company**: Parent/subsidiary hierarchy, inter-company transactions, consolidated reporting
- **Audit Logging**: Full audit trail of all CRUD operations, logins, exports

### 👥 Member Management
- Self-registration portal with KYC document upload (NID, passport, etc.)
- Digital membership cards with QR codes
- Family information tracking
- Monthly contribution tracking
- Loyalty points system with earn/redeem/expire
- Credit limit management
- **Monthly Purchase Obligation**: Auto-tracks every member's monthly minimum purchase (default ৳100), compliance reports, non-compliant member lists

### 🛒 Point of Sale (POS)
- Session management (open/close with cash counts)
- Barcode scanning support
- Multiple payment methods (Cash, Mobile Banking, Card, Member Credit)
- **Hold/Recall orders**: Place orders on hold and resume later
- **Split payments**: Divide payment across multiple methods
- Invoice generation
- Real-time inventory deduction
- Member verification with special pricing

### 📦 Inventory Management
- Multi-warehouse support
- Batch & expiry tracking
- Reorder level alerts with auto-reorder suggestions
- Stock movements (purchase, sale, return, adjustment, transfer, damage)
- **ABC Analysis**: Pareto classification (A=70% revenue, B=20%, C=10%)
- **Physical Count**: System-generated count sheets with adjustment workflow
- **Expiry Alerts**: Critical (7 days), warning (30 days), notice with action recommendations

### 📋 Purchases
- Purchase orders with approval workflow (draft → approved → received)
- Goods receipt with auto-stock-update
- **Auto-reorder**: Generate POs automatically from low stock alerts
- **Purchase Returns**: Full reversal with stock deduction and vendor balance update
- Supplier comparison engine
- Vendor scorecard (quality, delivery, pricing, communication weighted scoring)

### 📊 Accounting
- Double-entry bookkeeping with debit/credit validation
- Chart of accounts (asset/liability/equity/revenue/expense)
- Trial balance, P&L, Balance sheet, Cash book
- Sales & purchase ledgers (running balance)
- **AR Aging**: Receivables bucketed 0–30, 31–60, 61–90, 90+ days
- **AP Aging**: Payables aging with overdue vendor tracking
- **Financial Ratios**: Current ratio, quick ratio, D/E, profit margin, ROE
- Budget vs actual variance reports
- Multi-currency FX conversion (10 currencies, auto-fetch rates)

### 🚚 Delivery & Logistics
- Delivery order assignment to delivery boys
- Real-time GPS location tracking
- Dynamic delivery charge calculation (free >1000, half >500, flat 50)
- Status flow: packing → delivering → delivered
- Route optimization (area-based grouping)

### 📢 CRM & Marketing
- Campaign management (draft → scheduled → sending → sent)
- Multi-channel notifications (SMS/Email/WhatsApp/Push)
- **Member Lifetime Value (LTV)** ranking with tier (platinum/gold/silver/bronze)
- **Churn Risk Prediction**: Score-based risk levels (critical/high/medium/low)
- **RFM Segmentation**: Champions, loyal, potential, at-risk, new, lost
- **Auto-responders**: Event-triggered drip campaigns (birthday, inactivity, order placed, etc.)
- Birthday & renewal reminders

### 🛍️ eCommerce Storefront
- Modern landing page with motion design (Hero, Features, Stats, Testimonials, CTA)
- Product catalog with category filter & search
- Quick view / add to cart
- Product wishlist (member-specific)
- Product reviews & ratings (1–5 stars with comments)
- Related products ("also bought" co-occurrence)
- Member-specific pricing
- **Coupon/Promo Engine**: Percentage or fixed discount, min purchase, max discount, usage limits
- Loyalty points & cashback

### 📱 Mobile Apps
- **Member App**: Product browsing, cart, checkout, order history, account
- **Delivery App**: Available orders, accept deliveries, status flow, GPS update

### 🤖 AI Features
- Smart dashboard with natural language queries (LangChain + OpenAI)
- Sales forecasting with trend/seasonal detection
- Inventory stockout prediction
- Reorder suggestions
- Supplier weighted scoring & recommendations
- Seasonal trend analysis

### 🔒 Security & Compliance
- Password hashing (bcrypt), JWT tokens, MFA (TOTP via pyotp)
- Rate limiting (slowapi), security headers, CORS
- SSO / OAuth2 (Google, Microsoft, GitHub, Facebook)
- **SOC 2 Checklist**: 8-category, 42-control readiness assessment
- Sentry error tracking, Prometheus metrics
- Full audit logging

### 🔄 Integrations
- **EDI**: X12 parser for 850 (PO), 810 (Invoice), 856 (ASN)
- **Real Gateways**: SMTP email, Twilio SMS, Twilio WhatsApp via abstraction layer
- MinIO/S3 file storage for KYC documents
- RabbitMQ message queue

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
├── backend-api/            # FastAPI backend
│   ├── app/
│   │   ├── api/endpoints/  # 30 API endpoint modules
│   │   ├── core/           # Config, security, database, logging, exceptions
│   │   ├── models/         # 27 SQLAlchemy models
│   │   ├── schemas/        # Pydantic validation schemas
│   │   └── services/       # Gateways, notifications, storage, templates
│   ├── tests/              # Security audit, health check, async fixtures
│   └── requirements.txt
│
├── frontend-admin/         # Next.js admin dashboard (port 3000)
├── frontend-member/        # Next.js member storefront (port 3001)
├── mobile-app/             # Expo React Native mobile app
├── ai-service/             # LangChain/OpenAI microservice (port 8001)
└── docker/                 # Docker & deployment configs
    ├── docker-compose.yml
    ├── docker-compose.prod.yml
    ├── docker-compose.override.yml
    ├── Dockerfile.backend
    ├── Dockerfile.frontend
    ├── Dockerfile.storefront
    ├── Dockerfile.ai
    └── nginx/
```

## Quick Start

### Prerequisites
- Docker & Docker Compose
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

### Seed Chart of Accounts

```bash
curl -X POST http://localhost:8000/api/v1/accounting/seed \
  -H "Authorization: Bearer <your-token>"
```

This creates 17 default accounts (assets, liabilities, equity, revenue, expenses).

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

**Frontend (Storefront):**
```bash
cd frontend-member
npm install
npm run dev
# Opens at http://localhost:3001
```

**Frontend (Admin):**
```bash
cd frontend-admin
npm install
npm run dev
# Opens at http://localhost:3000
```

## API Documentation

Once the backend is running:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

### Key Endpoints

| Endpoint | Description |
|----------|-------------|
| `POST /api/v1/auth/login` | Admin login (username + password) |
| `POST /api/v1/members/login` | Member login (phone + membership number) |
| `POST /api/v1/members/register` | Member self-registration |
| `GET /api/v1/dashboard/kpi` | Main KPIs |
| `GET /api/v1/inventory/low-stock-alerts` | Low stock alerts |
| `GET /api/v1/purchases/vendors/comparison` | Supplier comparison |
| `POST /api/v1/accounting/seed` | Seed chart of accounts |
| `GET /api/v1/accounting/profit-loss` | P&L statement |
| `GET /api/v1/accounting/financial-ratios` | Financial ratios |
| `GET /api/v1/accounting/aging-receivables` | AR aging report |
| `GET /api/v1/accounting/aging-payables` | AP aging report |
| `GET /api/v1/crm/ltv` | Member lifetime value |
| `GET /api/v1/crm/churn-risk` | Churn risk analysis |
| `GET /api/v1/crm/segments/advanced` | RFM segmentation |
| `GET /api/v1/inventory/abc-analysis` | ABC inventory analysis |
| `GET /api/v1/inventory/expiry-alerts` | Expiry alerts |
| `GET /api/v1/inventory/auto-reorder-suggestions` | Reorder suggestions |
| `GET /api/v1/purchases/auto-reorder` | Auto-generate POs |
| `GET /api/v1/members/monthly-obligation/report` | Monthly obligation report |
| `GET /api/v1/coupons/validate` | Validate promo code |
| `GET /api/v1/ecommerce/reviews/{product_id}` | Product reviews |
| `GET /api/v1/ecommerce/products/{id}/related` | Related products |
| `GET /api/v1/currency/convert` | FX conversion |
| `POST /api/v1/edi/parse` | Parse EDI document |
| `GET /api/v1/soc2/checklist` | SOC 2 readiness |

## Roadmap

- [x] Database schema design
- [x] Core API (Auth, Members, Products, POS, Vendors)
- [x] Admin frontend (Dashboard, Members, Products, POS, Reports)
- [x] Member storefront (catalog, cart, checkout, orders, account)
- [x] Mobile app (member + delivery)
- [x] AI service with forecasting & NLP queries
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
- [x] Load testing & optimization guide
- [x] Coupon/promo code engine
- [x] Monthly purchase obligation tracking
- [x] Subscription billing & recurring payments (endpoint + admin UI)
- [x] Real-time WebSocket notifications (backend ws.py + React hook)
- [ ] Advanced BI dashboards (Insights page created, expandable)

## License

MIT
