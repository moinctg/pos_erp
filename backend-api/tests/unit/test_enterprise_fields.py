"""Tests for enterprise field validation and boundary conditions."""
import pytest
from datetime import date
from pydantic import ValidationError
from app.schemas.product import ProductCreate, ProductUpdate
from app.schemas.vendor import VendorCreate, VendorUpdate
from app.schemas.order import OrderCreate, OrderItemCreate
from app.schemas.member import MemberCreate, MemberUpdate, MemberResponse
from app.schemas.promotion import PromotionCreate, TieredPricingCreate


class TestProductEnterpriseFields:
    def test_hs_code_max_length(self):
        ProductCreate(name="Test", selling_price=10.0, hs_code="x" * 50)

    def test_hs_code_too_long_raises(self):
        with pytest.raises(ValidationError):
            ProductCreate(name="Test", selling_price=10.0, hs_code="x" * 51)

    def test_origin_country(self):
        data = ProductCreate(name="Test", selling_price=10.0, origin_country="Bangladesh")
        assert data.origin_country == "Bangladesh"

    def test_dimensions_valid(self):
        data = ProductCreate(name="Test", selling_price=10.0, length=10.0, width=5.0, height=3.0, dimension_unit="cm")
        assert data.length == 10.0
        assert data.dimension_unit == "cm"

    def test_negative_dimensions_raises(self):
        with pytest.raises(ValidationError):
            ProductCreate(name="Test", selling_price=10.0, length=-5.0)

    def test_shelf_life_valid(self):
        data = ProductCreate(name="Test", selling_price=10.0, shelf_life_days=365)
        assert data.shelf_life_days == 365

    def test_negative_shelf_life_raises(self):
        with pytest.raises(ValidationError):
            ProductCreate(name="Test", selling_price=10.0, shelf_life_days=-1)

    def test_moq_zero(self):
        data = ProductCreate(name="Test", selling_price=10.0, moq=0)
        assert data.moq == 0

    def test_digital_product(self):
        data = ProductCreate(name="Digital Item", selling_price=50.0, is_digital=True, has_serial=True, has_batch=False)
        assert data.is_digital is True
        assert data.has_serial is True

    def test_meta_fields(self):
        data = ProductCreate(name="Test", selling_price=10.0, meta_title="Test Product", meta_description="A test product", tags="test, demo")
        assert data.meta_title == "Test Product"
        assert data.tags == "test, demo"

    def test_meta_title_too_long_raises(self):
        with pytest.raises(ValidationError):
            ProductCreate(name="Test", selling_price=10.0, meta_title="x" * 201)

    def test_barcode_type(self):
        data = ProductCreate(name="Test", selling_price=10.0, barcode_type="EAN13")
        assert data.barcode_type == "EAN13"

    def test_origin_country_empty_conversion(self):
        data = ProductCreate(name="Test", selling_price=10.0, origin_country="")
        assert data.origin_country is None

    def test_dimension_unit_empty_conversion(self):
        data = ProductCreate(name="Test", selling_price=10.0, dimension_unit="")
        assert data.dimension_unit is None

    def test_reorder_fields(self):
        data = ProductCreate(name="Test", selling_price=10.0, reorder_point=10, reorder_quantity=50)
        assert data.reorder_point == 10
        assert data.reorder_quantity == 50

    def test_negative_reorder_raises(self):
        with pytest.raises(ValidationError):
            ProductCreate(name="Test", selling_price=10.0, reorder_point=-1)


class TestVendorEnterpriseFields:
    def test_bank_details_valid(self):
        data = VendorCreate(
            company_name="Test Co", phone="01712345678",
            bank_name="Sonali Bank", bank_account_name="Test A/C",
            bank_account_number="123456789", bank_routing_number="RTN-001",
        )
        assert data.bank_name == "Sonali Bank"
        assert data.bank_routing_number == "RTN-001"

    def test_bin_vat_fields(self):
        data = VendorCreate(
            company_name="Test Co", phone="01712345678",
            bin_number="BIN-12345", vat_number="VAT-98765",
        )
        assert data.bin_number == "BIN-12345"

    def test_country_default(self):
        data = VendorCreate(company_name="Test Co", phone="01712345678")
        assert data.country == "Bangladesh"

    def test_website_url(self):
        data = VendorCreate(company_name="Test Co", phone="01712345678", website="https://example.com")
        assert data.website == "https://example.com"

    def test_postal_code(self):
        data = VendorCreate(company_name="Test Co", phone="01712345678", postal_code="1207")
        assert data.postal_code == "1207"

    def test_alt_phone(self):
        data = VendorCreate(company_name="Test Co", phone="01712345678", alt_phone="01987654321")
        assert data.alt_phone == "01987654321"

    def test_notes(self):
        data = VendorCreate(company_name="Test Co", phone="01712345678", notes="Preferred vendor")
        assert data.notes == "Preferred vendor"

    def test_bank_name_too_long_raises(self):
        with pytest.raises(ValidationError):
            VendorCreate(company_name="Test Co", phone="01712345678", bank_name="x" * 256)

    def test_website_too_long_raises(self):
        with pytest.raises(ValidationError):
            VendorCreate(company_name="Test Co", phone="01712345678", website="x" * 501)


class TestOrderCustomerFields:
    def test_customer_birthday(self):
        from datetime import date
        data = OrderCreate(
            items=[OrderItemCreate(product_id="p1", unit_price=100.0)],
            customer_name="John Doe",
            customer_phone="01711111111",
            customer_email="john@example.com",
            customer_birthday=date(1990, 1, 1),
            customer_gender="male",
            customer_notes="Leave at door",
        )
        assert data.customer_birthday == date(1990, 1, 1)
        assert data.customer_gender == "male"
        assert data.customer_notes == "Leave at door"

    def test_delivery_and_discount(self):
        data = OrderCreate(
            items=[OrderItemCreate(product_id="p1", unit_price=100.0)],
            delivery_charge=50.0,
            discount_amount=10.0,
            tax_amount=5.0,
        )
        assert data.delivery_charge == 50.0
        assert data.discount_amount == 10.0
        assert data.tax_amount == 5.0

    def test_cash_received(self):
        data = OrderCreate(
            items=[OrderItemCreate(product_id="p1", unit_price=100.0)],
            cash_received=500.0,
        )
        assert data.cash_received == 500.0

    def test_negative_cash_received_raises(self):
        with pytest.raises(ValidationError):
            OrderCreate(
                items=[OrderItemCreate(product_id="p1", unit_price=100.0)],
                cash_received=-50.0,
            )


class TestEmptyStringConversions:
    def test_product_empty_uuid_fields(self):
        data = ProductCreate(
            name="Test", selling_price=10.0,
            category_id="", brand_id="", unit_id="",
        )
        assert data.category_id is None
        assert data.brand_id is None
        assert data.unit_id is None

    def test_product_empty_weight_unit(self):
        data = ProductCreate(name="Test", selling_price=10.0, weight_unit="")
        assert data.weight_unit is None

    def test_product_update_empty_conversions(self):
        data = ProductUpdate(category_id="", brand_id="", unit_id="", barcode="")
        assert data.category_id is None
        assert data.brand_id is None
        assert data.unit_id is None
        assert data.barcode is None

    def test_product_update_dimension_empty(self):
        data = ProductUpdate(dimension_unit="", origin_country="")
        assert data.dimension_unit is None
        assert data.origin_country is None


class TestMemberEnterpriseFields:
    def test_member_create_with_bank_fields(self):
        data = MemberCreate(
            full_name="John Doe", phone="01712345678",
            bank_name="Sonali Bank", bank_account_name="John A/C",
            bank_account_number="123456789", bkash_number="01712345678",
            nagad_number="01712345678", alt_phone="01987654321",
            marital_status="married", blood_group="O+",
            employer_name="ABC Corp", monthly_income=50000,
            nominee_name="Jane Doe", nominee_phone="01711111111",
            nominee_relation="Spouse", nominee_nid="1234567890",
        )
        assert data.bank_name == "Sonali Bank"
        assert data.bank_account_number == "123456789"
        assert data.marital_status == "married"
        assert data.blood_group == "O+"
        assert data.nominee_name == "Jane Doe"

    def test_member_create_with_referral(self):
        data = MemberCreate(full_name="John Doe", phone="01712345678", referral_code="REF-001")
        assert data.referral_code == "REF-001"

    def test_member_update_bank_fields(self):
        data = MemberUpdate(bank_name="New Bank", bank_account_name="New A/C")
        assert data.bank_name == "New Bank"

    def test_member_create_with_profile_image(self):
        data = MemberCreate(full_name="John Doe", phone="01712345678", profile_image="https://example.com/img.jpg")
        assert data.profile_image == "https://example.com/img.jpg"

    def test_member_response_all_fields(self):
        data = MemberResponse(
            id="00000000-0000-0000-0000-000000000001",
            member_id="M-001", membership_number="MN-001",
            full_name="John", phone="01712345678",
            email="john@test.com", nid_number="1234",
            date_of_birth=date(1990, 1, 1), gender="male",
            occupation="dev", present_address="addr1",
            permanent_address="addr2", division="dhaka",
            district="dhaka", upazila="savar",
            bank_name="Sonali", bank_account_name="A/C",
            bank_account_number="123", bkash_number="017",
            nagad_number="018", postal_code="1207",
            alt_phone="01987654321",
            marital_status="married", blood_group="O+",
            employer_name="ABC", monthly_income=50000,
            nominee_name="Jane", nominee_phone="019",
            nominee_relation="wife", nominee_nid="5678",
            profile_image="https://img.com/pic.jpg",
            referral_code="REF-001",
            auto_renewal_enabled=True,
            status="active", credit_limit=0, monthly_contribution=0,
            total_contribution=0, loyalty_points=0, total_purchases=0,
            purchase_count=0, join_date=date(2026, 1, 1), created_at=date(2026, 1, 1),
        )
        assert data.bank_name == "Sonali"
        assert data.auto_renewal_enabled is True
        assert data.referral_code == "REF-001"
        assert data.alt_phone == "01987654321"
        assert data.postal_code == "1207"


class TestPromotionSchemas:
    def test_promotion_create_percentage(self):
        data = PromotionCreate(
            name="Summer Sale", promotion_type="percentage_discount",
            discount_value=10, valid_from="2026-01-01T00:00:00",
            valid_to="2026-12-31T23:59:59",
        )
        assert data.name == "Summer Sale"
        assert data.discount_value == 10

    def test_promotion_create_with_products(self):
        data = PromotionCreate(
            name="Product Promo", promotion_type="fixed_discount",
            discount_value=50, apply_to="specific_products",
            product_ids=["p1", "p2"],
            valid_from="2026-01-01T00:00:00",
            valid_to="2026-12-31T23:59:59",
        )
        assert len(data.product_ids) == 2
        assert data.apply_to == "specific_products"

    def test_tiered_pricing_create(self):
        data = TieredPricingCreate(product_id="p1", min_quantity=10, unit_price=90.0)
        assert data.min_quantity == 10
        assert data.unit_price == 90.0


class TestOrderCouponCode:
    def test_order_create_with_coupon(self):
        data = OrderCreate(
            items=[OrderItemCreate(product_id="p1", unit_price=100.0)],
            coupon_code="SAVE10",
        )
        assert data.coupon_code == "SAVE10"

    def test_order_create_without_coupon(self):
        data = OrderCreate(items=[OrderItemCreate(product_id="p1", unit_price=100.0)])
        assert data.coupon_code is None


class TestConfigDefaults:
    def test_settings_defaults(self):
        from app.core.config import settings
        assert settings.PROJECT_NAME == "POS ERP System"
        assert settings.VERSION == "1.0.0"
        # SECRET_KEY should have a fallback (not None or empty)
        assert settings.SECRET_KEY is not None
        assert len(settings.SECRET_KEY) > 0
