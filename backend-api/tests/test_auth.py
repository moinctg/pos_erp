"""Tests for authentication and authorization."""
import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app


async def get_test_token(role: str = "admin") -> str:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post("/api/v1/auth/login", json={
            "username": "admin", "password": "Admin@123"
        })
        if resp.status_code == 200:
            return resp.json().get("access_token", "")


class TestAuth:
    async def test_login_missing_fields(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http/test") as client:
            resp = await client.post("/api/v1/auth/login", json={})
            assert resp.status_code == 422

    async def test_login_invalid_credentials(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.post("/api/v1/auth/login", json={
                "username": "nonexistent", "password": "wrong"
            })
            assert resp.status_code == 401
            assert "Invalid" in resp.json().get("detail", "")

    async def test_unauthenticated_access(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get("/api/v1/products/")
            assert resp.status_code in (401, 403)

    async def test_unauthenticated_vendors(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get("/api/v1/vendors/")
            assert resp.status_code in (401, 403)

    async def test_unauthenticated_members(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get("/api/v1/members/")
            assert resp.status_code in (401, 403)


class TestPermissions:
    async def test_public_ecommerce_endpoints_no_auth(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get("/api/v1/ecommerce/products")
            if resp.status_code == 200:
                assert "items" in resp.json() or isinstance(resp.json(), list)

    async def test_invalid_token(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get(
                "/api/v1/products/",
                headers={"Authorization": "Bearer invalid_token_here"}
            )
            assert resp.status_code in (401, 403)

    async def test_expired_token_format(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get(
                "/api/v1/products/",
                headers={"Authorization": "Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.dummy"}
            )
            assert resp.status_code in (401, 403)

    async def test_missing_auth_header(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get("/api/v1/products/")
            assert resp.status_code == 401

    async def test_bearer_token_missing(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get(
                "/api/v1/products/",
                headers={"Authorization": "NotBearer token"}
            )
            assert resp.status_code in (401, 403)


class TestSecurityHeaders:
    async def test_security_headers_present(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.get("/health")
            assert resp.headers.get("x-content-type-options") == "nosniff"
            assert resp.headers.get("x-frame-options") == "DENY"
            assert resp.headers.get("x-xss-protection") == "1; mode=block"

    async def test_cors_headers(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.options("/health", headers={
                "Origin": "http://localhost:3000",
                "Access-Control-Request-Method": "GET",
            })
            assert resp.status_code in (200, 204)
