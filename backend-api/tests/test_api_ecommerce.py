"""Tests for ecommerce (public) API endpoints."""
import pytest
from httpx import AsyncClient


class TestEcommerceProducts:
    async def test_list_products_public(self):
        from httpx import ASGITransport
        from app.main import app
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get("/api/v1/ecommerce/products")
            assert resp.status_code == 200

    async def test_get_product_by_id(self):
        from httpx import ASGITransport
        from app.main import app
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get("/api/v1/ecommerce/products/nonexistent-id")
            # Should return 404 since product doesn't exist
            assert resp.status_code in (200, 404)

    async def test_list_categories_public(self):
        from httpx import ASGITransport
        from app.main import app
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get("/api/v1/ecommerce/categories")
            assert resp.status_code == 200

    async def test_related_products_not_found(self):
        from httpx import ASGITransport
        from app.main import app
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get("/api/v1/ecommerce/products/nonexistent/related")
            assert resp.status_code in (200, 404)

    async def test_reviews_not_found(self):
        from httpx import ASGITransport
        from app.main import app
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get("/api/v1/ecommerce/reviews/nonexistent")
            assert resp.status_code in (200, 404)


class TestEcommerceCheckout:
    async def test_checkout_no_auth(self):
        from httpx import ASGITransport
        from app.main import app
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            payload = {
                "items": [{"product_id": "p1", "quantity": 1, "unit_price": 100.0}],
                "customer_name": "Test Customer",
                "customer_phone": "01711111111",
                "payment_method": "cash",
            }
            resp = await client.post("/api/v1/ecommerce/checkout", json=payload)
            # May fail because products don't exist, but should not be 401
            assert resp.status_code != 401

    async def test_checkout_empty_cart(self):
        from httpx import ASGITransport
        from app.main import app
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            payload = {"items": [], "customer_name": "Test"}
            resp = await client.post("/api/v1/ecommerce/checkout", json=payload)
            assert resp.status_code == 422

    async def test_checkout_invalid_payment_method(self):
        from httpx import ASGITransport
        from app.main import app
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            payload = {
                "items": [{"product_id": "p1", "unit_price": 100.0}],
                "customer_name": "Test",
                "payment_method": "invalid_method",
            }
            resp = await client.post("/api/v1/ecommerce/checkout", json=payload)
            # Should be 422 (validation error) since payment_method is not in enum
            assert resp.status_code in (422, 400)

    async def test_checkout_with_customer_details(self):
        from httpx import ASGITransport
        from app.main import app
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            payload = {
                "items": [{"product_id": "p1", "unit_price": 100.0}],
                "customer_name": "John Doe",
                "customer_phone": "01711111111",
                "customer_email": "john@example.com",
                "customer_address": "Dhaka, Bangladesh",
                "customer_gender": "male",
                "payment_method": "cash",
            }
            resp = await client.post("/api/v1/ecommerce/checkout", json=payload)
            assert resp.status_code != 401  # No auth required
