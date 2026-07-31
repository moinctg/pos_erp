import logging
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_

from app.core.database import get_db
from app.core.security import hash_password
from app.core.deps import require_permission
from app.models.user import User, UserRole
from app.schemas.user import UserCreate, UserUpdate, UserResponse

logger = logging.getLogger("pos_erp.users")
router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/", response_model=dict)
async def list_users(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    search: str = Query(None),
    role: str = Query(None),
    exclude_role: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:*")),
):
    query = select(User)
    if search:
        query = query.where(
            or_(
                User.username.ilike(f"%{search}%"),
                User.full_name.ilike(f"%{search}%"),
                User.email.ilike(f"%{search}%"),
                User.phone.ilike(f"%{search}%"),
            )
        )
    if role:
        query = query.where(User.role == UserRole(role))
    if exclude_role:
        query = query.where(User.role != UserRole(exclude_role))

    total = await db.execute(select(func.count(User.id)).where(query.whereclause) if query.whereclause else select(func.count(User.id)))
    result = await db.execute(
        query.order_by(User.created_at.desc()).offset((page - 1) * size).limit(size)
    )
    users = result.scalars().all()
    return {"items": [UserResponse.model_validate(u) for u in users], "total": total.scalar() or 0, "page": page, "size": size}


@router.post("/", response_model=UserResponse, status_code=201)
async def create_user(
    data: UserCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:*")),
):
    existing = await db.execute(
        select(User).where((User.username == data.username) | (User.email == data.email))
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Username or email already exists")

    user = User(
        email=data.email,
        username=data.username,
        full_name=data.full_name,
        hashed_password=hash_password(data.password),
        phone=data.phone,
        role=UserRole(data.role) if data.role else UserRole.CASHIER,
    )
    db.add(user)
    await db.flush()
    await db.refresh(user)
    return user


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:*")),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: str,
    data: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:*")),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    update_data = data.model_dump(exclude_unset=True)
    if "password" in update_data:
        update_data["hashed_password"] = hash_password(update_data.pop("password"))
    if "role" in update_data:
        update_data["role"] = UserRole(update_data["role"])

    for key, val in update_data.items():
        setattr(user, key, val)

    await db.flush()
    await db.refresh(user)
    return user


@router.delete("/{user_id}")
async def delete_user(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:*")),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    user.is_active = False
    await db.flush()
    return {"message": "User deactivated"}


@router.get("/roles/list")
async def list_roles():
    return {"roles": [r.value for r in UserRole]}
