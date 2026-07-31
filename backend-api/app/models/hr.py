import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, Date, Time, Float, Integer, Text, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship, backref
from sqlalchemy import ForeignKey
import enum

from app.core.database import Base


class EmploymentStatus(str, enum.Enum):
    ACTIVE = "active"
    TERMINATED = "terminated"
    RESIGNED = "resigned"
    SUSPENDED = "suspended"
    ON_LEAVE = "on_leave"


class EmploymentType(str, enum.Enum):
    PERMANENT = "permanent"
    PROBATION = "probation"
    CONTRACT = "contract"
    INTERN = "intern"


class SalaryType(str, enum.Enum):
    MONTHLY = "monthly"
    HOURLY = "hourly"
    CONTRACT = "contract"


class AttendanceStatus(str, enum.Enum):
    PRESENT = "present"
    ABSENT = "absent"
    LATE = "late"
    HALF_DAY = "half_day"
    WEEKEND = "weekend"
    HOLIDAY = "holiday"


class DeviceType(str, enum.Enum):
    BIOMETRIC = "biometric"
    RFID = "rfid"
    FACE_RECOGNITION = "face_recognition"
    MANUAL = "manual"
    PLUGIN = "plugin"


class LeaveStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    CANCELLED = "cancelled"


class PayslipStatus(str, enum.Enum):
    DRAFT = "draft"
    COMPUTED = "computed"
    PAID = "paid"


class HolidayType(str, enum.Enum):
    PUBLIC = "public"
    RELIGIOUS = "religious"
    SPECIAL = "special"
    COMPANY = "company"


class ComponentType(str, enum.Enum):
    EARNING = "earning"
    DEDUCTION = "deduction"


class Department(Base):
    __tablename__ = "hr_departments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    code = Column(String(50), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    parent_id = Column(UUID(as_uuid=True), ForeignKey("hr_departments.id"), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    children = relationship("Department", backref=backref("parent", remote_side=[id]), cascade="all, delete-orphan")
    designations = relationship("Designation", back_populates="department", cascade="all, delete-orphan")
    employees = relationship("Employee", back_populates="department", foreign_keys="Employee.department_id")


class Designation(Base):
    __tablename__ = "hr_designations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    code = Column(String(50), nullable=True, index=True)
    department_id = Column(UUID(as_uuid=True), ForeignKey("hr_departments.id"), nullable=False)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    department = relationship("Department", back_populates="designations")
    employees = relationship("Employee", back_populates="designation", foreign_keys="Employee.designation_id")


class Shift(Base):
    __tablename__ = "hr_shifts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    late_threshold_minutes = Column(Integer, default=15)
    early_leave_threshold_minutes = Column(Integer, default=15)
    is_flexible = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    employees = relationship("Employee", back_populates="shift")


class Holiday(Base):
    __tablename__ = "hr_holidays"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    date = Column(Date, nullable=False)
    year = Column(Integer, nullable=False, index=True)
    type = Column(SAEnum(HolidayType, values_callable=lambda x: [e.value for e in x]), default=HolidayType.PUBLIC)
    is_recurring_annual = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class AttendanceDevice(Base):
    __tablename__ = "hr_attendance_devices"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    device_type = Column(SAEnum(DeviceType, values_callable=lambda x: [e.value for e in x]), nullable=False, default=DeviceType.MANUAL)
    ip_address = Column(String(50), nullable=True)
    port = Column(Integer, nullable=True)
    serial_number = Column(String(100), nullable=True, unique=True)
    location = Column(String(255), nullable=True)
    model = Column(String(100), nullable=True)
    plugin_name = Column(String(100), nullable=True)
    plugin_config = Column(JSONB, nullable=True, default=dict)
    is_active = Column(Boolean, default=True)
    last_sync_at = Column(DateTime(timezone=True), nullable=True)
    last_sync_status = Column(String(50), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    attendance_records = relationship("Attendance", back_populates="device")


class Employee(Base):
    __tablename__ = "hr_employees"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_code = Column(String(50), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=False)
    phone = Column(String(20), nullable=False, index=True)
    email = Column(String(255), nullable=True, unique=True)
    date_of_birth = Column(Date, nullable=True)
    gender = Column(String(10), nullable=True)
    blood_group = Column(String(10), nullable=True)
    profile_image = Column(String(500), nullable=True)

    department_id = Column(UUID(as_uuid=True), ForeignKey("hr_departments.id"), nullable=True)
    designation_id = Column(UUID(as_uuid=True), ForeignKey("hr_designations.id"), nullable=True)
    shift_id = Column(UUID(as_uuid=True), ForeignKey("hr_shifts.id"), nullable=True)
    reporting_to = Column(UUID(as_uuid=True), ForeignKey("hr_employees.id"), nullable=True)

    employment_status = Column(SAEnum(EmploymentStatus, values_callable=lambda x: [e.value for e in x]), default=EmploymentStatus.ACTIVE)
    employment_type = Column(SAEnum(EmploymentType, values_callable=lambda x: [e.value for e in x]), default=EmploymentType.PERMANENT)
    salary_type = Column(SAEnum(SalaryType, values_callable=lambda x: [e.value for e in x]), default=SalaryType.MONTHLY)
    basic_salary = Column(Float, default=0.0)
    joining_date = Column(Date, nullable=True)
    confirmation_date = Column(Date, nullable=True)
    resignation_date = Column(Date, nullable=True)

    present_address = Column(Text, nullable=True)
    permanent_address = Column(Text, nullable=True)
    division = Column(String(100), nullable=True)
    district = Column(String(100), nullable=True)

    emergency_contact_name = Column(String(255), nullable=True)
    emergency_contact_phone = Column(String(20), nullable=True)
    emergency_contact_relation = Column(String(50), nullable=True)

    bank_name = Column(String(255), nullable=True)
    bank_account_name = Column(String(255), nullable=True)
    bank_account_number = Column(String(100), nullable=True)
    bkash_number = Column(String(20), nullable=True)
    nagad_number = Column(String(20), nullable=True)

    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    department = relationship("Department", back_populates="employees", foreign_keys=[department_id])
    designation = relationship("Designation", back_populates="employees", foreign_keys=[designation_id])
    shift = relationship("Shift", back_populates="employees")
    reports_to = relationship("Employee", backref="subordinates", remote_side=[id])

    attendance_records = relationship("Attendance", back_populates="employee", cascade="all, delete-orphan")
    leave_applications = relationship("LeaveApplication", back_populates="employee", cascade="all, delete-orphan")
    payslips = relationship("Payslip", back_populates="employee", cascade="all, delete-orphan")


class Attendance(Base):
    __tablename__ = "hr_attendance"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id = Column(UUID(as_uuid=True), ForeignKey("hr_employees.id"), nullable=False, index=True)
    date = Column(Date, nullable=False, index=True)
    clock_in = Column(DateTime(timezone=True), nullable=True)
    clock_out = Column(DateTime(timezone=True), nullable=True)
    status = Column(SAEnum(AttendanceStatus, values_callable=lambda x: [e.value for e in x]), default=AttendanceStatus.PRESENT)
    shift_id = Column(UUID(as_uuid=True), ForeignKey("hr_shifts.id"), nullable=True)
    device_id = Column(UUID(as_uuid=True), ForeignKey("hr_attendance_devices.id"), nullable=True)
    device_type = Column(String(50), nullable=True)
    verified_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    notes = Column(Text, nullable=True)
    overtime_minutes = Column(Integer, default=0)
    is_manual_entry = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    employee = relationship("Employee", back_populates="attendance_records")
    shift = relationship("Shift")
    device = relationship("AttendanceDevice", back_populates="attendance_records")


class LeaveType(Base):
    __tablename__ = "hr_leave_types"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    code = Column(String(50), unique=True, nullable=False, index=True)
    days_per_year = Column(Integer, nullable=False, default=0)
    is_paid = Column(Boolean, default=True)
    is_carry_forward = Column(Boolean, default=False)
    max_consecutive_days = Column(Integer, nullable=True)
    gender_specific = Column(String(10), nullable=True)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    applications = relationship("LeaveApplication", back_populates="leave_type")


class LeaveApplication(Base):
    __tablename__ = "hr_leave_applications"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id = Column(UUID(as_uuid=True), ForeignKey("hr_employees.id"), nullable=False, index=True)
    leave_type_id = Column(UUID(as_uuid=True), ForeignKey("hr_leave_types.id"), nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    total_days = Column(Integer, nullable=False)
    reason = Column(Text, nullable=True)
    status = Column(SAEnum(LeaveStatus, values_callable=lambda x: [e.value for e in x]), default=LeaveStatus.PENDING)
    approved_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    approved_at = Column(DateTime(timezone=True), nullable=True)
    rejection_reason = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    employee = relationship("Employee", back_populates="leave_applications")
    leave_type = relationship("LeaveType", back_populates="applications")


class SalaryComponent(Base):
    __tablename__ = "hr_salary_components"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    code = Column(String(50), unique=True, nullable=False, index=True)
    type = Column(SAEnum(ComponentType, values_callable=lambda x: [e.value for e in x]), nullable=False)
    is_taxable = Column(Boolean, default=False)
    is_fixed = Column(Boolean, default=True)
    default_amount = Column(Float, default=0.0)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    structure_lines = relationship("SalaryStructureLine", back_populates="component")


class SalaryStructure(Base):
    __tablename__ = "hr_salary_structures"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    employee_id = Column(UUID(as_uuid=True), ForeignKey("hr_employees.id"), nullable=True)
    effective_from = Column(Date, nullable=True)
    effective_to = Column(Date, nullable=True)
    total_earnings = Column(Float, default=0.0)
    total_deductions = Column(Float, default=0.0)
    net_salary = Column(Float, default=0.0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    employee = relationship("Employee")
    lines = relationship("SalaryStructureLine", back_populates="structure", cascade="all, delete-orphan")
    payslips = relationship("Payslip", back_populates="salary_structure")


class SalaryStructureLine(Base):
    __tablename__ = "hr_salary_structure_lines"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    salary_structure_id = Column(UUID(as_uuid=True), ForeignKey("hr_salary_structures.id"), nullable=False)
    component_id = Column(UUID(as_uuid=True), ForeignKey("hr_salary_components.id"), nullable=False)
    amount = Column(Float, nullable=False, default=0.0)

    structure = relationship("SalaryStructure", back_populates="lines")
    component = relationship("SalaryComponent", back_populates="structure_lines")


class Payslip(Base):
    __tablename__ = "hr_payslips"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id = Column(UUID(as_uuid=True), ForeignKey("hr_employees.id"), nullable=False, index=True)
    salary_structure_id = Column(UUID(as_uuid=True), ForeignKey("hr_salary_structures.id"), nullable=True)
    month = Column(Integer, nullable=False)
    year = Column(Integer, nullable=False)
    earnings = Column(JSONB, nullable=True, default=dict)
    deductions = Column(JSONB, nullable=True, default=dict)
    gross_pay = Column(Float, default=0.0)
    total_deductions = Column(Float, default=0.0)
    net_pay = Column(Float, default=0.0)
    status = Column(SAEnum(PayslipStatus, values_callable=lambda x: [e.value for e in x]), default=PayslipStatus.DRAFT)
    paid_at = Column(DateTime(timezone=True), nullable=True)
    payment_method = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    employee = relationship("Employee", back_populates="payslips")
    salary_structure = relationship("SalaryStructure", back_populates="payslips")
