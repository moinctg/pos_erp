import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, Date, Float, Integer, Text, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy import ForeignKey
import enum

from app.core.database import Base


class MembershipStatus(str, enum.Enum):
    PENDING = "pending"
    ACTIVE = "active"
    SUSPENDED = "suspended"
    TERMINATED = "terminated"


class Member(Base):
    __tablename__ = "members"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    member_id = Column(String(20), unique=True, nullable=False, index=True)
    membership_number = Column(String(20), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=False)
    phone = Column(String(20), unique=True, nullable=False, index=True)
    alt_phone = Column(String(20), nullable=True)
    email = Column(String(255), nullable=True)
    nid_number = Column(String(50), unique=True, nullable=True)
    date_of_birth = Column(Date, nullable=True)
    gender = Column(String(10), nullable=True)
    marital_status = Column(String(20), nullable=True)
    blood_group = Column(String(10), nullable=True)
    occupation = Column(String(255), nullable=True)
    employer_name = Column(String(255), nullable=True)
    monthly_income = Column(Float, nullable=True)
    present_address = Column(Text, nullable=True)
    permanent_address = Column(Text, nullable=True)
    division = Column(String(100), nullable=True)
    district = Column(String(100), nullable=True)
    upazila = Column(String(100), nullable=True)
    postal_code = Column(String(20), nullable=True)
    profile_image = Column(String(500), nullable=True)

    nominee_name = Column(String(255), nullable=True)
    nominee_phone = Column(String(20), nullable=True)
    nominee_relation = Column(String(50), nullable=True)
    nominee_nid = Column(String(50), nullable=True)

    referral_by = Column(UUID(as_uuid=True), ForeignKey("members.id"), nullable=True)
    referred_count = Column(Integer, default=0)
    referral_code = Column(String(20), unique=True, nullable=True, index=True)
    auto_renewal_enabled = Column(Boolean, default=False)

    bank_name = Column(String(255), nullable=True)
    bank_account_name = Column(String(255), nullable=True)
    bank_account_number = Column(String(100), nullable=True)
    bkash_number = Column(String(20), nullable=True)
    nagad_number = Column(String(20), nullable=True)

    status = Column(SAEnum(MembershipStatus, values_callable=lambda x: [e.value for e in x]), default=MembershipStatus.PENDING)
    credit_limit = Column(Float, default=0.0)
    credit_balance = Column(Float, default=0.0)
    monthly_contribution = Column(Float, default=0.0)
    total_contribution = Column(Float, default=0.0)
    loyalty_points = Column(Integer, default=0)
    total_purchases = Column(Float, default=0.0)
    purchase_count = Column(Integer, default=0)
    last_purchase_date = Column(DateTime(timezone=True), nullable=True)
    approved_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    approved_at = Column(DateTime(timezone=True), nullable=True)
    join_date = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    family_members = relationship("MemberFamily", back_populates="member", cascade="all, delete-orphan")
    contributions = relationship("MemberContribution", back_populates="member", cascade="all, delete-orphan")
    member_card = relationship("MemberCard", back_populates="member", uselist=False, cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="member")
    shipping_addresses = relationship("ShippingAddress", back_populates="member", cascade="all, delete-orphan")


class MemberFamily(Base):
    __tablename__ = "member_family"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    member_id = Column(UUID(as_uuid=True), ForeignKey("members.id"), nullable=False)
    name = Column(String(255), nullable=False)
    relation = Column(String(50), nullable=False)
    age = Column(Integer, nullable=True)
    occupation = Column(String(255), nullable=True)
    phone = Column(String(20), nullable=True)

    member = relationship("Member", back_populates="family_members")


class MemberContribution(Base):
    __tablename__ = "member_contributions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    member_id = Column(UUID(as_uuid=True), ForeignKey("members.id"), nullable=False)
    amount = Column(Float, nullable=False)
    payment_method = Column(String(50), nullable=False)
    transaction_id = Column(String(100), nullable=True)
    month = Column(Integer, nullable=False)
    year = Column(Integer, nullable=False)
    paid_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    notes = Column(Text, nullable=True)

    member = relationship("Member", back_populates="contributions")


class MemberPointsLog(Base):
    __tablename__ = "member_points_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    member_id = Column(UUID(as_uuid=True), ForeignKey("members.id"), nullable=False, index=True)
    points = Column(Integer, nullable=False)
    type = Column(String(20), nullable=False)
    reason = Column(String(500), nullable=False)
    reference_id = Column(String(100), nullable=True)
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    member = relationship("Member", backref="points_logs")


class MemberCreditLog(Base):
    __tablename__ = "member_credit_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    member_id = Column(UUID(as_uuid=True), ForeignKey("members.id"), nullable=False, index=True)
    previous_limit = Column(Float, nullable=True)
    new_limit = Column(Float, nullable=False)
    previous_balance = Column(Float, nullable=True)
    new_balance = Column(Float, nullable=True)
    reason = Column(String(500), nullable=False)
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    member = relationship("Member", backref="credit_logs")


class MemberCard(Base):
    __tablename__ = "member_cards"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    member_id = Column(UUID(as_uuid=True), ForeignKey("members.id"), nullable=False)
    card_number = Column(String(50), unique=True, nullable=False)
    qr_code_data = Column(Text, nullable=True)
    qr_code_image = Column(String(500), nullable=True)
    issued_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    expires_at = Column(Date, nullable=True)
    is_active = Column(Boolean, default=True)

    member = relationship("Member", back_populates="member_card")
