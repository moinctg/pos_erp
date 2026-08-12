import asyncio
import mimetypes
from urllib.parse import urlsplit
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text, or_
from sqlalchemy.orm import selectinload
from datetime import datetime, timezone
from pydantic import BaseModel
import logging

from app.core.config import settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.security import decode_token
from app.api.endpoints.orders import get_current_member
from app.models.ecommerce import Wishlist, ProductReview
from app.models.inventory import Inventory
from app.models.product import Product, Category
from app.models.member import Member, MembershipStatus
from app.models.order import Order, OrderItem, OrderType, PaymentMethod
from app.models.user import User
from app.models.storefront import StoreBanner, FlashSaleConfig, FlashSaleItem
from app.schemas.member import MemberPublicProfile, CardOrderSummary, PurchasePeriodStats
from app.services.stock_service import deduct_order_stock

logger = logging.getLogger("pos_erp.ecommerce")

router = APIRouter(prefix="/ecommerce", tags=["eCommerce"])


async def _product_stock(db: AsyncSession, product_id) -> float:
    try:
        result = await db.execute(
            select(func.coalesce(func.sum(Inventory.quantity), 0)).where(Inventory.product_id == product_id)
        )
        return float(result.scalar() or 0)
    except Exception:
        return 0.0


def _public_image_url(request: Request, stored_url: str | None) -> str | None:
    """Rewrite MinIO URLs (e.g. http://minio:9000/bucket/...) to the API media proxy
    so browsers can actually load product images. Local-disk media URLs (already
    pointing at /ecommerce/media/...) are passed through unchanged."""
    if not stored_url:
        return None
    if "/ecommerce/media/" in stored_url:
        return stored_url
    try:
        parts = urlsplit(stored_url)
        if not parts.scheme or not parts.netloc:
            return stored_url
        path = parts.path.lstrip("/")
        if not path:
            return stored_url
        return f"{request.base_url}{settings.API_V1_STR}/ecommerce/media/{path}"
    except Exception:
        return stored_url


@router.get("/media/{object_path:path}")
async def get_media(object_path: str):
    """Proxy a stored object (bucket/object) out of MinIO, or serve it from the
    local filesystem when MinIO is not available, so the storefront can render images."""
    bucket, _, obj = object_path.partition("/")
    if not bucket or not obj:
        raise HTTPException(status_code=404, detail="Not found")

    # 1) Local-disk fallback storage
    from app.services.storage import _local_path
    local_file = _local_path(bucket, obj)
    if local_file.exists():
        media_type = mimetypes.guess_type(obj)[0] or "application/octet-stream"
        return Response(
            content=local_file.read_bytes(),
            media_type=media_type,
            headers={"Cache-Control": "public, max-age=86400"},
        )

    # 2) MinIO
    try:
        from app.services.storage import _get_client
        client = _get_client()
        resp = client.get_object(bucket, obj)
        data = resp.read()
        resp.close()
        resp.release_conn()
        media_type = mimetypes.guess_type(obj)[0] or "application/octet-stream"
        return Response(
            content=data,
            media_type=media_type,
            headers={"Cache-Control": "public, max-age=86400"},
        )
    except Exception:
        raise HTTPException(status_code=404, detail="Not found")


@router.get("/products", response_model_exclude_unset=True)
async def list_products(
    page: int = Query(1, ge=1),
    size: int = Query(50, ge=1, le=100),
    search: str = Query(None),
    category_id: str = Query(None),
    min_price: float = Query(None),
    max_price: float = Query(None),
    sort: str = Query("newest"),
    request: Request = None,
    db: AsyncSession = Depends(get_db),
):
    try:
        query = select(Product)

        if search:
            query = query.where(
                or_(
                    Product.name.ilike(f"%{search}%"),
                    Product.sku.ilike(f"%{search}%"),
                )
            )
        if category_id:
            query = query.where(Product.category_id == category_id)
        if min_price is not None:
            query = query.where(Product.selling_price >= min_price)
        if max_price is not None:
            query = query.where(Product.selling_price <= max_price)
        query = query.where(Product.is_active == True)

        # Count query
        total = 0
        try:
            count_stmt = select(func.count(Product.id))
            if query.whereclause is not None:
                count_stmt = count_stmt.where(query.whereclause)
            total_result = await db.execute(count_stmt)
            total = total_result.scalar() or 0
        except Exception:
            total = 0

        # Sorting
        if sort == "price_asc":
            query = query.order_by(Product.selling_price.asc())
        elif sort == "price_desc":
            query = query.order_by(Product.selling_price.desc())
        elif sort == "name":
            query = query.order_by(Product.name.asc())
        else:
            query = query.order_by(Product.created_at.desc())

        # Get products with avg rating
        query = query.offset((page - 1) * size).limit(size)
        result = await db.execute(query)
        products = result.scalars().all()

        # Aggregate available stock for the returned page
        stock_map = {}
        product_ids = [p.id for p in products]
        if product_ids:
            stock_rows = await db.execute(
                select(Product.id, func.coalesce(func.sum(Inventory.quantity), 0))
                .outerjoin(Inventory, Inventory.product_id == Product.id)
                .where(Product.id.in_(product_ids))
                .group_by(Product.id)
            )
            stock_map = {row[0]: float(row[1]) for row in stock_rows.all()}

        product_list = []
        for p in products:
            avg_rating = 0
            review_count = 0
            try:
                stats = await db.execute(
                    text("""
                        SELECT COUNT(*), COALESCE(AVG(rating), 0)
                        FROM product_reviews
                        WHERE product_id = :pid AND is_approved = TRUE
                    """),
                    {"pid": str(p.id)},
                )
                s = stats.fetchone()
                review_count = s[0]
                avg_rating = round(float(s[1]), 1) if s[1] else 0
            except Exception:
                pass

            product_list.append({
                "id": str(p.id),
                "sku": p.sku,
                "barcode": p.barcode,
                "name": p.name,
                "description": p.description,
                "selling_price": p.selling_price,
                "member_price": p.member_price,
                "wholesale_price": p.wholesale_price,
                "purchase_price": p.purchase_price,
                "is_active": p.is_active,
                "image_url": _public_image_url(request, p.image),
                "category_id": str(p.category_id) if p.category_id else None,
                "average_rating": avg_rating,
                "review_count": review_count,
                "current_stock": stock_map.get(p.id, 0.0),
            })

        return {
            "items": product_list,
            "total": total,
            "page": page,
            "size": size,
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to load products: {str(e)}")


@router.get("/products/suggest")
async def suggest_products(
    q: str = Query(..., min_length=1, max_length=100),
    limit: int = Query(8, ge=1, le=20),
    request: Request = None,
    db: AsyncSession = Depends(get_db),
):
    try:
        result = await db.execute(
            text("""
                SELECT id, name, selling_price, member_price, image,
                       (SELECT COALESCE(AVG(rating), 0) FROM product_reviews WHERE product_id = p.id AND is_approved = TRUE) as avg_rating,
                       (SELECT COALESCE(SUM(i.quantity), 0) FROM inventory i WHERE i.product_id = p.id) as current_stock
                FROM products p
                WHERE p.is_active = TRUE AND (p.name ILIKE :q OR p.sku ILIKE :q OR p.barcode ILIKE :q)
                ORDER BY p.created_at DESC
                LIMIT :lim
            """),
            {"q": f"%{q}%", "lim": limit},
        )
        rows = result.fetchall()
        return [
            {
                "id": str(r[0]),
                "name": r[1],
                "selling_price": float(r[2]),
                "member_price": float(r[3]) if r[3] else None,
                "image_url": _public_image_url(request, r[4]),
                "average_rating": round(float(r[5]), 1) if r[5] else 0,
                "current_stock": float(r[6] or 0),
            }
            for r in rows
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Suggest failed: {str(e)}")


@router.get("/categories", response_model=list[dict])
async def list_categories(request: Request = None, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Category).order_by(Category.sort_order))
    categories = result.scalars().all()
    return [{"id": str(c.id), "name": c.name, "slug": c.slug, "image_url": _public_image_url(request, c.image)} for c in categories]


@router.get("/products/{product_id}")
async def get_product(product_id: str, request: Request = None, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Product).where(Product.id == product_id).options(selectinload(Product.category)))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    stock_result = await db.execute(
        select(func.coalesce(func.sum(Inventory.quantity), 0)).where(Inventory.product_id == product.id)
    )
    current_stock = float(stock_result.scalar() or 0)
    return {
        "id": str(product.id),
        "sku": product.sku,
        "barcode": product.barcode,
        "name": product.name,
        "description": product.description,
        "selling_price": product.selling_price,
        "member_price": product.member_price,
        "wholesale_price": product.wholesale_price,
        "purchase_price": product.purchase_price,
        "is_active": product.is_active,
        "image_url": _public_image_url(request, product.image),
        "category_id": str(product.category_id) if product.category_id else None,
        "category_name": product.category.name if product.category else None,
        "current_stock": current_stock,
    }


@router.get("/wishlist")
async def get_wishlist(
    member_id: str = Query(...),
    request: Request = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        text("""
            SELECT w.id, w.product_id, p.name, p.selling_price, p.member_price,
                   p.image, w.created_at
            FROM wishlists w
            JOIN products p ON w.product_id = p.id
            WHERE w.member_id = :mid
            ORDER BY w.created_at DESC
        """),
        {"mid": member_id},
    )
    rows = result.fetchall()
    return [
        {
            "id": str(r[0]),
            "product_id": str(r[1]),
            "product_name": r[2],
            "price": float(r[3]),
            "member_price": float(r[4]) if r[4] else None,
            "image_url": _public_image_url(request, r[5]),
            "added_at": str(r[6]),
        }
        for r in rows
    ]


@router.post("/wishlist/{product_id}", status_code=201)
async def add_to_wishlist(
    product_id: str,
    member_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    product = await db.execute(select(Product).where(Product.id == product_id))
    if not product.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Product not found")

    member = await db.execute(select(Member).where(Member.id == member_id))
    if not member.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Member not found")

    existing = await db.execute(
        select(Wishlist).where(
            Wishlist.member_id == member_id,
            Wishlist.product_id == product_id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Product already in wishlist")

    wish = Wishlist(member_id=member_id, product_id=product_id)
    db.add(wish)
    await db.flush()
    return {"message": "Added to wishlist"}


@router.delete("/wishlist/{product_id}")
async def remove_from_wishlist(
    product_id: str,
    member_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Wishlist).where(
            Wishlist.member_id == member_id,
            Wishlist.product_id == product_id,
        )
    )
    wish = result.scalar_one_or_none()
    if not wish:
        raise HTTPException(status_code=404, detail="Wishlist item not found")
    await db.delete(wish)
    await db.flush()
    return {"message": "Removed from wishlist"}


@router.get("/products/{product_id}/related")
async def related_products(
    product_id: str,
    limit: int = Query(6, ge=1, le=20),
    request: Request = None,
    db: AsyncSession = Depends(get_db),
):
    product = await db.execute(select(Product).where(Product.id == product_id))
    product = product.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    result = await db.execute(
        text("""
            SELECT p2.id, p2.name, p2.selling_price, p2.member_price, p2.image,
                   COUNT(oi2.id) as also_bought
            FROM order_items oi1
            JOIN orders o1 ON oi1.order_id = o1.id
            JOIN order_items oi2 ON o1.id = oi2.order_id AND oi2.product_id != :pid
            JOIN products p2 ON oi2.product_id = p2.id
            WHERE oi1.product_id = :pid
              AND p2.is_active = TRUE
            GROUP BY p2.id, p2.name, p2.selling_price, p2.member_price, p2.image
            ORDER BY also_bought DESC
            LIMIT :lim
        """),
        {"pid": product_id, "lim": limit},
    )
    rows = result.fetchall()
    if rows:
        related = [
            {
                "id": str(r[0]),
                "name": r[1],
                "price": float(r[2]),
                "member_price": float(r[3]) if r[3] else None,
                "image_url": _public_image_url(request, r[4]),
                "also_bought": r[5],
            }
            for r in rows
        ]
    else:
        popular = await db.execute(
            select(Product)
            .where(Product.is_active == True, Product.id != product_id)
            .order_by(func.random())
            .limit(limit)
        )
        related = [
            {
                "id": str(p.id),
                "name": p.name,
                "price": p.selling_price,
                "member_price": p.member_price,
                "image_url": _public_image_url(request, p.image),
                "also_bought": 0,
            }
            for p in popular.scalars().all()
        ]

    return {
        "product_id": product_id,
        "product_name": product.name,
        "related_products": related,
    }


@router.post("/reviews/{product_id}", status_code=201)
async def create_review(
    product_id: str,
    member_id: str = Query(...),
    rating: int = Query(..., ge=1, le=5),
    title: str = Query(None),
    comment: str = Query(None),
    order_id: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    product = await db.execute(select(Product).where(Product.id == product_id))
    if not product.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Product not found")

    member = await db.execute(select(Member).where(Member.id == member_id))
    if not member.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Member not found")

    existing = await db.execute(
        select(ProductReview).where(
            ProductReview.member_id == member_id,
            ProductReview.product_id == product_id,
            ProductReview.order_id == order_id if order_id else True,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You have already reviewed this product")

    review = ProductReview(
        product_id=product_id,
        member_id=member_id,
        order_id=order_id,
        rating=rating,
        title=title,
        comment=comment,
        is_approved=False,
    )
    db.add(review)
    await db.flush()
    await db.refresh(review)
    return {
        "id": str(review.id),
        "rating": review.rating,
        "title": review.title,
        "comment": review.comment,
        "is_approved": review.is_approved,
    }


@router.get("/reviews/{product_id}")
async def get_product_reviews(
    product_id: str,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        text("""
            SELECT pr.id, pr.rating, pr.title, pr.comment, pr.created_at,
                   m.full_name, m.profile_image
            FROM product_reviews pr
            JOIN members m ON pr.member_id = m.id
            WHERE pr.product_id = :pid AND pr.is_approved = TRUE
            ORDER BY pr.created_at DESC
        """),
        {"pid": product_id},
    )
    rows = result.fetchall()

    rating_stats = await db.execute(
        text("""
            SELECT COUNT(*), COALESCE(AVG(rating), 0)
            FROM product_reviews
            WHERE product_id = :pid AND is_approved = TRUE
        """),
        {"pid": product_id},
    )
    stats = rating_stats.fetchone()

    return {
        "product_id": product_id,
        "total_reviews": stats[0],
        "average_rating": round(float(stats[1]), 1),
        "reviews": [
            {
                "id": str(r[0]),
                "rating": r[1],
                "title": r[2],
                "comment": r[3],
                "created_at": str(r[4]),
                "reviewer_name": r[5],
                "reviewer_image": r[6],
            }
            for r in rows
        ],
    }


@router.get("/my/wishlist")
async def my_wishlist(
    request: Request = None,
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    result = await db.execute(
        text("""
            SELECT w.id, w.product_id, p.name, p.selling_price, p.member_price,
                   p.image, w.created_at
            FROM wishlists w
            JOIN products p ON w.product_id = p.id
            WHERE w.member_id = :mid
            ORDER BY w.created_at DESC
        """),
        {"mid": current_member.id},
    )
    rows = result.fetchall()
    return [
        {
            "id": str(r[0]),
            "product_id": str(r[1]),
            "product_name": r[2],
            "price": float(r[3]),
            "member_price": float(r[4]) if r[4] else None,
            "image_url": _public_image_url(request, r[5]),
            "added_at": str(r[6]),
        }
        for r in rows
    ]


@router.post("/my/wishlist/{product_id}", status_code=201)
async def my_add_to_wishlist(
    product_id: str,
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    product = await db.execute(select(Product).where(Product.id == product_id))
    if not product.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Product not found")

    existing = await db.execute(
        select(Wishlist).where(
            Wishlist.member_id == current_member.id,
            Wishlist.product_id == product_id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Already in wishlist")

    wish = Wishlist(member_id=current_member.id, product_id=product_id)
    db.add(wish)
    await db.flush()
    return {"message": "Added to wishlist"}


@router.delete("/my/wishlist/{product_id}")
async def my_remove_from_wishlist(
    product_id: str,
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    result = await db.execute(
        select(Wishlist).where(
            Wishlist.member_id == current_member.id,
            Wishlist.product_id == product_id,
        )
    )
    wish = result.scalar_one_or_none()
    if not wish:
        raise HTTPException(status_code=404, detail="Wishlist item not found")
    await db.delete(wish)
    await db.flush()
    return {"message": "Removed from wishlist"}


@router.get("/my/reviews")
async def my_reviews(
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    result = await db.execute(
        text("""
            SELECT pr.id, pr.rating, pr.title, pr.comment, pr.created_at,
                   p.name, p.image, pr.product_id, pr.is_approved
            FROM product_reviews pr
            JOIN products p ON pr.product_id = p.id
            WHERE pr.member_id = :mid
            ORDER BY pr.created_at DESC
        """),
        {"mid": current_member.id},
    )
    rows = result.fetchall()
    return [
        {
            "id": str(r[0]),
            "rating": r[1],
            "title": r[2],
            "comment": r[3],
            "created_at": str(r[4]),
            "product_name": r[5],
            "product_image": r[6],
            "product_id": str(r[7]),
            "is_approved": r[8],
        }
        for r in rows
    ]


@router.post("/my/reviews/{product_id}", status_code=201)
async def my_create_review(
    product_id: str,
    rating: int = Query(..., ge=1, le=5),
    title: str = Query(None),
    comment: str = Query(None),
    order_id: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    product = await db.execute(select(Product).where(Product.id == product_id))
    if not product.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Product not found")

    existing = await db.execute(
        select(ProductReview).where(
            ProductReview.member_id == current_member.id,
            ProductReview.product_id == product_id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Already reviewed")

    review = ProductReview(
        product_id=product_id,
        member_id=current_member.id,
        order_id=order_id,
        rating=rating,
        title=title,
        comment=comment,
        is_approved=False,
    )
    db.add(review)
    await db.flush()
    await db.refresh(review)
    return {
        "id": str(review.id),
        "rating": review.rating,
        "title": review.title,
        "comment": review.comment,
        "is_approved": review.is_approved,
        "product_id": str(review.product_id),
        "created_at": str(review.created_at),
    }


@router.post("/back-in-stock/{product_id}", status_code=201)
async def back_in_stock_notify(
    product_id: str,
    email: str = Query(None),
    db: AsyncSession = Depends(get_db),
):
    product = await db.execute(select(Product).where(Product.id == product_id))
    if not product.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Product not found")

    from app.models.notification import Notification, NotificationType
    notif = Notification(
        recipient=email or "anonymous",
        type=NotificationType.EMAIL,
        subject="Back in Stock Notification",
        message=f"Product {product_id} back-in-stock request registered.",
    )
    db.add(notif)
    await db.flush()
    return {"message": "Notification request registered"}


@router.get("/member/{member_id}/recommendations")
async def member_recommendations(
    member_id: str,
    request: Request = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    recent_category = await db.execute(
        text("""
            SELECT p.category_id, COUNT(*) as cnt
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.id
            JOIN products p ON oi.product_id = p.id
            WHERE o.member_id = :mid AND o.status != 'cancelled'
            GROUP BY p.category_id
            ORDER BY cnt DESC
            LIMIT 1
        """),
        {"mid": member_id},
    )
    cat_row = recent_category.fetchone()

    wishlist_ids = await db.execute(
        select(Wishlist.product_id).where(Wishlist.member_id == member_id)
    )
    exclude = [r[0] for r in wishlist_ids.fetchall()]

    from sqlalchemy import and_
    base_query = select(Product).where(Product.is_active == True)

    if cat_row and cat_row[0]:
        base_query = base_query.where(Product.category_id == cat_row[0])

    if exclude:
        base_query = base_query.where(Product.id.notin_(exclude))

    base_query = base_query.order_by(func.random()).limit(12)
    result = await db.execute(base_query)
    products = result.scalars().all()

    return [
        {
            "id": str(p.id),
            "name": p.name,
            "selling_price": p.selling_price,
            "member_price": p.member_price,
            "image_url": _public_image_url(request, p.image),
            "category": str(p.category_id) if p.category_id else None,
            "current_stock": await _product_stock(db, p.id),
        }
        for p in products
    ]


class EcommerceOrderCreate(BaseModel):
    items: list[dict]
    customer_name: str | None = None
    customer_phone: str | None = None
    payment_method: str = "cash"
    delivery_method: str = "pickup"
    delivery_address: str | None = None
    coupon_code: str | None = None
    notes: str | None = None


PAYMENT_METHOD_MAP = {
    "credit": PaymentMethod.MEMBER_CREDIT,
    "bkash": PaymentMethod.MOBILE_BANKING,
    "nagad": PaymentMethod.MOBILE_BANKING,
    "rocket": PaymentMethod.MOBILE_BANKING,
    "ssl": PaymentMethod.MOBILE_BANKING,
    "bangla_qr": PaymentMethod.MOBILE_BANKING,
    "cash": PaymentMethod.CASH,
    "cod": PaymentMethod.CASH,
    "cash_on_delivery": PaymentMethod.CASH,
    "card": PaymentMethod.CARD,
    "member_credit": PaymentMethod.MEMBER_CREDIT,
    "mobile_banking": PaymentMethod.MOBILE_BANKING,
}


async def get_optional_member(
    credentials: HTTPAuthorizationCredentials | None = Depends(HTTPBearer(auto_error=False)),
    db: AsyncSession = Depends(get_db),
):
    if not credentials:
        return None
    try:
        payload = decode_token(credentials.credentials)
        member_id = payload.get("sub")
        token_type = payload.get("type")
        if not member_id or token_type != "member":
            return None
        result = await db.execute(select(Member).where(Member.id == member_id))
        member = result.scalar_one_or_none()
        if member and member.status == MembershipStatus.ACTIVE:
            return member
    except Exception:
        return None
    return None


@router.post("/checkout", status_code=201)
async def ecommerce_checkout(
    data: EcommerceOrderCreate,
    db: AsyncSession = Depends(get_db),
    current_member: Member | None = Depends(get_optional_member),
):
    from app.models.order import Order, OrderItem, OrderStatus, PaymentMethod, PaymentStatus
    import random, string

    async def gen_order_num():
        return "EC" + "".join(random.choices(string.digits, k=8))

    pm = PAYMENT_METHOD_MAP.get(data.payment_method, PaymentMethod.CASH)

    member_id = str(current_member.id) if current_member else None

    order = Order(
        order_number=await gen_order_num(),
        order_type=OrderType.ONLINE,
        customer_name=data.customer_name or (current_member.full_name if current_member else None),
        customer_phone=data.customer_phone or (current_member.phone if current_member else None),
        member_id=member_id,
        customer_address=data.delivery_address if data.delivery_method == "delivery" else None,
        delivery_charge=0.0,
        payment_method=pm,
        payment_status=PaymentStatus.PENDING if pm != PaymentMethod.CASH else PaymentStatus.PAID,
        status=OrderStatus.PENDING,
    )

    subtotal = 0.0
    items_list = []

    for item_data in data.items:
        result = await db.execute(select(Product).where(Product.id == item_data.product_id))
        product = result.scalar_one_or_none()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item_data.product_id} not found")

        total_price = product.selling_price * item_data.quantity

        order_item = OrderItem(
            product_id=product.id,
            product_name=product.name,
            sku=product.sku,
            barcode=product.barcode,
            quantity=item_data.quantity,
            unit_price=product.selling_price,
            total_price=total_price,
        )
        items_list.append(order_item)
        subtotal += total_price

    order.items = items_list
    order.subtotal = subtotal
    order.total_amount = subtotal

    if data.delivery_method == "delivery":
        if subtotal < 1000:
            order.delivery_charge = 50 if subtotal < 500 else subtotal * 0.05
        order.total_amount = subtotal + order.delivery_charge

    if data.coupon_code:
        try:
            from app.api.endpoints.promotions import validate_coupon_code
            from app.models.coupon import Coupon
            from uuid import UUID
            coupon_result = await validate_coupon_code(data.coupon_code, order.total_amount, db)
            if coupon_result:
                order.coupon_id = UUID(coupon_result["coupon_id"])
                order.coupon_code = coupon_result["code"]
                order.coupon_discount = coupon_result["discount_amount"]
                order.total_amount -= coupon_result["discount_amount"]
                coup_r = await db.execute(select(Coupon).where(Coupon.id == UUID(coupon_result["coupon_id"])))
                coup = coup_r.scalar_one_or_none()
                if coup:
                    coup.used_count += 1
        except Exception:
            pass

    db.add(order)
    await db.flush()
    await db.refresh(order)

    try:
        await deduct_order_stock(db, order, str(current_member.id) if current_member else None)
    except Exception as exc:
        logger.warning(f"Stock deduction failed: {exc}")

    try:
        from app.services.notification_service import send_notification
        from app.models.notification import Notification, NotificationType
        from app.services.templates import order_confirmation

        if order.customer_phone:
            items_names = [f"{item.quantity}x {item.product_name}" for item in items_list]
            items_summary = ", ".join(items_names[:5])
            if len(items_names) > 5:
                items_summary += f" (+{len(items_names) - 5} more)"

            msg = order_confirmation(
                name=order.customer_name or "Customer",
                order_number=order.order_number,
                total=order.total_amount,
                items_summary=items_summary,
            )
            notif = Notification(
                recipient=order.customer_phone,
                type=NotificationType.SMS,
                subject="Order Confirmation",
                message=msg,
            )
            db.add(notif)
            await db.flush()
            await send_notification(notif, db)
    except Exception as e:
        logger.warning(f"Failed to send order confirmation SMS: {e}")

    return {
        "id": str(order.id),
        "order_number": order.order_number,
        "total_amount": order.total_amount,
        "status": order.status.value,
    }


@router.get("/members/{member_id}/profile", response_model=MemberPublicProfile)
async def get_member_public_profile(
    member_id: str,
    db: AsyncSession = Depends(get_db),
):
    from datetime import timedelta
    from sqlalchemy import func as sa_func

    result = await db.execute(
        select(Member).where(Member.id == member_id)
    )
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    now = datetime.now(timezone.utc)
    week_start = now - timedelta(days=now.weekday())
    month_start = now.replace(day=1)
    year_start = now.replace(month=1, day=1)

    async def period_stats(start_date):
        q = select(
            sa_func.count(Order.id),
            sa_func.coalesce(sa_func.sum(Order.total_amount), 0),
        ).where(
            Order.member_id == member.id,
            Order.status.in_(["completed", "delivered"]),
            Order.created_at >= start_date,
        )
        r = await db.execute(q)
        row = r.one()
        return PurchasePeriodStats(total_count=row[0], total_amount=float(row[1]))

    lifetime_q = select(
        sa_func.count(Order.id),
        sa_func.coalesce(sa_func.sum(Order.total_amount), 0),
    ).where(
        Order.member_id == member.id,
        Order.status.in_(["completed", "delivered"]),
    )
    r = await db.execute(lifetime_q)
    row = r.one()
    lifetime = PurchasePeriodStats(total_count=row[0], total_amount=float(row[1]))

    this_week, this_month, this_year = await asyncio.gather(
        period_stats(week_start),
        period_stats(month_start),
        period_stats(year_start),
    )

    orders_result = await db.execute(
        select(Order)
        .where(Order.member_id == member.id)
        .order_by(Order.created_at.desc())
        .limit(5)
    )
    recent = [
        CardOrderSummary(
            id=str(o.id), order_number=o.order_number,
            total_amount=o.total_amount, created_at=o.created_at, status=o.status.value,
        )
        for o in orders_result.scalars().all()
    ]

    return MemberPublicProfile(
        id=member.id,
        member_id=member.member_id,
        membership_number=member.membership_number,
        full_name=member.full_name,
        phone=member.phone,
        email=member.email,
        profile_image=member.profile_image,
        status=member.status.value if member.status else "active",
        total_purchases=member.total_purchases or 0,
        purchase_count=member.purchase_count or 0,
        lifetime=lifetime,
        this_week=this_week,
        this_month=this_month,
        this_year=this_year,
        recent_orders=recent,
    )


@router.get("/banners")
async def get_banners(
    request: Request = None,
    db: AsyncSession = Depends(get_db),
):
    """Active storefront banner slides (hero / hot-sale / info). No auth required."""
    result = await db.execute(
        select(StoreBanner)
        .where(StoreBanner.is_active == True)
        .order_by(StoreBanner.sort_order.asc(), StoreBanner.created_at.desc())
    )
    banners = result.scalars().all()
    return [
        {
            "id": str(b.id),
            "section": b.section,
            "title": b.title,
            "subtitle": b.subtitle,
            "cta_text": b.cta_text,
            "link": b.link,
            "bg": b.bg,
            "accent": b.accent,
            "emoji": b.emoji,
            "decor_emojis": [e for e in (b.decor_emojis or "").split(",") if e] if b.decor_emojis else [],
            "is_active": b.is_active,
            "sort_order": b.sort_order,
        }
        for b in banners
    ]


@router.get("/flash-sale")
async def get_flash_sale(request: Request = None, db: AsyncSession = Depends(get_db)):
    """Active flash sale with discounted products. No auth required."""
    now = datetime.now(timezone.utc)
    result = await db.execute(
        select(FlashSaleConfig)
        .where(
            FlashSaleConfig.is_active == True,
            FlashSaleConfig.ends_at >= now,
        )
        .order_by(FlashSaleConfig.created_at.desc())
        .limit(1)
    )
    config = result.scalar_one_or_none()
    if not config:
        return {"ends_at": None, "is_active": False, "items": []}

    items_result = await db.execute(
        select(FlashSaleItem)
        .where(FlashSaleItem.config_id == config.id, FlashSaleItem.is_active == True)
        .order_by(FlashSaleItem.sort_order.asc())
    )
    items = []
    for it in items_result.scalars().all():
        p = (await db.execute(select(Product).where(Product.id == it.product_id))).scalar_one_or_none()
        if not p or not p.is_active:
            continue
        stock = it.stock
        if stock <= 0:
            try:
                stock = await _product_stock(db, p.id)
            except Exception:
                stock = 0
        items.append({
            "id": str(it.id),
            "product_id": str(p.id),
            "name": p.name,
            "sku": p.sku,
            "price": p.selling_price,
            "member_price": it.flash_price or p.member_price or p.selling_price,
            "stock": stock,
            "total": it.total_stock or stock,
            "image": _public_image_url(request, p.image) if p.image else None,
        })

    return {
        "ends_at": config.ends_at.isoformat(),
        "is_active": config.is_active,
        "items": items,
    }
