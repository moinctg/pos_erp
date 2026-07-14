# POS ERP - Development Guide

## RBAC Permissions

Located in: `backend-api/app/core/deps.py`

| Role | Permissions |
|------|-------------|
| admin | `["*"]` - Full access to all modules |
| manager | Full CRUD for products, categories, inventory, orders, purchases, vendors, accounting, pos, members, delivery, reports, dashboard, settings, etc. |
| inventory | Product CRUD, category CRUD, inventory full, vendor read, purchase read, order read |
| accountant | Product read, category read, vendor read, accounting full, reports, purchase read, order read, payments read |
| cashier | Product read, category read, member read, POS full, order create/read, payment create/read |
| delivery | Product read, category read, delivery full, order read, member read |
| member | Product read, category read, POS read/write, order read, member read |

## Public Ecommerce Endpoints

Located in: `backend-api/app/api/endpoints/ecommerce.py`

- `GET /ecommerce/products` - Public product listing (no auth required)
- `GET /ecommerce/products/{id}` - Single product details (no auth)
- `GET /ecommerce/categories` - Category list (no auth)
- `GET /ecommerce/products/{id}/related` - Related products
- `GET /ecommerce/reviews/{id}` - Product reviews
- `POST /ecommerce/checkout` - Place order without registration (no auth required)

## Bangladeshi Products Seed

Located in: `backend-api/scripts/bd_products_data.py`

24 categories with English + Bangla names:
- Rice & Flour, Pulses, Spices, Edible Oil, Salt & Sugar
- Snacks & Biscuits, Tea/Coffee, Vegetables, Fruits, Fish, Meat & Poultry
- Dairy & Eggs, Beverages, Soap & Detergent, Personal Care, Household
- Baby Care, Stationery, Bakery & Bread, Frozen Food
- Confectionery & Sweets, Packaged Food

Run with: `python scripts/seed_bd_products.py`

## Linting/Testing Commands

```bash
# Backend - check syntax
python -m py_compile app/api/endpoints/ecommerce.py

# Frontend - run type check (if available)
cd frontend-member && npm run build
cd frontend-admin && npm run build
```