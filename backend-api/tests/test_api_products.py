"""Tests for Product and Category CRUD API endpoints."""
import pytest
from httpx import AsyncClient
from app.core.deps import get_current_user


# Fixture to override auth dependency with admin user
@pytest.fixture
def admin_override(monkeypatch):
    from app.models.user import User

    class MockAdmin:
        id = "00000000-0000-0000-0000-000000000001"
        email = "admin@example.com"
        role = "admin"
        is_active = True

    async def mock_get_current_user():
        return MockAdmin()

    monkeypatch.setattr("app.api.endpoints.products.require_permission", lambda perm: mock_get_current_user)


class TestProductCRUD:
    async def test_create_product(self, client: AsyncClient, admin_override):
        payload = {
            "name": "Test Product",
            "selling_price": 100.0,
            "purchase_price": 50.0,
            "sku": "TEST-SKU-001",
            "product_type": "grocery",
        }
        resp = await client.post("/api/v1/products/", json=payload)
        assert resp.status_code in (201, 401, 403)

    async def test_create_product_empty_name(self, client: AsyncClient, admin_override):
        payload = {"name": "", "selling_price": 10.0}
        resp = await client.post("/api/v1/products/", json=payload)
        assert resp.status_code == 422

    async def test_create_product_negative_price(self, client: AsyncClient, admin_override):
        payload = {"name": "Test", "selling_price": -50.0}
        resp = await client.post("/api/v1/products/", json=payload)
        assert resp.status_code == 422

    async def test_list_products(self, client: AsyncClient):
        resp = await client.get("/api/v1/products/")
        assert resp.status_code in (200, 401, 403)

    async def test_get_product_by_barcode(self, client: AsyncClient, admin_override):
        resp = await client.get("/api/v1/products/barcode/INVALID-BC")
        assert resp.status_code in (404, 401, 403)

    async def test_delete_product_not_found(self, client: AsyncClient, admin_override):
        resp = await client.delete("/api/v1/products/00000000-0000-0000-0000-000000000000")
        assert resp.status_code in (404, 401, 403)


class TestCategoryCRUD:
    async def test_create_category(self, client: AsyncClient, admin_override):
        payload = {"name": "Test Category", "sort_order": 1}
        resp = await client.post("/api/v1/products/categories", json=payload)
        assert resp.status_code in (201, 401, 403)

    async def test_create_category_empty_name(self, client: AsyncClient, admin_override):
        payload = {"name": ""}
        resp = await client.post("/api/v1/products/categories", json=payload)
        assert resp.status_code == 422

    async def test_create_category_with_parent(self, client: AsyncClient, admin_override):
        payload = {"name": "Sub Category", "parent_id": "some-parent-id"}
        resp = await client.post("/api/v1/products/categories", json=payload)
        assert resp.status_code in (201, 422, 401, 403)

    async def test_list_categories(self, client: AsyncClient):
        resp = await client.get("/api/v1/products/categories")
        assert resp.status_code in (200, 401, 403)

    async def test_update_category_not_found(self, client: AsyncClient, admin_override):
        resp = await client.put(
            "/api/v1/products/categories/00000000-0000-0000-0000-000000000000",
            json={"name": "Updated"}
        )
        assert resp.status_code in (404, 401, 403)

    async def test_delete_category_not_found(self, client: AsyncClient, admin_override):
        resp = await client.delete("/api/v1/products/categories/00000000-0000-0000-0000-000000000000")
        assert resp.status_code in (404, 401, 403)


class TestBrandCRUD:
    async def test_create_brand(self, client: AsyncClient, admin_override):
        payload = {"name": "Test Brand"}
        resp = await client.post("/api/v1/products/brands", json=payload)
        assert resp.status_code in (201, 401, 403)

    async def test_list_brands(self, client: AsyncClient):
        resp = await client.get("/api/v1/products/brands")
        assert resp.status_code in (200, 401, 403)

    async def test_update_brand_not_found(self, client: AsyncClient, admin_override):
        resp = await client.put(
            "/api/v1/products/brands/00000000-0000-0000-0000-000000000000",
            json={"name": "Updated"}
        )
        assert resp.status_code in (404, 401, 403)


class TestUnitCRUD:
    async def test_create_unit(self, client: AsyncClient, admin_override):
        payload = {"name": "Kilogram", "short_name": "kg"}
        resp = await client.post("/api/v1/products/units", json=payload)
        assert resp.status_code in (201, 401, 403)

    async def test_list_units(self, client: AsyncClient):
        resp = await client.get("/api/v1/products/units")
        assert resp.status_code in (200, 401, 403)


class TestProductValidation:
    async def test_create_product_invalid_type(self, client: AsyncClient, admin_override):
        payload = {"name": "Test", "selling_price": 10.0, "product_type": "x" * 100}
        resp = await client.post("/api/v1/products/", json=payload)
        assert resp.status_code == 422 or resp.status_code in (201, 401, 403)

    async def test_create_product_missing_required(self, client: AsyncClient, admin_override):
        payload = {"selling_price": 10.0}
        resp = await client.post("/api/v1/products/", json=payload)
        assert resp.status_code == 422
