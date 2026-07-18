import io
import logging
import pyotp
import qrcode
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import hash_password, verify_password, create_access_token, create_refresh_token, decode_token
from app.core.deps import get_current_user
from app.core.audit import log_audit
from app.core.config import settings
from app.models.user import User, UserRole
from app.models.audit_log import AuditAction
from app.schemas.user import (
    LoginRequest, TokenResponse, UserCreate, UserResponse,
    MFALoginRequest, MFARequiredResponse, MFASetupResponse,
    MFAVerifyRequest, MFAStatusResponse,
)

logger = logging.getLogger("pos_erp.auth")
router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login")
async def login(request: LoginRequest, req: Request, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.username == request.username))
    user = result.scalar_one_or_none()

    if not user or not verify_password(request.password, user.hashed_password):
        await log_audit(db, AuditAction.LOGIN, "auth", username=request.username, request=req, details="Failed login")
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled")

    if user.is_mfa_enabled:
        return MFARequiredResponse()

    access_token = create_access_token({"sub": str(user.id), "role": user.role.value})
    refresh_token = create_refresh_token({"sub": str(user.id)})

    user.last_login = datetime.now(timezone.utc)
    await log_audit(db, AuditAction.LOGIN, "auth", resource_id=str(user.id), username=user.username, request=req, details="Successful login")

    return TokenResponse(access_token=access_token, refresh_token=refresh_token)


@router.post("/login/mfa")
async def login_mfa(request: MFALoginRequest, req: Request, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.username == request.username))
    user = result.scalar_one_or_none()

    if not user or not verify_password(request.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled")

    if not user.is_mfa_enabled or not user.mfa_secret:
        raise HTTPException(status_code=400, detail="MFA not enabled for this user")

    totp = pyotp.TOTP(user.mfa_secret)
    if not totp.verify(request.totp_code):
        await log_audit(db, AuditAction.LOGIN, "auth", resource_id=str(user.id), username=user.username, request=req, details="Failed MFA verification")
        raise HTTPException(status_code=401, detail="Invalid TOTP code")

    access_token = create_access_token({"sub": str(user.id), "role": user.role.value})
    refresh_token = create_refresh_token({"sub": str(user.id)})

    user.last_login = datetime.now(timezone.utc)
    await log_audit(db, AuditAction.LOGIN, "auth", resource_id=str(user.id), username=user.username, request=req, details="Successful MFA login")

    return TokenResponse(access_token=access_token, refresh_token=refresh_token)


@router.post("/register", response_model=UserResponse, status_code=201)
async def register(user_data: UserCreate, req: Request, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(User).where(
        (User.username == user_data.username) | (User.email == user_data.email)
    ))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Username or email already exists")

    user = User(
        email=user_data.email,
        username=user_data.username,
        full_name=user_data.full_name,
        hashed_password=hash_password(user_data.password),
        phone=user_data.phone,
        role=UserRole(user_data.role),
    )
    db.add(user)
    await db.flush()
    await db.refresh(user)

    await log_audit(db, AuditAction.CREATE, "user", resource_id=str(user.id), username=user.username, request=req)

    return user


@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(body: dict, db: AsyncSession = Depends(get_db)):
    token = body.get("refresh_token")
    if not token:
        raise HTTPException(status_code=400, detail="refresh_token is required")
    
    payload = decode_token(token)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="Invalid user")

    access_token = create_access_token({"sub": str(user.id), "role": user.role.value})
    new_refresh = create_refresh_token({"sub": str(user.id)})

    return TokenResponse(access_token=access_token, refresh_token=new_refresh)


@router.post("/mfa/setup", response_model=MFASetupResponse)
async def setup_mfa(
    password: str,
    req: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.is_mfa_enabled:
        raise HTTPException(status_code=400, detail="MFA already enabled. Disable it first to regenerate.")

    if not verify_password(password, current_user.hashed_password):
        raise HTTPException(status_code=401, detail="Password confirmation failed")

    secret = pyotp.random_base64()
    totp = pyotp.TOTP(secret)
    provisioning_uri = totp.provisioning_uri(
        name=current_user.email,
        issuer_name=settings.MFA_ISSUER_NAME,
    )

    current_user.mfa_secret = secret
    current_user.is_mfa_enabled = False
    await db.flush()

    await log_audit(db, AuditAction.UPDATE, "mfa_setup", resource_id=str(current_user.id), username=current_user.username, request=req)

    return MFASetupResponse(
        secret=secret,
        qr_code_url=provisioning_uri,
        manual_entry_key=secret,
    )


@router.post("/mfa/enable", response_model=MFAStatusResponse)
async def enable_mfa(
    body: MFAVerifyRequest,
    req: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not current_user.mfa_secret:
        raise HTTPException(status_code=400, detail="Set up MFA first")

    totp = pyotp.TOTP(current_user.mfa_secret)
    if not totp.verify(body.totp_code):
        raise HTTPException(status_code=400, detail="Invalid TOTP code")

    current_user.is_mfa_enabled = True
    await db.flush()

    await log_audit(db, AuditAction.UPDATE, "mfa_enable", resource_id=str(current_user.id), username=current_user.username, request=req)

    return MFAStatusResponse(is_mfa_enabled=True)


@router.post("/mfa/disable", response_model=MFAStatusResponse)
async def disable_mfa(
    body: MFAVerifyRequest,
    req: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not current_user.is_mfa_enabled:
        raise HTTPException(status_code=400, detail="MFA is not enabled")

    totp = pyotp.TOTP(current_user.mfa_secret)
    if not totp.verify(body.totp_code):
        raise HTTPException(status_code=400, detail="Invalid TOTP code")

    current_user.is_mfa_enabled = False
    current_user.mfa_secret = None
    await db.flush()

    await log_audit(db, AuditAction.UPDATE, "mfa_disable", resource_id=str(current_user.id), username=current_user.username, request=req)

    return MFAStatusResponse(is_mfa_enabled=False)


@router.get("/mfa/status", response_model=MFAStatusResponse)
async def mfa_status(
    current_user: User = Depends(get_current_user),
):
    return MFAStatusResponse(is_mfa_enabled=current_user.is_mfa_enabled)


@router.get("/mfa/qrcode")
async def mfa_qrcode(
    current_user: User = Depends(get_current_user),
):
    if not current_user.mfa_secret:
        raise HTTPException(status_code=400, detail="Set up MFA first")

    totp = pyotp.TOTP(current_user.mfa_secret)
    provisioning_uri = totp.provisioning_uri(
        name=current_user.email,
        issuer_name=settings.MFA_ISSUER_NAME,
    )

    img = qrcode.make(provisioning_uri)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    return Response(content=buf.getvalue(), media_type="image/png")
