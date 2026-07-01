import logging
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.core.database import get_db
from app.core.config import settings
from app.core.security import create_access_token
from app.core.deps import get_current_user
from app.core.audit import log_audit
from app.models.user import User
from app.models.oauth import OAuthConnection, OAuthProvider
from app.models.audit_log import AuditAction

logger = logging.getLogger("pos_erp.sso")
router = APIRouter(prefix="/auth/sso", tags=["SSO / OAuth2"])


class SSOLoginRequest(BaseModel):
    provider: str
    code: str
    redirect_uri: str


class SSOLinkRequest(BaseModel):
    provider: str
    code: str
    redirect_uri: str


@router.post("/login")
async def sso_login(
    body: SSOLoginRequest,
    req: Request,
    db: AsyncSession = Depends(get_db),
):
    provider = OAuthProvider(body.provider)
    user_info = await _exchange_code(provider, body.code, body.redirect_uri)
    if not user_info:
        raise HTTPException(status_code=401, detail="Failed to authenticate with provider")

    result = await db.execute(
        select(OAuthConnection).where(
            OAuthConnection.provider == provider,
            OAuthConnection.provider_user_id == user_info["sub"],
        )
    )
    conn = result.scalar_one_or_none()

    if conn:
        conn.access_token = user_info.get("access_token")
        await db.flush()
        user = await db.execute(select(User).where(User.id == conn.user_id))
        user = user.scalar_one_or_none()
    else:
        existing = await db.execute(
            select(User).where(User.email == user_info.get("email"))
        )
        user = existing.scalar_one_or_none()
        if not user:
            user = User(
                email=user_info.get("email", f"sso_{user_info['sub']}@sso.local"),
                username=f"sso_{provider.value}_{user_info['sub'][:8]}",
                full_name=user_info.get("name", "SSO User"),
                hashed_password="",
                is_active=True,
            )
            db.add(user)
            await db.flush()

        conn = OAuthConnection(
            user_id=user.id,
            provider=provider,
            provider_user_id=user_info["sub"],
            access_token=user_info.get("access_token"),
            refresh_token=user_info.get("refresh_token"),
        )
        db.add(conn)
        await db.flush()

    access_token = create_access_token({"sub": str(user.id), "role": user.role.value})
    await log_audit(db, AuditAction.LOGIN, "sso", resource_id=str(user.id), username=user.username, request=req)
    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/providers")
async def list_providers():
    return {
        "providers": [
            {
                "name": p.value,
                "authorize_url": _get_authorize_url(p),
                "enabled": True,
            }
            for p in OAuthProvider
        ]
    }


@router.post("/link")
async def link_sso(
    body: SSOLinkRequest,
    req: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    provider = OAuthProvider(body.provider)
    user_info = await _exchange_code(provider, body.code, body.redirect_uri)
    if not user_info:
        raise HTTPException(status_code=401, detail="Failed to authenticate with provider")

    existing = await db.execute(
        select(OAuthConnection).where(
            OAuthConnection.provider == provider,
            OAuthConnection.provider_user_id == user_info["sub"],
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="This SSO account is already linked to a user")

    conn = OAuthConnection(
        user_id=current_user.id,
        provider=provider,
        provider_user_id=user_info["sub"],
        access_token=user_info.get("access_token"),
        refresh_token=user_info.get("refresh_token"),
    )
    db.add(conn)
    await db.flush()
    await log_audit(db, AuditAction.UPDATE, "sso_link", resource_id=str(current_user.id), username=current_user.username, request=req)
    return {"message": f"{provider.value} account linked successfully"}


@router.delete("/link/{provider}")
async def unlink_sso(
    provider: str,
    req: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    prov = OAuthProvider(provider)
    result = await db.execute(
        select(OAuthConnection).where(
            OAuthConnection.user_id == current_user.id,
            OAuthConnection.provider == prov,
        )
    )
    conn = result.scalar_one_or_none()
    if not conn:
        raise HTTPException(status_code=404, detail="SSO connection not found")
    await db.delete(conn)
    await db.flush()
    await log_audit(db, AuditAction.UPDATE, "sso_unlink", resource_id=str(current_user.id), username=current_user.username, request=req)
    return {"message": f"{provider} account unlinked"}


@router.get("/connections")
async def list_connections(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(OAuthConnection).where(
            OAuthConnection.user_id == current_user.id,
            OAuthConnection.is_active == True,
        )
    )
    connections = result.scalars().all()
    return [
        {"provider": c.provider.value, "created_at": str(c.created_at)}
        for c in connections
    ]


async def _exchange_code(provider: OAuthProvider, code: str, redirect_uri: str) -> dict | None:
    import httpx
    provider_configs = {
        OAuthProvider.GOOGLE: {
            "token_url": "https://oauth2.googleapis.com/token",
            "userinfo_url": "https://www.googleapis.com/oauth2/v1/userinfo",
            "client_id": settings.OAUTH_GOOGLE_CLIENT_ID,
            "client_secret": settings.OAUTH_GOOGLE_CLIENT_SECRET,
        },
        OAuthProvider.MICROSOFT: {
            "token_url": "https://login.microsoftonline.com/common/oauth2/v2.0/token",
            "userinfo_url": "https://graph.microsoft.com/v1.0/me",
            "client_id": settings.OAUTH_MICROSOFT_CLIENT_ID,
            "client_secret": settings.OAUTH_MICROSOFT_CLIENT_SECRET,
        },
        OAuthProvider.GITHUB: {
            "token_url": "https://github.com/login/oauth/access_token",
            "userinfo_url": "https://api.github.com/user",
            "client_id": settings.OAUTH_GITHUB_CLIENT_ID,
            "client_secret": settings.OAUTH_GITHUB_CLIENT_SECRET,
        },
    }
    cfg = provider_configs.get(provider)
    if not cfg or not cfg["client_id"]:
        logger.warning(f"SSO provider {provider.value} not configured")
        return None

    try:
        async with httpx.AsyncClient() as client:
            token_resp = await client.post(
                cfg["token_url"],
                data={
                    "code": code,
                    "client_id": cfg["client_id"],
                    "client_secret": cfg["client_secret"],
                    "redirect_uri": redirect_uri,
                    "grant_type": "authorization_code",
                },
                headers={"Accept": "application/json"},
            )
            token_data = token_resp.json()
            access_token = token_data.get("access_token")

            user_resp = await client.get(
                cfg["userinfo_url"],
                headers={"Authorization": f"Bearer {access_token}"},
            )
            user_data = user_resp.json()
            return {
                "sub": user_data.get("id") or user_data.get("sub") or str(user_data),
                "email": user_data.get("email"),
                "name": user_data.get("name"),
                "access_token": access_token,
                "refresh_token": token_data.get("refresh_token"),
            }
    except Exception as e:
        logger.error(f"SSO exchange failed for {provider.value}: {e}")
        return None


def _get_authorize_url(provider: OAuthProvider) -> str:
    urls = {
        OAuthProvider.GOOGLE: "https://accounts.google.com/o/oauth2/v2/auth",
        OAuthProvider.MICROSOFT: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
        OAuthProvider.GITHUB: "https://github.com/login/oauth/authorize",
        OAuthProvider.FACEBOOK: "https://www.facebook.com/v18.0/dialog/oauth",
    }
    client_ids = {
        OAuthProvider.GOOGLE: settings.OAUTH_GOOGLE_CLIENT_ID,
        OAuthProvider.MICROSOFT: settings.OAUTH_MICROSOFT_CLIENT_ID,
        OAuthProvider.GITHUB: settings.OAUTH_GITHUB_CLIENT_ID,
    }
    base = urls.get(provider, "")
    cid = client_ids.get(provider, "")
    if not cid:
        return ""
    scopes = {
        OAuthProvider.GOOGLE: "openid email profile",
        OAuthProvider.MICROSOFT: "User.Read email openid",
        OAuthProvider.GITHUB: "read:user user:email",
    }
    scope = scopes.get(provider, "openid email")
    return f"{base}?client_id={cid}&redirect_uri={{redirect_uri}}&response_type=code&scope={scope}"
