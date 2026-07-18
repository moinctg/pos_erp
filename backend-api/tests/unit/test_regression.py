"""Regression tests for fixed bugs (schema-level, no app import needed)."""
import pytest
from pydantic import ValidationError
from app.schemas.vendor import VendorCreate
from app.schemas.product import ProductCreate


class TestRegressionH02:
    """H-02: Mass assignment - sensitive fields should not be settable."""

    def test_vendor_create_no_credit_limit_field(self):
        import inspect
        sig = inspect.signature(VendorCreate)
        assert "credit_limit" not in sig.parameters

    def test_vendor_create_no_due_balance_field(self):
        import inspect
        sig = inspect.signature(VendorCreate)
        assert "due_balance" not in sig.parameters
        assert "total_purchases" not in sig.parameters


class TestRegressionM01:
    """M-01: Input validation gaps in Pydantic schemas."""

    def test_negative_price_rejected(self):
        with pytest.raises(ValidationError):
            ProductCreate(name="Test", selling_price=-1.0)

    def test_name_empty_rejected(self):
        with pytest.raises(ValidationError):
            ProductCreate(name="", selling_price=10.0)

    def test_phone_too_short_rejected(self):
        with pytest.raises(ValidationError):
            VendorCreate(company_name="Test Co", phone="12")

    def test_discount_over_100_rejected(self):
        with pytest.raises(ValidationError):
            ProductCreate(name="Test", selling_price=10.0, discount_percent=101)

    def test_tax_over_100_rejected(self):
        with pytest.raises(ValidationError):
            ProductCreate(name="Test", selling_price=10.0, tax_percent=101)
