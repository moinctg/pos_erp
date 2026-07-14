# POS ERP — Architecture & Implementation Review Plan

## Review Summary

The codebase shows a **well-structured microservices-influenced design** with a monorepo layout. Below are findings across architecture, database, APIs, and implementation, ordered by severity.

---

## Critical Issues

### 1. No Production Database Migrations
`backend-api/alembic/versions/` is **empty** — only `env.py` and a mako template exist.
`app/core/database.py:27` uses `Base.metadata.create_all`, which:
- Cannot track schema evolution
- Cannot rollback failed migrations
- Breaks when multiple services share the same DB
- Blocks production deployments with zero-downtime strategies

### 2. No Unit/Integration Tests
`tests/` contains only `load/`, `optimization/`, and `security/` subdirectories.
- No tests for models, schemas, or endpoint logic
- No pytest fixtures or conftest files
- Business-critical flows (POS checkout, accounting double-entry, payment webhooks) are untested

### 3. Inconsistent & Insecure Auth Between Admin and Member APIs
- Admin tokens store `{sub, role}` (auth.py:42)
- Member tokens store `{sub, type="member"}` (orders.py:48)
- `orders.py:42-57` manually decodes JWT instead of using a shared dependency, bypassing algorithm/issuer validation
- No `iss`, `aud`, or `jti` claims; no token revocation mechanism

### 4. Missing SSO/OAuth2 & RabbitMQ Consumers
README claims SSO (Google/Microsoft/GitHub/Facebook) and real-time RabbitMQ, but:
- `app/api/endpoints/sso.py` exists but SSO flows are stubbed or incomplete
- No consumer/service code for RabbitMQ message processing (only `RABBITMQ_URL` in docker-compose)

---

## High-Priority Issues

### 5. Rate Limiter Behind Proxy
`slowapi` uses `get_remote_address` (main.py:28). Behind Nginx, all requests appear from `172.x.x.x`, causing:
- Single-client rate limiting
- Potential lockout of legitimate traffic

### 6. No Idempotency for Payment Webhooks
Payment gateway callbacks (`ipn_response`) lack:
- Idempotency key check
- Replay protection
- Signature verification (SSLCommerz/bKash/Nagad)

### 7. Accounting: No Balance Verification
`JournalLine` allows any debit/credit values (accounting.py:52-62). There is:
- No guard ensuring `debit == credit` per entry
- No cumulative balance validation against parent accounts
- Risk of unbalanced books

### 8. Frontend Loosely Coupled, But Unverified
Docker Compose only defines `frontend-admin` (port 3000). `frontend-member` is missing from docker-compose.
No evidence of shared types/api-client packages between frontends.

---

## Medium-Priority Issues

### 9. No Request-Level Validation Schemas for Some Endpoints
- `orders.py:24-34` and `pos.py` define Pydantic models inline instead of in `schemas/`
- Some storefront endpoints use raw `BaseModel` rather than full schema validation

### 10. CORS Configuration Too Broad for Production
`main.py:66-71` allows all methods and headers. Restrict to explicit values + validated origins.

### 11. Default Secret Key in Config
`app/core/config.py:12` ships with a hardcoded default secret key. Although `.env.example` should override it, the in-code default is a deployment risk.

### 12. Venv Committed to Repo
`backend-api/myenv/` is tracked. It bloats the repo and risks platform-specific binary leaks.

---

## Low-Priority / Design Notes

| Area | Status |
|------|--------|
| Database Schema | Well normalized, proper UUIDs, FKs, enums, cascade rules |
| Service Layer | Gateway abstraction (SMS/Email/WhatsApp) is clean |
| Security Headers | Implemented via middleware |
| Prometheus | Mounted at `/metrics` |
| Audit Logging | Comprehensive `AuditLog` model with actions and IP tracking |
| Multi-warehouse | Properly modeled with inventory + batch tracking |
| Accounting | Double-entry modeled but enforcement missing |
| Product Model | Strong — variants, categories, pricing tiers, expiry |

---

## Recommended Plan

### Phase 1 — Fix Critical Gaps (Immediate)
1. **Add Alembic migrations**: Generate initial migration from models, enforce `alembic upgrade head` in CI/CD and docker-entrypoint.
2. **Add test scaffolding**: pytest + httpx fixtures, cover models, schemas, and at least these endpoints:
   - `POST /api/v1/pos/orders` (checkout, inventory deduction, loyalty calc)
   - `POST /api/v1/accounting/journal-entries` (double-entry balance)
   - `POST /api/v1/payments/{order_id}` (idempotency)
3. **Unify auth**: Create a single JWT dependency with `iss`, `aud`, `jti`, and a Redis-backed token blocklist.

### Phase 2 — Harden Production Readiness
4. **Fix rate limiting**: Pass `X-Forwarded-For` via Nginx and configure `slowapi` behind proxy.
5. **Add payment webhook idempotency**: Store idempotency key + gateway signature.
6. **Enforce accounting balance**: Pydantic validator / DB trigger or service-layer check.
7. **Add frontend-member to docker-compose** and verify service dependency order.

### Phase 3 — Cleanup & Polish
8. Remove `myenv/` from git.
9. Restrict CORS methods/headers to explicit lists.
10. Replace in-code defaults for secrets with mandatory env vars or fail-fast.
11. Complete SSO flows and add RabbitMQ consumer examples.

---

## Out of Scope
- Full security audit (penetration testing)
- Frontend UI/UX review
- Performance load testing (already in `tests/load`)
- Deployment to production infrastructure
