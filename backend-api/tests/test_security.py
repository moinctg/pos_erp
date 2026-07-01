"""Security tests: headers, rate limiting, auth endpoints."""
from httpx import AsyncClient, ASGITransport
from app.main import app


async def test_security_headers():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/health")
        assert response.headers.get("x-content-type-options") == "nosniff"
        assert response.headers.get("x-frame-options") == "DENY"
        assert response.headers.get("x-xss-protection") == "1; mode=block"
        assert "strict-transport-security" in response.headers


async def test_auth_endpoints_missing_token():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/members/")
        assert response.status_code in (401, 403)


async def test_invalid_credentials():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post("/api/v1/auth/login", json={"username": "nonexistent", "password": "wrong"})
        assert response.status_code == 401
        assert "Invalid" in response.json().get("detail", "")
