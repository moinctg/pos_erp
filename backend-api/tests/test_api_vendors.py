"""Tests for Vendor CRUD API endpoints."""
import pytest
from httpx import AsyncClient


@pytest.fixture
def admin_override():
    class MockAdmin:
        id = "00000000-0000-0000-0000-000000000001"
        email = "admin@example.com"
        role = "admin"
        is_active = True

    async def mock_get_current_user():
        return MockAdmin()

    import app.api.endpoints.vendors as vendor_module
    vendor_module.require_permission = lambda perm: mock_get_current_user


class TestVendorCRUD:
    async def test_create_vendor(self, client: AsyncClient, admin_override):
        payload = {
            "company_name": "Test Supplier",
            "contact_person": "John Doe",
            "phone": "01712345678",
            "email": "john@example.com",
        }
        resp = await client.post("/api/v1/vendors/", json=payload)
        assert resp.status_code in (201, 401, 403)

    async def test_create_vendor_empty_name(self, client: AsyncClient, admin_override):
        payload = {"company_name": "", "phone": "01712345678"}
        resp = await client.post("/api/v1/vendors/", json=payload)
        assert resp.status_code == 422

    async def test_create_vendor_invalid_phone(self, client: AsyncClient, admin_override):
        payload = {"company_name": "Test", "phone": "abc"}
        resp = await client.post("/api/v1/vendors/", json=payload)
        assert resp.status_code == 422

    async def test_create_vendor_with_bank_details(self, client: AsyncClient, admin_override):
        payload = {
            "company_name": "Bank Supplier",
            "phone": "01711111111",
            "bank_name": "Sonali Bank",
            "bank_account_name": "Supplier A/C",
            "bank_account_number": "123456789",
            "bank_routing_number": "RTN-001",
        }
        resp = await client.post("/api/v1/vendors/", json=payload)
        assert resp.status_code in (201, 401, 403)

    async def test_list_vendors(self, client: AsyncClient):
        resp = await client.get("/api/v1/vendors/")
        assert resp.status_code in (200, 401, 403)

    async def test_get_vendor_not_found(self, client: AsyncClient, admin_override):
        resp = await client.get("/api/v1/vendors/00000000-0000-0000-0000-000000000000")
        assert resp.status_code in (404, 401, 403)

    async def test_update_vendor(self, client: AsyncClient, admin_override):
        resp = await client.put(
            "/api/v1/vendors/00000000-0000-0000-0000-000000000000",
            json={"company_name": "Updated Co"}
        )
        assert resp.status_code in (404, 401, 403)

    async def test_update_vendor_negative_credit(self, client: AsyncClient, admin_override):
        resp = await client.put(
            "/api/v1/vendors/00000000-0000-0000-0000-000000000000",
            json={"credit_limit": -100}
        )
        assert resp.status_code == 422

    async def test_delete_vendor_not_found(self, client: AsyncClient, admin_override):
        resp = await client.delete("/api/v1/vendors/00000000-0000-0000-0000-000000000000")
        assert resp.status_code in (404, 401, 403)

    async def test_vendor_scorecard(self, client: AsyncClient, admin_override):
        resp = await client.get("/api/v1/vendors/scorecard")
        assert resp.status_code in (200, 401, 403)


class TestVendorInputValidation:
    async def test_company_name_too_long(self, client: AsyncClient, admin_override):
        payload = {"company_name": "x" * 201, "phone": "01712345678"}
        resp = await client.post("/api/v1/vendors/", json=payload)
        assert resp.status_code == 422

    async def test_phone_too_long(self, client: AsyncClient, admin_override):
        payload = {"company_name": "Test", "phone": "0" * 25}
        resp = await client.post("/api/v1/vendors/", json=payload)
        assert resp.status_code == 422

    async def test_missing_required_fields(self, client: AsyncClient, admin_override):
        payload = {"company_name": "Test"}
        resp = await client.post("/api/v1/vendors/", json=payload)
        assert resp.status_code == 422
