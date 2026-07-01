from typing import Optional
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import fetch_dict
from app.schemas import SupplierRecommendation, SupplierRecommendationResponse


def recommend_suppliers(
    db: Session,
    product_id: Optional[str] = None,
    category_id: Optional[str] = None,
    limit: int = 5,
) -> SupplierRecommendationResponse:
    if product_id:
        vendors = db.execute(
            text("""
                SELECT v.id, v.company_name, v.contact_person, v.phone,
                       v.delivery_rating, v.quality_rating, v.price_rating,
                       v.total_purchases, vp.price
                FROM vendors v
                JOIN vendor_products vp ON v.id = vp.vendor_id
                WHERE vp.product_id = :pid AND v.is_active = TRUE
                ORDER BY v.quality_rating DESC, v.price_rating DESC
                LIMIT :lim
            """),
            {"pid": product_id, "lim": limit},
        )
    else:
        if category_id:
            vendors = db.execute(
                text("""
                    SELECT v.id, v.company_name, v.contact_person, v.phone,
                           v.delivery_rating, v.quality_rating, v.price_rating,
                           v.total_purchases, 0.0 as price
                    FROM vendors v
                    WHERE v.is_active = TRUE
                    ORDER BY v.quality_rating DESC, v.total_purchases DESC
                    LIMIT :lim
                """),
                {"lim": limit},
            )
        else:
            vendors = db.execute(
                text("""
                    SELECT v.id, v.company_name, v.contact_person, v.phone,
                           v.delivery_rating, v.quality_rating, v.price_rating,
                           v.total_purchases, 0.0 as price
                    FROM vendors v
                    WHERE v.is_active = TRUE
                    ORDER BY (v.quality_rating + v.delivery_rating + v.price_rating) DESC
                    LIMIT :lim
                """),
                {"lim": limit},
            )

    rows = fetch_dict(vendors)

    recommendations = []
    for r in rows:
        delivery = float(r.get("delivery_rating", 0) or 0)
        quality = float(r.get("quality_rating", 0) or 0)
        price = float(r.get("price_rating", 0) or 0)
        price_raw = float(r.get("price", 0) or 0)

        if price_raw > 0:
            price_score = max(1, 5 - (price_raw - min(price_raw for _ in rows if price_raw > 0)) / max(price_raw, 1) * 4) if price_raw > 0 else 3
        else:
            price_score = price

        overall_score = (quality * 0.4 + delivery * 0.35 + price_score * 0.25)

        if overall_score >= 4.5:
            rec = "Highly Recommended: Top performer across all metrics"
        elif overall_score >= 3.5:
            rec = "Recommended: Reliable supplier with good ratings"
        elif overall_score >= 2.5:
            rec = "Average: Consider negotiating for better terms"
        else:
            rec = "Below Average: Evaluate before ordering"

        recommendations.append(SupplierRecommendation(
            vendor_id=str(r["id"]),
            vendor_name=r["company_name"],
            contact_person=r.get("contact_person"),
            phone=r["phone"],
            price=price_raw,
            delivery_rating=delivery,
            quality_rating=quality,
            price_rating=price_score,
            overall_score=round(overall_score, 2),
            recommendation=rec,
        ))

    return SupplierRecommendationResponse(
        product_id=product_id,
        recommendations=sorted(recommendations, key=lambda x: x.overall_score, reverse=True),
    )


def get_best_vendor_by_product(db: Session, product_id: str) -> dict:
    recs = recommend_suppliers(db, product_id=product_id, limit=1)
    if recs.recommendations:
        best = recs.recommendations[0]
        return {
            "vendor_id": best.vendor_id,
            "vendor_name": best.vendor_name,
            "price": best.price,
            "overall_score": best.overall_score,
            "recommendation": best.recommendation,
        }
    return {"message": "No vendors found for this product"}
