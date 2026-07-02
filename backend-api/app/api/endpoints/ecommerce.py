from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text, desc
from datetime import datetime, timezone

from app.core.database import get_db
from app.core.deps import get_current_user
from app.api.endpoints.orders import get_current_member
from app.models.ecommerce import Wishlist, ProductReview
from app.models.product import Product
from app.models.member import Member
from app.models.order import Order, OrderItem
from app.models.user import User

router = APIRouter(prefix="/ecommerce", tags=["eCommerce"])


@router.get("/wishlist")
async def get_wishlist(
    member_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        text("""
            SELECT w.id, w.product_id, p.name, p.selling_price, p.member_price,
                   p.image_url, w.created_at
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
            "image_url": r[5],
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
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    product = await db.execute(select(Product).where(Product.id == product_id))
    product = product.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    result = await db.execute(
        text("""
            SELECT p2.id, p2.name, p2.selling_price, p2.member_price, p2.image_url,
                   COUNT(oi2.id) as also_bought
            FROM order_items oi1
            JOIN orders o1 ON oi1.order_id = o1.id
            JOIN order_items oi2 ON o1.id = oi2.order_id AND oi2.product_id != :pid
            JOIN products p2 ON oi2.product_id = p2.id
            WHERE oi1.product_id = :pid
              AND p2.is_active = TRUE
            GROUP BY p2.id, p2.name, p2.selling_price, p2.member_price, p2.image_url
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
                "image_url": r[4],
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
                "image_url": p.image_url,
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
    current_user: User = Depends(get_current_user),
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
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    result = await db.execute(
        text("""
            SELECT w.id, w.product_id, p.name, p.selling_price, p.member_price,
                   p.image_url, w.created_at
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
            "image_url": r[5],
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
                   p.name, p.image_url, pr.product_id, pr.is_approved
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


@router.get("/member/{member_id}/recommendations")
async def member_recommendations(
    member_id: str,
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
            "image_url": p.image_url,
            "category": str(p.category_id) if p.category_id else None,
        }
        for p in products
    ]
