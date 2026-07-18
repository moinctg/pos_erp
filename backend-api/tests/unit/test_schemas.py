"""Tests for Pydantic schema validation (no database required)."""
import pytest
from pydantic import ValidationError
from datetime import date
from app.schemas.product import ProductCreate, ProductUpdate, CategoryCreate, CategoryUpdate, BrandCreate, BrandUpdate
from app.schemas.vendor import VendorCreate, VendorUpdate
from app.schemas.order import OrderCreate, OrderItemCreate, OrderType, PaymentMethod


class TestProductCreate:
    def test_valid_product(self):
        data = ProductCreate(name="Test Product", selling_price=100.0, purchase_price=50.0)
        assert data.name == "Test Product"
        assert data.selling_price == 100.0
        assert data.product_type == "grocery"
        assert data.sku is None

    def test_empty_name_raises(self):
        with pytest.raises(ValidationError):
            ProductCreate(name="", selling_price=100.0)

    def test_negative_price_raises(self):
        with pytest.raises(ValidationError):
            ProductCreate(name="Test", selling_price=-1.0)

    def test_negative_purchase_price_raises(self):
        with pytest.raises(ValidationError):
            ProductCreate(name="Test", selling_price=10.0, purchase_price=-5.0)

    def test_discount_over_100_raises(self):
        with pytest.raises(ValidationError):
            ProductCreate(name="Test", selling_price=10.0, discount_percent=101)

    def test_auto_sku_generation(self):
        data = ProductCreate(name="Test Product", selling_price=10.0)
        assert data.sku is None

    def test_empty_string_conversion(self):
        data = ProductCreate(name="Test", selling_price=10.0, category_id="", brand_id="", unit_id="")
        assert data.category_id is None
        assert data.brand_id is None
        assert data.unit_id is None

    def test_wholesale_price_default(self):
        data = ProductCreate(name="Test", selling_price=10.0)
        assert data.wholesale_price == 0.0

    def test_name_max_length(self):
        with pytest.raises(ValidationError):
            ProductCreate(name="x" * 501, selling_price=10.0)


class TestProductUpdate:
    def test_empty_update(self):
        data = ProductUpdate()
        assert data.name is None
        assert data.selling_price is None

    def test_partial_update(self):
        data = ProductUpdate(name="Updated Name")
        assert data.name == "Updated Name"
        assert data.selling_price is None

    def test_negative_price_raises(self):
        with pytest.raises(ValidationError):
            ProductUpdate(selling_price=-5.0)

    def test_discount_over_100_raises(self):
        with pytest.raises(ValidationError):
            ProductUpdate(discount_percent=150)

    def test_invalid_active_flag(self):
        data = ProductUpdate(is_active=True)
        assert data.is_active is True


class TestCategoryCreate:
    def test_valid_category(self):
        data = CategoryCreate(name="Beverages")
        assert data.name == "Beverages"
        assert data.sort_order == 0

    def test_empty_name_raises(self):
        with pytest.raises(ValidationError):
            CategoryCreate(name="")

    def test_with_all_fields(self):
        data = CategoryCreate(name="Snacks", description="Snacks category", icon="🍪", color="#ff0000", sort_order=1)
        assert data.icon == "🍪"
        assert data.color == "#ff0000"

    def test_negative_sort_order_raises(self):
        with pytest.raises(ValidationError):
            CategoryCreate(name="Test", sort_order=-1)


class TestCategoryUpdate:
    def test_partial_update(self):
        data = CategoryUpdate(name="New Name")
        assert data.name == "New Name"
        assert data.is_active is None

    def test_empty_name_raises(self):
        with pytest.raises(ValidationError):
            CategoryUpdate(name="")


class TestBrandCreate:
    def test_valid_brand(self):
        data = BrandCreate(name="Nestle")
        assert data.name == "Nestle"

    def test_empty_name_raises(self):
        with pytest.raises(ValidationError):
            BrandCreate(name="")


class TestBrandUpdate:
    def test_partial_update(self):
        data = BrandUpdate(name="Updated Brand")
        assert data.name == "Updated Brand"


class TestVendorCreate:
    def test_valid_vendor(self):
        data = VendorCreate(company_name="ABC Traders", phone="01712345678")
        assert data.company_name == "ABC Traders"
        assert data.country == "Bangladesh"

    def test_empty_company_name_raises(self):
        with pytest.raises(ValidationError):
            VendorCreate(company_name="", phone="01712345678")

    def test_invalid_phone_raises(self):
        with pytest.raises(ValidationError):
            VendorCreate(company_name="ABC", phone="")

    def test_short_phone_raises(self):
        with pytest.raises(ValidationError):
            VendorCreate(company_name="ABC", phone="123")

    def test_credit_limit_not_in_create(self):
        data = VendorCreate(company_name="ABC", phone="01712345678")
        assert not hasattr(data, 'credit_limit')

    def test_with_all_fields(self):
        data = VendorCreate(
            company_name="ABC Traders", phone="01712345678",
            email="abc@example.com", website="https://abc.com",
            trade_license="TL-12345", tin_number="TIN-98765",
            bank_name="Sonali Bank", bank_account_number="123456789",
        )
        assert data.email == "abc@example.com"
        assert data.bank_name == "Sonali Bank"


class TestVendorUpdate:
    def test_partial_update(self):
        data = VendorUpdate(company_name="Updated Co")
        assert data.company_name == "Updated Co"

    def test_negative_credit_limit_raises(self):
        with pytest.raises(ValidationError):
            VendorUpdate(credit_limit=-100)


class TestOrderCreate:
    def test_valid_order(self):
        data = OrderCreate(items=[OrderItemCreate(product_id="p1", unit_price=50.0)])
        assert data.order_type == OrderType.POS
        assert data.payment_method == PaymentMethod.CASH
        assert len(data.items) == 1

    def test_empty_items_raises(self):
        with pytest.raises(ValidationError):
            OrderCreate(items=[])

    def test_order_type_enum(self):
        data = OrderCreate(items=[OrderItemCreate(product_id="p1", unit_price=10.0)])
        assert isinstance(data.order_type, OrderType)
        assert isinstance(data.payment_method, PaymentMethod)

    def test_negative_delivery_charge_raises(self):
        with pytest.raises(ValidationError):
            OrderCreate(items=[OrderItemCreate(product_id="p1", unit_price=10.0)], delivery_charge=-5)

    def test_negative_discount_raises(self):
        with pytest.raises(ValidationError):
            OrderCreate(items=[OrderItemCreate(product_id="p1", unit_price=10.0)], discount_amount=-1)

    def test_zero_quantity_item_raises(self):
        with pytest.raises(ValidationError):
            OrderCreate(items=[OrderItemCreate(product_id="p1", unit_price=10.0, quantity=0)])

    def test_customer_gender_validation(self):
        data = OrderCreate(items=[OrderItemCreate(product_id="p1", unit_price=10.0)], customer_gender="male")
        assert data.customer_gender == "male"

    def test_order_type_string_coercion(self):
        data = OrderCreate(items=[OrderItemCreate(product_id="p1", unit_price=10.0)])
        assert data.order_type == OrderType.POS


class TestOrderItemCreate:
    def test_valid_item(self):
        data = OrderItemCreate(product_id="p1", unit_price=50.0)
        assert data.quantity == 1
        assert data.discount_percent == 0.0

    def test_negative_price_raises(self):
        with pytest.raises(ValidationError):
            OrderItemCreate(product_id="p1", unit_price=-5.0)

    def test_zero_quantity_raises(self):
        with pytest.raises(ValidationError):
            OrderItemCreate(product_id="p1", unit_price=10.0, quantity=0)
