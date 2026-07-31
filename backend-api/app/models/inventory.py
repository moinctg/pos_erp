import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, Date, Float, Integer, Text, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy import ForeignKey
import enum

from app.core.database import Base


class MovementType(str, enum.Enum):
    PURCHASE = "purchase"
    SALE = "sale"
    RETURN = "return"
    ADJUSTMENT = "adjustment"
    TRANSFER = "transfer"
    DAMAGE = "damage"


class Warehouse(Base):
    __tablename__ = "warehouses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    code = Column(String(20), unique=True, nullable=False)
    location = Column(Text, nullable=True)
    address = Column(Text, nullable=True)
    city = Column(String(100), nullable=True)
    contact_person = Column(String(255), nullable=True)
    contact_phone = Column(String(20), nullable=True)
    capacity = Column(Float, nullable=True)
    is_active = Column(Boolean, default=True)
    is_default = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    inventory = relationship("Inventory", back_populates="warehouse")


class Inventory(Base):
    __tablename__ = "inventory"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id"), nullable=False)
    warehouse_id = Column(UUID(as_uuid=True), ForeignKey("warehouses.id"), nullable=False)
    quantity = Column(Float, default=0.0)
    reserved_quantity = Column(Float, default=0.0)
    available_quantity = Column(Float, default=0.0)
    reorder_level = Column(Float, default=0.0)
    reorder_quantity = Column(Float, default=0.0)
    location_aisle = Column(String(20), nullable=True)
    location_shelf = Column(String(20), nullable=True)
    location_bin = Column(String(20), nullable=True)
    last_counted_at = Column(DateTime(timezone=True), nullable=True)
    last_received_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    product = relationship("Product", back_populates="inventory")
    warehouse = relationship("Warehouse", back_populates="inventory")


class Batch(Base):
    __tablename__ = "batches"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id"), nullable=False)
    batch_number = Column(String(100), nullable=False)
    quantity = Column(Float, default=0.0)
    purchase_price = Column(Float, default=0.0)
    manufacturing_date = Column(Date, nullable=True)
    expiry_date = Column(Date, nullable=True)
    supplier_name = Column(String(255), nullable=True)
    received_date = Column(Date, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    product = relationship("Product", back_populates="batches")


class SerialNumberStatus(str, enum.Enum):
    AVAILABLE = "available"
    RESERVED = "reserved"
    SOLD = "sold"
    RETURNED = "returned"
    DAMAGED = "damaged"


class SerialNumber(Base):
    __tablename__ = "serial_numbers"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id"), nullable=False, index=True)
    serial_number = Column(String(200), nullable=False, index=True)
    batch_id = Column(UUID(as_uuid=True), ForeignKey("batches.id"), nullable=True)
    warehouse_id = Column(UUID(as_uuid=True), ForeignKey("warehouses.id"), nullable=True)
    status = Column(SAEnum(SerialNumberStatus, values_callable=lambda x: [e.value for e in x]), default=SerialNumberStatus.AVAILABLE, nullable=False)
    order_id = Column(UUID(as_uuid=True), ForeignKey("orders.id"), nullable=True)
    location_bin = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    sold_at = Column(DateTime(timezone=True), nullable=True)

    product = relationship("Product", backref="serial_numbers")
    batch = relationship("Batch", backref="serial_numbers")
    warehouse = relationship("Warehouse", backref="serial_numbers")
    order = relationship("Order", backref="serial_numbers")


class CycleCountStatus(str, enum.Enum):
    DRAFT = "draft"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class CycleCount(Base):
    __tablename__ = "cycle_counts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    count_number = Column(String(50), unique=True, nullable=False)
    warehouse_id = Column(UUID(as_uuid=True), ForeignKey("warehouses.id"), nullable=False)
    zone = Column(String(100), nullable=True)
    status = Column(SAEnum(CycleCountStatus, values_callable=lambda x: [e.value for e in x]), default=CycleCountStatus.DRAFT, nullable=False)
    scheduled_date = Column(Date, nullable=True)
    counted_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    notes = Column(Text, nullable=True)
    total_items = Column(Integer, default=0)
    counted_items = Column(Integer, default=0)
    total_variance = Column(Float, default=0.0)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    completed_at = Column(DateTime(timezone=True), nullable=True)

    warehouse = relationship("Warehouse", backref="cycle_counts")
    counter = relationship("User", backref="cycle_counts")


class CycleCountItem(Base):
    __tablename__ = "cycle_count_items"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    cycle_count_id = Column(UUID(as_uuid=True), ForeignKey("cycle_counts.id"), nullable=False, index=True)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id"), nullable=False)
    expected_quantity = Column(Float, default=0.0)
    counted_quantity = Column(Float, nullable=True)
    variance = Column(Float, default=0.0)
    notes = Column(Text, nullable=True)
    counted_at = Column(DateTime(timezone=True), nullable=True)

    cycle_count = relationship("CycleCount", backref="items")
    product = relationship("Product", backref="cycle_count_items")


class StockMovement(Base):
    __tablename__ = "stock_movements"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id"), nullable=False)
    warehouse_id = Column(UUID(as_uuid=True), ForeignKey("warehouses.id"), nullable=False)
    batch_id = Column(UUID(as_uuid=True), ForeignKey("batches.id"), nullable=True)
    movement_type = Column(SAEnum(MovementType, values_callable=lambda x: [e.value for e in x]), nullable=False)
    quantity = Column(Float, nullable=False)
    reference_type = Column(String(100), nullable=True)
    reference_id = Column(UUID(as_uuid=True), nullable=True)
    notes = Column(Text, nullable=True)
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
