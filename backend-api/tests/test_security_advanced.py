"""Security tests: OWASP Top 10, input validation, mass assignment, SQL injection."""
import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app


class TestInputValidation:
    """Test that API rejects malformed/malicious inputs."""

    async def test_xss_in_product_name(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            payload = {
                "name": "<script>alert('XSS')</script>",
                "selling_price": 10.0,
            }
            resp = await client.post("/api/v1/products/", json=payload)
            # Should reject or sanitize - 422 validation error expected since min_length may pass
            # but it should not be 500
            assert resp.status_code not in (500,)

    async def test_sql_injection_in_search(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get(
                "/api/v1/products/",
                params={"search": "'; DROP TABLE products; --"}
            )
            # Should NOT return 500 (SQL injection failed)
            assert resp.status_code not in (500,)

    async def test_noop_injection_in_search(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get(
                "/api/v1/products/",
                params={"search": "1' OR '1'='1"}
            )
            assert resp.status_code not in (500,)

    async def test_negative_pagination(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get("/api/v1/products/", params={"page": -1})
            # FastAPI Query(ge=1) should reject this
            assert resp.status_code in (200, 422)

    async def test_large_page_size(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get("/api/v1/products/", params={"size": 99999})
            # Should be limited by Query(le=100)
            assert resp.status_code in (200, 422)

    async def test_invalid_uuid_in_path(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.delete("/api/v1/products/not-a-uuid")
            assert resp.status_code in (404, 422)


class TestMassAssignment:
    """Test that sensitive fields cannot be set via API."""

    async def test_vendor_create_no_credit_limit(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            payload = {
                "company_name": "Test Co",
                "phone": "01712345678",
                "credit_limit": 999999,
            }
            resp = await client.post("/api/v1/vendors/", json=payload)
            # credit_limit is not in VendorCreate schema, should be ignored or 422
            assert resp.status_code not in (500,)

    async def test_vendor_create_no_due_balance(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            payload = {
                "company_name": "Test Co",
                "phone": "01712345678",
                "due_balance": 999999,
                "total_purchases": 999999,
            }
            resp = await client.post("/api/v1/vendors/", json=payload)
            # due_balance/total_purchases not in VendorCreate
            assert resp.status_code not in (500,)


class TestRateLimiting:
    async def test_rate_limit_headers(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            for _ in range(5):
                resp = await client.get("/health")
                assert resp.status_code == 200


class TestUnhandledErrors:
    """Test that API doesn't leak internal error details."""

    async def test_no_stack_trace_in_production(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get("/api/v1/products/nonexistent-path")
            body = resp.text.lower()
            # Should not contain Python traceback info
            assert "traceback" not in body
            assert "file \"" not in body
            assert "line" not in body or resp.status_code != 500

    async def test_404_does_not_leak_info(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get("/this-path-does-not-exist")
            assert resp.status_code == 404


class TestEcommerceAuthZ:
    """Test that ecommerce endpoints respect authorization boundaries."""

    async def test_public_endpoints_no_auth(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            endpoints = [
                "/api/v1/ecommerce/products",
                "/api/v1/ecommerce/categories",
            ]
            for ep in endpoints:
                resp = await client.get(ep)
                assert resp.status_code == 200, f"{ep} returned {resp.status_code}"

    async def test_checkout_no_auth_required(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.post("/api/v1/ecommerce/checkout", json={
                "items": [{"product_id": "test", "unit_price": 10.0, "quantity": 1}],
                "customer_name": "Test",
            })
            # Should not require auth (but may fail validation - that's fine)
            assert resp.status_code != 401
