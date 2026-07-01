# Performance Optimization Guide

## Database Indexes

Add these indexes for query performance (create as Alembic migration or raw SQL):

```sql
-- Members: frequent lookups
CREATE INDEX idx_members_phone ON members(phone);
CREATE INDEX idx_members_membership_number ON members(membership_number);
CREATE INDEX idx_members_status ON members(status);

-- Products: search & catalog
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_barcode ON products(barcode);
CREATE INDEX idx_products_sku ON products(sku);

-- Orders: member history
CREATE INDEX idx_orders_member ON orders(member_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created ON orders(created_at DESC);
CREATE INDEX idx_orders_member_status ON orders(member_id, status);

-- Order items: parent lookup
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);

-- Inventory: stock checks
CREATE INDEX idx_inventory_product_warehouse ON inventory(product_id, warehouse_id);
CREATE INDEX idx_inventory_reorder ON inventory(warehouse_id, reorder_level)
    WHERE quantity <= reorder_level;

-- Stock movements: history
CREATE INDEX idx_stock_movements_product ON stock_movements(product_id);
CREATE INDEX idx_stock_movements_warehouse ON stock_movements(warehouse_id);
CREATE INDEX idx_stock_movements_created ON stock_movements(created_at DESC);

-- Accounting: period queries
CREATE INDEX idx_journal_entries_date ON journal_entries(entry_date DESC);
CREATE INDEX idx_journal_lines_account ON journal_lines(account_id);
CREATE INDEX idx_journal_lines_entry ON journal_lines(journal_entry_id);

-- Notifications
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_notifications_recipient ON notifications(recipient);
CREATE INDEX idx_notifications_sent ON notifications(sent_at DESC);

-- Audit logs
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
```

## Connection Pool Tuning

Current: `pool_size=20, max_overflow=10`

```python
# For production with 500+ concurrent users:
engine = create_async_engine(url, pool_size=50, max_overflow=25, pool_pre_ping=True)
```

## Redis Caching Strategy

```python
# Cache expensive queries (add to service layer)
from redis import Redis
redis = Redis.from_url(settings.REDIS_URL)

async def get_cached_or_fetch(key: str, ttl: int, fetch_fn):
    cached = redis.get(key)
    if cached:
        return json.loads(cached)
    data = await fetch_fn()
    redis.setex(key, ttl, json.dumps(data, default=str))
    return data

# Suggested cache TTLs:
# - Dashboard summary: 60s
# - Product list: 120s
# - Category list: 300s
# - Low stock alerts: 30s
```

## Frontend Optimization

```typescript
// 1. Lazy load dashboard components
const RevenueChart = dynamic(() => import('@/components/charts/RevenueChart'), { ssr: false })

// 2. Debounce search inputs
// 3. Virtual scrolling for long lists (react-window)
// 4. Image optimization via next/image
// 5. Bundle analysis: npx next build && npx next-bundle-analyzer
```

## Async Background Jobs

Move heavy operations to Celery:
- Campaign sending (already using BackgroundTasks, but for 10k+ recipients use Celery)
- Report generation
- Data export
- AI predictions refresh

## Monitoring

```bash
# Prometheus metrics at /metrics
# Key metrics to alert on:
# - slowapi: rate_limit_exceeded_total
# - http: request_duration_seconds > 1s p99
# - db: connection pool utilization > 80%
```
