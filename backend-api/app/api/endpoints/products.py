import csv
import io
import json
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from sqlalchemy.orm import selectinload
from uuid import uuid4

from app.core.database import get_db
from app.core.deps import get_current_user, require_permission
from app.models.product import Product, ProductVariant, Category, SubCategory, Brand, Unit, ProductType
from app.models.user import User
from app.schemas.product import (
    ProductCreate, ProductUpdate, ProductResponse, ProductListResponse,
    CategoryCreate, CategoryUpdate, CategoryResponse, CategoryListResponse,
    BrandCreate, BrandUpdate, BrandResponse,
    UnitCreate, UnitResponse,
    VariantCreate, VariantResponse,
)

router = APIRouter(prefix="/products", tags=["Products"])


def slugify(text: str) -> str:
    import re
    text = text.lower().strip()
    text = re.sub(r'[^\w\s-]', '', text)
    text = re.sub(r'[-\s]+', '-', text)
    return text


@router.get("/categories", response_model=CategoryListResponse)
async def list_categories(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("category:read")),
):
    result = await db.execute(select(Category).order_by(Category.sort_order))
    categories = result.scalars().all()
    return CategoryListResponse(items=categories, total=len(categories))


@router.post("/categories", response_model=CategoryResponse, status_code=201)
async def create_category(
    data: CategoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("category:write")),
):
    category = Category(**data.model_dump(), slug=slugify(data.name))
    db.add(category)
    await db.flush()
    await db.refresh(category)
    return category


@router.get("/brands", response_model=list[BrandResponse])
async def list_brands(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:read")),
):
    result = await db.execute(select(Brand))
    return result.scalars().all()


@router.post("/brands", response_model=BrandResponse, status_code=201)
async def create_brand(
    data: BrandCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:write")),
):
    brand = Brand(**data.model_dump())
    db.add(brand)
    await db.flush()
    await db.refresh(brand)
    return brand


@router.put("/brands/{brand_id}", response_model=BrandResponse)
async def update_brand(
    brand_id: str,
    data: BrandUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:write")),
):
    result = await db.execute(select(Brand).where(Brand.id == brand_id))
    brand = result.scalar_one_or_none()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")

    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(brand, key, val)

    await db.flush()
    await db.refresh(brand)
    return brand


@router.get("/units", response_model=list[UnitResponse])
async def list_units(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:read")),
):
    result = await db.execute(select(Unit))
    return result.scalars().all()


@router.post("/units", response_model=UnitResponse, status_code=201)
async def create_unit(
    data: UnitCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:write")),
):
    unit = Unit(**data.model_dump())
    db.add(unit)
    await db.flush()
    await db.refresh(unit)
    return unit


@router.get("/", response_model=ProductListResponse)
async def list_products(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    search: str = Query(None),
    category_id: str = Query(None),
    product_type: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:read")),
):
    query = select(Product).options(selectinload(Product.category), selectinload(Product.brand))

    if search:
        query = query.where(
            or_(
                Product.name.ilike(f"%{search}%"),
                Product.sku.ilike(f"%{search}%"),
                Product.barcode.ilike(f"%{search}%"),
            )
        )
    if category_id:
        query = query.where(Product.category_id == category_id)
    if product_type:
        query = query.where(Product.product_type == product_type)

    total_query = select(func.count(Product.id))
    if query.whereclause is not None:
        total_query = total_query.where(query.whereclause)
    total = (await db.execute(total_query)).scalar()

    query = query.order_by(Product.created_at.desc()).offset((page - 1) * size).limit(size)
    result = await db.execute(query)
    products = result.scalars().all()

    return ProductListResponse(items=products, total=total or 0, page=page, size=size)


@router.get("/{product_id}", response_model=ProductResponse)
async def get_product(
    product_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:read")),
):
    result = await db.execute(
        select(Product).options(selectinload(Product.category), selectinload(Product.brand))
        .where(Product.id == product_id)
    )
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.get("/barcode/{barcode}", response_model=ProductResponse)
async def get_product_by_barcode(
    barcode: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:read")),
):
    result = await db.execute(
        select(Product).options(selectinload(Product.category), selectinload(Product.brand))
        .where(Product.barcode == barcode)
    )
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.post("/", response_model=ProductResponse, status_code=201)
async def create_product(
    data: ProductCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:write")),
):
    sku = data.sku
    if not sku:
        import time
        sku = f"SKU-{int(time.time())}"
        while True:
            existing_sku = await db.execute(select(Product).where(Product.sku == sku))
            if not existing_sku.scalar_one_or_none():
                break
            sku = f"SKU-{int(time.time())}-{uuid4().hex[:6]}"

    conditions = [Product.sku == sku]
    if data.barcode:
        conditions.append(Product.barcode == data.barcode)
    existing = await db.execute(select(Product).where(or_(*conditions)))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Product with this SKU or barcode already exists")

    product = Product(
        **data.model_dump(),
        sku=sku,
        slug=slugify(data.name),
    )
    db.add(product)
    await db.flush()
    await db.refresh(product)
    return product


@router.put("/{product_id}", response_model=ProductResponse)
async def update_product(
    product_id: str,
    data: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:write")),
):
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(product, key, val)

    await db.flush()
    await db.refresh(product)
    return product


@router.delete("/{product_id}")
async def delete_product(
    product_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:delete")),
):
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    await db.delete(product)
    await db.flush()
    return {"message": "Product deleted"}


@router.get("/{product_id}/variants", response_model=list[VariantResponse])
async def list_variants(
    product_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:read")),
):
    result = await db.execute(
        select(ProductVariant)
        .where(ProductVariant.product_id == product_id)
        .order_by(ProductVariant.sort_order)
    )
    return result.scalars().all()


@router.post("/{product_id}/variants", response_model=VariantResponse, status_code=201)
async def create_variant(
    product_id: str,
    data: VariantCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:write")),
):
    result = await db.execute(select(Product).where(Product.id == product_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Product not found")

    existing = await db.execute(select(ProductVariant).where(ProductVariant.sku == data.sku))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="SKU already exists")

    variant = ProductVariant(product_id=product_id, **data.model_dump())
    db.add(variant)
    await db.flush()
    await db.refresh(variant)
    return variant


@router.put("/variants/{variant_id}", response_model=VariantResponse)
async def update_variant(
    variant_id: str,
    data: VariantCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:write")),
):
    result = await db.execute(select(ProductVariant).where(ProductVariant.id == variant_id))
    variant = result.scalar_one_or_none()
    if not variant:
        raise HTTPException(status_code=404, detail="Variant not found")

    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(variant, key, val)

    await db.flush()
    await db.refresh(variant)
    return variant


@router.delete("/variants/{variant_id}")
async def delete_variant(
    variant_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:write")),
):
    result = await db.execute(select(ProductVariant).where(ProductVariant.id == variant_id))
    variant = result.scalar_one_or_none()
    if not variant:
        raise HTTPException(status_code=404, detail="Variant not found")

    await db.delete(variant)
    await db.flush()
    return {"message": "Variant deleted"}


@router.put("/categories/{category_id}", response_model=CategoryResponse)
async def update_category(
    category_id: str,
    data: CategoryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("category:write")),
):
    result = await db.execute(select(Category).where(Category.id == category_id))
    category = result.scalar_one_or_none()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    update_data = data.model_dump(exclude_unset=True)
    if "name" in update_data:
        update_data["slug"] = slugify(update_data["name"])
    for key, value in update_data.items():
        setattr(category, key, value)
    await db.flush()
    await db.refresh(category)
    return category


@router.delete("/categories/{category_id}")
async def delete_category(
    category_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("category:delete")),
):
    result = await db.execute(select(Category).where(Category.id == category_id))
    category = result.scalar_one_or_none()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    await db.delete(category)
    await db.flush()
    return {"message": "Category deleted"}


# --- CSV UPLOAD ENDPOINTS ---

@router.post("/categories/upload", status_code=201)
async def upload_categories_csv(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("category:import")),
):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")

    content = await file.read()
    reader = csv.DictReader(io.StringIO(content.decode("utf-8-sig")))

    created = 0
    errors = []

    for row_num, row in enumerate(reader, start=2):
        name = row.get("name", "").strip()
        if not name:
            errors.append(f"Row {row_num}: name is required")
            continue

        existing = await db.execute(select(Category).where(Category.name == name))
        if existing.scalar_one_or_none():
            errors.append(f"Row {row_num}: Category '{name}' already exists")
            continue

        category = Category(
            name=name,
            slug=slugify(name),
            description=row.get("description", "").strip() or None,
            sort_order=int(row.get("sort_order", 0)) if row.get("sort_order", "").strip() else 0,
        )
        db.add(category)
        created += 1

    await db.flush()
    return {"message": f"{created} categories created", "errors": errors, "total_created": created, "total_errors": len(errors)}


@router.post("/upload", status_code=201)
async def upload_products_csv(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:import")),
):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")

    content = await file.read()
    reader = csv.DictReader(io.StringIO(content.decode("utf-8-sig")))

    created = 0
    errors = []

    for row_num, row in enumerate(reader, start=2):
        name = row.get("name", "").strip()
        sku = row.get("sku", "").strip()
        if not name or not sku:
            errors.append(f"Row {row_num}: name and sku are required")
            continue

        existing = await db.execute(select(Product).where(
            (Product.sku == sku) | (Product.barcode == row.get("barcode", "").strip())
        ))
        if existing.scalar_one_or_none():
            errors.append(f"Row {row_num}: Product with SKU '{sku}' or barcode already exists")
            continue

        category_id = None
        category_name = row.get("category_name", "").strip()
        if category_name:
            result = await db.execute(select(Category).where(Category.name == category_name))
            cat = result.scalar_one_or_none()
            if cat:
                category_id = cat.id
            else:
                cat = Category(name=category_name, slug=slugify(category_name))
                db.add(cat)
                await db.flush()
                category_id = cat.id

        brand_id = None
        brand_name = row.get("brand_name", "").strip()
        if brand_name:
            result = await db.execute(select(Brand).where(Brand.name == brand_name))
            brand = result.scalar_one_or_none()
            if brand:
                brand_id = brand.id
            else:
                brand = Brand(name=brand_name)
                db.add(brand)
                await db.flush()
                brand_id = brand.id

        unit_id = None
        unit_name = row.get("unit_name", "").strip()
        if unit_name:
            result = await db.execute(select(Unit).where(Unit.name == unit_name))
            unit = result.scalar_one_or_none()
            if not unit:
                unit = Unit(name=unit_name, short_name=row.get("unit_short", unit_name))
                db.add(unit)
                await db.flush()
            unit_id = unit.id

        try:
            product = Product(
                sku=sku,
                name=name,
                slug=slugify(name),
                barcode=row.get("barcode", "").strip() or None,
                description=row.get("description", "").strip() or None,
                product_type=row.get("product_type", "grocery").strip(),
                category_id=category_id,
                brand_id=brand_id,
                unit_id=unit_id,
                purchase_price=float(row.get("purchase_price", 0) or 0),
                selling_price=float(row.get("selling_price", 0) or 0),
                wholesale_price=float(row.get("wholesale_price", 0) or 0),
                member_price=float(row.get("member_price", 0) or 0),
                discount_percent=float(row.get("discount_percent", 0) or 0),
                tax_percent=float(row.get("tax_percent", 0) or 0),
                min_stock_level=int(row.get("min_stock_level", 0) or 0),
                max_stock_level=int(row.get("max_stock_level", 0) or 0),
                has_expiry=row.get("has_expiry", "false").strip().lower() == "true",
                weight=float(row.get("weight", 0)) if row.get("weight", "").strip() else None,
                weight_unit=row.get("weight_unit", "").strip() or None,
            )
            db.add(product)
            created += 1
        except (ValueError, TypeError) as e:
            errors.append(f"Row {row_num}: {str(e)}")

    await db.flush()
    return {"message": f"{created} products created", "errors": errors, "total_created": created, "total_errors": len(errors)}


from app.services.storage import upload_image, delete_file, validate_image


@router.post("/{product_id}/image")
async def upload_product_image(
    product_id: str,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:write")),
):
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    content = await file.read()
    error = validate_image(file.content_type or "", len(content), file.filename or "")
    if error:
        raise HTTPException(status_code=400, detail=error)

    if product.image:
        await delete_file(product.image)

    url = await upload_image(content, file.filename or "image.jpg", file.content_type or "image/jpeg", folder=f"products/{product_id}")
    if not url:
        raise HTTPException(status_code=500, detail="Failed to upload image")

    product.image = url
    await db.flush()
    return {"image_url": url}


@router.delete("/{product_id}/image")
async def delete_product_image(
    product_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:write")),
):
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    if product.image:
        await delete_file(product.image)
        product.image = None
        await db.flush()

    return {"message": "Product image deleted"}


@router.post("/{product_id}/images")
async def add_product_gallery_image(
    product_id: str,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:write")),
):
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    current_images = json.loads(product.images) if product.images else []
    if len(current_images) >= 10:
        raise HTTPException(status_code=400, detail="Maximum 10 gallery images allowed")

    content = await file.read()
    error = validate_image(file.content_type or "", len(content), file.filename or "")
    if error:
        raise HTTPException(status_code=400, detail=error)

    url = await upload_image(content, file.filename or "image.jpg", file.content_type or "image/jpeg", folder=f"products/{product_id}/gallery")
    if not url:
        raise HTTPException(status_code=500, detail="Failed to upload image")

    current_images.append(url)
    product.images = json.dumps(current_images)
    await db.flush()
    return {"images": current_images, "added": url}


@router.delete("/{product_id}/images/{index}")
async def delete_product_gallery_image(
    product_id: str,
    index: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:write")),
):
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    current_images = json.loads(product.images) if product.images else []
    if index < 0 or index >= len(current_images):
        raise HTTPException(status_code=400, detail="Invalid image index")

    removed_url = current_images.pop(index)
    await delete_file(removed_url)
    product.images = json.dumps(current_images) if current_images else None
    await db.flush()
    return {"images": current_images, "removed_index": index}


@router.post("/categories/{category_id}/image")
async def upload_category_image(
    category_id: str,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("category:write")),
):
    result = await db.execute(select(Category).where(Category.id == category_id))
    category = result.scalar_one_or_none()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    content = await file.read()
    error = validate_image(file.content_type or "", len(content), file.filename or "")
    if error:
        raise HTTPException(status_code=400, detail=error)

    if category.image:
        await delete_file(category.image)

    url = await upload_image(content, file.filename or "image.jpg", file.content_type or "image/jpeg", folder=f"categories/{category_id}")
    if not url:
        raise HTTPException(status_code=500, detail="Failed to upload image")

    category.image = url
    await db.flush()
    return {"image_url": url}


@router.delete("/categories/{category_id}/image")
async def delete_category_image(
    category_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("category:write")),
):
    result = await db.execute(select(Category).where(Category.id == category_id))
    category = result.scalar_one_or_none()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    if category.image:
        await delete_file(category.image)
        category.image = None
        await db.flush()

    return {"message": "Category image deleted"}


@router.post("/brands/{brand_id}/image")
async def upload_brand_image(
    brand_id: str,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:write")),
):
    result = await db.execute(select(Brand).where(Brand.id == brand_id))
    brand = result.scalar_one_or_none()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")

    content = await file.read()
    error = validate_image(file.content_type or "", len(content), file.filename or "")
    if error:
        raise HTTPException(status_code=400, detail=error)

    if brand.image:
        await delete_file(brand.image)

    url = await upload_image(content, file.filename or "image.jpg", file.content_type or "image/jpeg", folder=f"brands/{brand_id}")
    if not url:
        raise HTTPException(status_code=500, detail="Failed to upload image")

    brand.image = url
    await db.flush()
    return {"image_url": url}


@router.delete("/brands/{brand_id}/image")
async def delete_brand_image(
    brand_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("product:write")),
):
    result = await db.execute(select(Brand).where(Brand.id == brand_id))
    brand = result.scalar_one_or_none()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")

    if brand.image:
        await delete_file(brand.image)
        brand.image = None
        await db.flush()

    return {"message": "Brand image deleted"}
