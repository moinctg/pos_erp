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

## Monthly Obligation Minimum Purchase

Located in: `backend-api/app/api/endpoints/monthly_obligation.py`

- Default: `100.0` (constant `DEFAULT_MIN_PURCHASE`)
- Persistence: stored in `system_settings` table with key `monthly_minimum_purchase_amount`
- API: `POST /members/monthly-obligation/set-minimum?min_amount=X`
- New records use the stored setting; `_refresh_obligations()` reads from `system_settings`
- Fallback: `100.0` if no setting exists

## Member Points & Credit Management

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/members/{id}/points` | POST | Add/remove points with reason (negative = remove) |
| `/members/{id}/points/logs` | GET | Paginated points history |
| `/members/{id}/credit` | PUT | Update credit limit with reason |
| `/members/{id}/credit/logs` | GET | Paginated credit change history |

Models: `MemberPointsLog`, `MemberCreditLog` in `backend-api/app/models/member.py`

## Role/Permission Management

Located in: `backend-api/app/api/endpoints/permissions.py`, `backend-api/app/models/role.py`

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/permissions/modules` | GET | List all modules + actions (`AVAILABLE_MODULES`) |
| `/permissions/roles` | GET | List roles + JSONB permissions |
| `/permissions/roles/{role}` | GET | Get specific role's permissions |
| `/permissions/roles/{role}` | PUT | Set permissions `{module: [actions]}` |
| `/permissions/roles/{role}` | DELETE | Reset to hardcoded defaults |

- Auth: `require_permission` in `deps.py` checks `role_permissions` DB table first, falls back to `ROLE_PERMISSIONS`
- Frontend: `settings/permissions/page.tsx` — role selector + module-action toggle grid

## DevOps / CI-CD

### Quick Start

```bash
make dev          # Start dev (core: postgres, redis, backend, admin frontend as FAST prod build)
make dev-hot      # Start dev WITH hot reload (next dev) - only on machines with spare CPU/RAM
make dev-full     # Start FULL dev stack (adds storefront, nginx, rabbitmq, minio, ai)
make dev-build    # Build and start
make stop         # Stop all containers
make logs         # Tail all logs
make logs-backend # Tail backend logs only
```

### Memory Limits & the `full` profile

- Every service has an enforced `mem_limit` / `mem_reservation` (plain `docker compose`, not Swarm — these are the only ones `docker compose up` honors; `deploy.resources` is silently ignored outside Swarm).
- Non-essential services (`frontend-member`, `nginx`, `rabbitmq`, `minio`, `ai-service`) are gated behind the `full` profile via `docker/docker-compose.override.yml`, so the default `make dev` runs only 4 containers. This avoids OOM on low-RAM hosts.
- **The admin frontend runs as a PRODUCTION build (`next build && next start`) by DEFAULT** — its `Dockerfile` CMD and the `make dev` target both use the fast build. `next dev` (hot reload) is opt-in ONLY via `make dev-hot` / `docker/docker-compose.hot.yml`. This is essential on low-CPU hosts: `next dev` on-demand compiling pegs all cores, which starves the API (DB connect timeouts, 100-190s request times). Do NOT run `next dev` on constrained machines.
- `frontend-admin` / `frontend-member` set `NODE_OPTIONS=--max-old-space-size=1024` to cap the Node heap.
- Production (`docker compose -f docker/docker-compose.yml -f docker/docker-compose.prod.yml`) starts ALL services (profiles are not applied) with the same memory limits.
- If the stack OOM-crashes with `ENOMEM: not enough memory, scandir ...`, the host RAM is exhausted (not the container): increase the Windows pagefile / Docker Desktop VM RAM, or use `make dev` (core only).

### Testing

```bash
make test-backend      # Backend unit tests
make test-admin        # Frontend-admin tests
make test-member       # Frontend-member tests
make test-all          # All tests
make lint              # Lint all code
make ci                # CI pipeline locally
```

### Database

```bash
make migrate     # Run migrations
make seed        # Seed initial data
make shell-db    # psql shell
make reset-db    # Drop & recreate
```

### CI/CD Pipelines

| File | Purpose |
|------|---------|
| `.github/workflows/ci.yml` | CI: lint → test → security scan → Docker build |
| `.github/workflows/deploy.yml` | CD: deploy to VPS via SSH + Docker Compose |

**CI triggers:** push/PR to `main` and `develop`.
**CD triggers:** successful CI on `main`, or manual `workflow_dispatch`.

**GitHub Secrets required for CD:**
- `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_PORT`
- `SLACK_WEBHOOK` (optional — deployment notifications)

### Docker Compose Files

| File | Purpose |
|------|---------|
| `docker/docker-compose.yml` | Dev stack (7 services) |
| `docker/docker-compose.prod.yml` | Production overlay (resource limits, SSL, env vars) |
| `docker/docker-compose.override.yml` | Local overrides (port mapping) |
| `docker/docker-compose.monitoring.yml` | Prometheus + Grafana + Node Exporter + cAdvisor |

### Production Deployment

```bash
# 1. SSH into VPS
ssh user@your-server

# 2. Clone & configure
git clone https://github.com/your-org/pos-erp /opt/pos-erp
cd /opt/pos-erp
cp .env.production.example .env
nano .env  # Fill in SECRET_KEY, DB_PASSWORD, etc.

# 3. Deploy
docker compose -f docker/docker-compose.yml -f docker/docker-compose.prod.yml up -d

# 4. Verify
curl http://localhost:8000/health
curl http://localhost:3000
```

### Monitoring

```bash
# Start monitoring stack alongside main stack
docker compose -f docker/docker-compose.monitoring.yml up -d

# Access:
# - Prometheus: http://localhost:9090
# - Grafana:    http://localhost:3002 (admin/admin)
# - Node Exp:   http://localhost:9100/metrics
```

### Project Structure (DevOps-relevant)

```
├── .github/workflows/
│   ├── ci.yml          # CI pipeline
│   └── deploy.yml      # CD pipeline
├── docker/
│   ├── docker-compose.yml             # Dev
│   ├── docker-compose.prod.yml        # Production overlay
│   ├── docker-compose.override.yml    # Local overrides
│   ├── docker-compose.monitoring.yml  # Prometheus/Grafana
│   ├── Dockerfile.backend
│   ├── Dockerfile.frontend
│   ├── Dockerfile.ai
│   ├── Dockerfile.storefront
│   ├── nginx/
│   │   ├── nginx.conf
│   │   └── sites/default.conf
│   └── prometheus/prometheus.yml
├── backend-api/
│   ├── Dockerfile
│   └── .dockerignore
├── frontend-admin/
│   ├── Dockerfile
│   └── .dockerignore
├── frontend-member/
│   ├── Dockerfile       # NEW
│   └── .dockerignore    # NEW
└── Makefile             # Dev commands
```