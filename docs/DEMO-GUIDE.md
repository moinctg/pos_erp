# POS ERP — Management Demo Guide

## System Overview

**POS ERP** is an AI-powered cooperative society & super shop management system designed for 500+ members. It covers POS, inventory, accounting, CRM, eCommerce, delivery, and AI-driven insights.

### Access Points

| Interface | URL | Status |
|-----------|-----|--------|
| Admin Dashboard | http://localhost | Need frontend fix |
| API | http://localhost:8000 | ✅ Working |
| API Docs (Swagger) | http://localhost:8000/docs | ✅ Working |
| API Docs (ReDoc) | http://localhost:8000/redoc | ✅ Working |
| AI Service | http://localhost:8001 | ✅ Running |

---

## Demo Flow

### 1. Register Admin User

```bash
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
```

### 2. Login & Get Token

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "Admin@123"}'
```

Save the returned token for authenticated requests.

### 3. Seed Chart of Accounts

```bash
curl -X POST http://localhost:8000/api/v1/accounting/seed \
  -H "Authorization: Bearer <token>"
```

Creates 17 default accounts (assets, liabilities, equity, revenue, expenses).

---

## Features to Demonstrate

### 🏪 Core Platform
- JWT authentication with role-based access (admin/manager/cashier/accountant/delivery/inventory)
- Multi-company hierarchy with consolidated reporting
- Full audit logging

### 👥 Member Management
- Member registration with KYC document upload
- Digital membership cards with QR codes
- Monthly contribution & purchase obligation tracking (default ৳100 minimum)
- Loyalty points system

### 🛒 Point of Sale
- Session management with cash counts
- Barcode scanning
- Hold/Recall orders
- Split payments across multiple methods
- Member pricing & verification

### 📦 Inventory
- Multi-warehouse with batch & expiry tracking
- Low stock alerts & auto-reorder suggestions
- ABC Analysis (Pareto classification)
- Physical count sheets

### 📊 Accounting
- Double-entry bookkeeping
- Trial balance, P&L, Balance sheet
- AR/AP Aging reports
- Financial ratios (current ratio, D/E, profit margin, ROE)
- Budget vs actual variance
- Multi-currency (10 currencies, auto-fetch rates)

### 🚚 Delivery
- Real-time GPS tracking
- Dynamic delivery charges (free >৳1000, half >৳500, flat ৳50)
- Status flow: packing → delivering → delivered

### 📢 CRM & Marketing
- Campaign management with multi-channel notifications
- Member LTV ranking (platinum/gold/silver/bronze)
- Churn risk prediction
- RFM segmentation
- Auto-responder drip campaigns

### 🛍️ eCommerce Storefront
- Product catalog with search & filters
- Wishlist & reviews
- Member-specific pricing
- Coupon/promo engine

### 🤖 AI Features
- Smart dashboard with natural language queries
- Sales forecasting
- Stockout prediction
- Supplier scoring & recommendations

### 🔒 Security
- MFA (TOTP)
- SSO/OAuth2 (Google, Microsoft, GitHub, Facebook)
- SOC 2 compliance checklist
- Rate limiting & security headers

---

## API Endpoints for Live Demo

### Dashboard
```bash
curl http://localhost:8000/api/v1/dashboard/kpi \
  -H "Authorization: Bearer <token>"
```

### Members
```bash
curl http://localhost:8000/api/v1/members/ \
  -H "Authorization: Bearer <token>"
```

### Inventory
```bash
curl http://localhost:8000/api/v1/inventory/low-stock-alerts \
  -H "Authorization: Bearer <token>"

curl http://localhost:8000/api/v1/inventory/abc-analysis \
  -H "Authorization: Bearer <token>"

curl http://localhost:8000/api/v1/inventory/expiry-alerts \
  -H "Authorization: Bearer <token>"
```

### Accounting
```bash
curl http://localhost:8000/api/v1/accounting/profit-loss \
  -H "Authorization: Bearer <token>"

curl http://localhost:8000/api/v1/accounting/financial-ratios \
  -H "Authorization: Bearer <token>"

curl http://localhost:8000/api/v1/accounting/aging-receivables \
  -H "Authorization: Bearer <token>"
```

### CRM
```bash
curl http://localhost:8000/api/v1/crm/ltv \
  -H "Authorization: Bearer <token>"

curl http://localhost:8000/api/v1/crm/churn-risk \
  -H "Authorization: Bearer <token>"

curl http://localhost:8000/api/v1/crm/segments/advanced \
  -H "Authorization: Bearer <token>"
```

### Purchases
```bash
curl http://localhost:8000/api/v1/purchases/vendors/comparison \
  -H "Authorization: Bearer <token>"

curl http://localhost:8000/api/v1/purchases/auto-reorder \
  -H "Authorization: Bearer <token>"
```

### Other Demos
```bash
# Monthly obligation report
curl http://localhost:8000/api/v1/members/monthly-obligation/report \
  -H "Authorization: Bearer <token>"

# Currency conversion
curl "http://localhost:8000/api/v1/currency/convert?from=USD&to=BDT&amount=100" \
  -H "Authorization: Bearer <token>"

# Coupon validation
curl "http://localhost:8000/api/v1/coupons/validate?code=WELCOME10" \
  -H "Authorization: Bearer <token>"

# SOC 2 checklist
curl http://localhost:8000/api/v1/soc2/checklist \
  -H "Authorization: Bearer <token>"
```

---

## Tech Stack (for management reference)

| Layer | Technology |
|-------|-----------|
| Frontend (Admin) | Next.js 14, TypeScript, Tailwind CSS |
| Frontend (Store) | Next.js 14, TypeScript, Framer Motion |
| Mobile | Expo React Native |
| Backend | FastAPI, Python 3.12 |
| Database | PostgreSQL 16 |
| Cache | Redis 7 |
| Message Queue | RabbitMQ |
| File Storage | MinIO / S3 |
| AI | LangChain, OpenAI |
| Container | Docker, Docker Compose |
| Proxy | Nginx |

---

## Troubleshooting

If services are not accessible:

```bash
# Check all running containers
docker ps

# Check container logs
docker logs pos_erp_api
docker logs pos_erp_frontend
docker logs pos_erp_nginx

# Restart services
cd docker && docker compose restart

# Rebuild and restart
cd docker && docker compose up -d --build
```

---

## Default Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | admin | Admin@123 |
| Email | admin@pos-erp.com | — |

*Change password immediately after first login.*
