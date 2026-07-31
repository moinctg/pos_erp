from pydantic import BaseModel, field_serializer
from typing import Optional
from datetime import datetime, date
from uuid import UUID


# ─── List Response Helpers ───

class ListResponse(BaseModel):
    items: list
    total: int
    page: Optional[int] = None
    size: Optional[int] = None


# ─── Department ───

class DepartmentCreate(BaseModel):
    name: str
    code: str
    description: Optional[str] = None
    parent_id: Optional[str] = None
    is_active: bool = True


class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    description: Optional[str] = None
    parent_id: Optional[str] = None
    is_active: Optional[bool] = None


class DepartmentChildResponse(BaseModel):
    id: UUID
    name: str
    code: str
    is_active: bool


class DepartmentResponse(BaseModel):
    id: UUID
    name: str
    code: str
    description: Optional[str]
    parent_id: Optional[UUID]
    is_active: bool
    children: list[DepartmentChildResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DepartmentListResponse(BaseModel):
    items: list[DepartmentResponse]
    total: int


# ─── Designation ───

class DesignationCreate(BaseModel):
    name: str
    code: Optional[str] = None
    department_id: str
    description: Optional[str] = None


class DesignationUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    department_id: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


class DesignationResponse(BaseModel):
    id: UUID
    name: str
    code: Optional[str]
    department_id: UUID
    department_name: str = ""
    description: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DesignationListResponse(BaseModel):
    items: list[DesignationResponse]
    total: int


# ─── Shift ───

class ShiftCreate(BaseModel):
    name: str
    start_time: str
    end_time: str
    late_threshold_minutes: int = 15
    early_leave_threshold_minutes: int = 15
    is_flexible: bool = False
    is_active: bool = True


class ShiftUpdate(BaseModel):
    name: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    late_threshold_minutes: Optional[int] = None
    early_leave_threshold_minutes: Optional[int] = None
    is_flexible: Optional[bool] = None
    is_active: Optional[bool] = None


class ShiftResponse(BaseModel):
    id: UUID
    name: str
    start_time: str
    end_time: str
    late_threshold_minutes: int
    early_leave_threshold_minutes: int
    is_flexible: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

    @field_serializer("start_time", "end_time")
    def _ser_time(self, v):
        return str(v) if v else None


class ShiftListResponse(BaseModel):
    items: list[ShiftResponse]
    total: int


# ─── Holiday ───

class HolidayCreate(BaseModel):
    name: str
    date: str
    year: int
    type: str = "public"
    is_recurring_annual: bool = False


class HolidayResponse(BaseModel):
    id: UUID
    name: str
    date: date
    year: int
    type: str
    is_recurring_annual: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class HolidayListResponse(BaseModel):
    items: list[HolidayResponse]
    total: int


# ─── Attendance Device ───

class AttendanceDeviceCreate(BaseModel):
    name: str
    device_type: str = "manual"
    ip_address: Optional[str] = None
    port: Optional[int] = None
    serial_number: Optional[str] = None
    location: Optional[str] = None
    model: Optional[str] = None
    plugin_name: Optional[str] = None
    plugin_config: Optional[dict] = None
    is_active: bool = True


class AttendanceDeviceUpdate(BaseModel):
    name: Optional[str] = None
    device_type: Optional[str] = None
    ip_address: Optional[str] = None
    port: Optional[int] = None
    serial_number: Optional[str] = None
    location: Optional[str] = None
    model: Optional[str] = None
    plugin_name: Optional[str] = None
    plugin_config: Optional[dict] = None
    is_active: Optional[bool] = None


class AttendanceDeviceResponse(BaseModel):
    id: UUID
    name: str
    device_type: str
    ip_address: Optional[str]
    port: Optional[int]
    serial_number: Optional[str]
    location: Optional[str]
    model: Optional[str]
    plugin_name: Optional[str]
    plugin_config: Optional[dict]
    is_active: bool
    last_sync_at: Optional[datetime]
    last_sync_status: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AttendanceDeviceListResponse(BaseModel):
    items: list[AttendanceDeviceResponse]
    total: int


# ─── Employee ───

class EmployeeCreate(BaseModel):
    employee_code: str
    full_name: str
    phone: str
    email: Optional[str] = None
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    profile_image: Optional[str] = None
    department_id: Optional[str] = None
    designation_id: Optional[str] = None
    shift_id: Optional[str] = None
    reporting_to: Optional[str] = None
    employment_status: str = "active"
    employment_type: str = "permanent"
    salary_type: str = "monthly"
    basic_salary: float = 0
    joining_date: Optional[str] = None
    confirmation_date: Optional[str] = None
    present_address: Optional[str] = None
    permanent_address: Optional[str] = None
    division: Optional[str] = None
    district: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    emergency_contact_relation: Optional[str] = None
    bank_name: Optional[str] = None
    bank_account_name: Optional[str] = None
    bank_account_number: Optional[str] = None
    bkash_number: Optional[str] = None
    nagad_number: Optional[str] = None


class EmployeeUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    profile_image: Optional[str] = None
    department_id: Optional[str] = None
    designation_id: Optional[str] = None
    shift_id: Optional[str] = None
    reporting_to: Optional[str] = None
    employment_status: Optional[str] = None
    employment_type: Optional[str] = None
    salary_type: Optional[str] = None
    basic_salary: Optional[float] = None
    joining_date: Optional[str] = None
    confirmation_date: Optional[str] = None
    present_address: Optional[str] = None
    permanent_address: Optional[str] = None
    division: Optional[str] = None
    district: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    emergency_contact_relation: Optional[str] = None
    bank_name: Optional[str] = None
    bank_account_name: Optional[str] = None
    bank_account_number: Optional[str] = None
    bkash_number: Optional[str] = None
    nagad_number: Optional[str] = None


class EmployeeResponse(BaseModel):
    id: UUID
    employee_code: str
    full_name: str
    phone: str
    email: Optional[str]
    date_of_birth: Optional[date]
    gender: Optional[str]
    blood_group: Optional[str]
    profile_image: Optional[str]
    department_id: Optional[UUID]
    department_name: str = ""
    designation_id: Optional[UUID]
    designation_name: str = ""
    shift_id: Optional[UUID]
    shift_name: str = ""
    reporting_to: Optional[UUID]
    employment_status: str = "active"
    employment_type: str = "permanent"
    salary_type: str = "monthly"
    basic_salary: float = 0
    joining_date: Optional[date]
    confirmation_date: Optional[date]
    resignation_date: Optional[date]
    present_address: Optional[str]
    permanent_address: Optional[str]
    division: Optional[str]
    district: Optional[str]
    emergency_contact_name: Optional[str]
    emergency_contact_phone: Optional[str]
    emergency_contact_relation: Optional[str]
    bank_name: Optional[str]
    bank_account_name: Optional[str]
    bank_account_number: Optional[str]
    bkash_number: Optional[str]
    nagad_number: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class EmployeeListResponse(BaseModel):
    items: list[EmployeeResponse]
    total: int
    page: int
    size: int


# ─── Attendance ───

class AttendanceCreate(BaseModel):
    employee_id: str
    date: str
    clock_in: Optional[str] = None
    clock_out: Optional[str] = None
    status: str = "present"
    shift_id: Optional[str] = None
    device_id: Optional[str] = None
    notes: Optional[str] = None
    overtime_minutes: int = 0
    is_manual_entry: bool = False


class AttendanceUpdate(BaseModel):
    clock_in: Optional[str] = None
    clock_out: Optional[str] = None
    status: Optional[str] = None
    shift_id: Optional[str] = None
    device_id: Optional[str] = None
    notes: Optional[str] = None
    overtime_minutes: Optional[int] = None
    is_manual_entry: Optional[bool] = None


class AttendanceResponse(BaseModel):
    id: UUID
    employee_id: UUID
    employee_name: str = ""
    employee_code: str = ""
    date: date
    clock_in: Optional[datetime]
    clock_out: Optional[datetime]
    status: str = "present"
    shift_id: Optional[UUID]
    shift_name: str = ""
    device_id: Optional[UUID]
    device_name: str = ""
    notes: Optional[str]
    overtime_minutes: int = 0
    is_manual_entry: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AttendanceListResponse(BaseModel):
    items: list[AttendanceResponse]
    total: int
    page: int
    size: int


class AttendanceBulkRecord(BaseModel):
    employee_id: str
    date: str
    clock_in: Optional[str] = None
    clock_out: Optional[str] = None
    status: str = "present"
    shift_id: Optional[str] = None
    device_id: Optional[str] = None
    notes: Optional[str] = None
    overtime_minutes: int = 0
    is_manual_entry: bool = True


class AttendanceBulkCreate(BaseModel):
    records: list[AttendanceBulkRecord]


class AttendanceSummary(BaseModel):
    total_employees: int
    present: int = 0
    absent: int = 0
    late: int = 0
    half_day: int = 0
    on_leave: int = 0


# ─── Leave Type ───

class LeaveTypeCreate(BaseModel):
    name: str
    code: str
    days_per_year: int = 0
    is_paid: bool = True
    is_carry_forward: bool = False
    max_consecutive_days: Optional[int] = None
    gender_specific: Optional[str] = None
    description: Optional[str] = None


class LeaveTypeUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    days_per_year: Optional[int] = None
    is_paid: Optional[bool] = None
    is_carry_forward: Optional[bool] = None
    max_consecutive_days: Optional[int] = None
    gender_specific: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


class LeaveTypeResponse(BaseModel):
    id: UUID
    name: str
    code: str
    days_per_year: int
    is_paid: bool
    is_carry_forward: bool
    max_consecutive_days: Optional[int]
    gender_specific: Optional[str]
    description: Optional[str]
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class LeaveTypeListResponse(BaseModel):
    items: list[LeaveTypeResponse]
    total: int


# ─── Leave Application ───

class LeaveApplicationCreate(BaseModel):
    employee_id: str
    leave_type_id: str
    start_date: str
    end_date: str
    reason: Optional[str] = None


class LeaveApplicationUpdate(BaseModel):
    status: Optional[str] = None
    rejection_reason: Optional[str] = None


class LeaveApplicationResponse(BaseModel):
    id: UUID
    employee_id: UUID
    employee_name: str = ""
    employee_code: str = ""
    leave_type_id: UUID
    leave_type_name: str = ""
    start_date: date
    end_date: date
    total_days: int
    reason: Optional[str]
    status: str = "pending"
    approved_by: Optional[UUID]
    approved_at: Optional[datetime]
    rejection_reason: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class LeaveApplicationListResponse(BaseModel):
    items: list[LeaveApplicationResponse]
    total: int
    page: int
    size: int


# ─── Salary Component ───

class SalaryComponentCreate(BaseModel):
    name: str
    code: str
    type: str = "earning"
    is_taxable: bool = False
    is_fixed: bool = True
    default_amount: float = 0
    description: Optional[str] = None


class SalaryComponentUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    type: Optional[str] = None
    is_taxable: Optional[bool] = None
    is_fixed: Optional[bool] = None
    default_amount: Optional[float] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


class SalaryComponentResponse(BaseModel):
    id: UUID
    name: str
    code: str
    type: str
    is_taxable: bool
    is_fixed: bool
    default_amount: float
    description: Optional[str]
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class SalaryComponentListResponse(BaseModel):
    items: list[SalaryComponentResponse]
    total: int


# ─── Salary Structure ───

class SalaryStructureLineCreate(BaseModel):
    component_id: str
    amount: float


class SalaryStructureCreate(BaseModel):
    name: str
    employee_id: Optional[str] = None
    effective_from: Optional[str] = None
    effective_to: Optional[str] = None
    lines: list[SalaryStructureLineCreate] = []


class SalaryStructureUpdate(BaseModel):
    name: Optional[str] = None
    effective_from: Optional[str] = None
    effective_to: Optional[str] = None
    is_active: Optional[bool] = None
    lines: Optional[list[SalaryStructureLineCreate]] = None


class SalaryStructureLineResponse(BaseModel):
    id: UUID
    component_id: UUID
    component_name: str = ""
    component_type: str = ""
    amount: float

    model_config = {"from_attributes": True}


class SalaryStructureResponse(BaseModel):
    id: UUID
    name: str
    employee_id: Optional[UUID]
    employee_name: str = ""
    effective_from: Optional[date]
    effective_to: Optional[date]
    total_earnings: float
    total_deductions: float
    net_salary: float
    is_active: bool
    lines: list[SalaryStructureLineResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class SalaryStructureListResponse(BaseModel):
    items: list[SalaryStructureResponse]
    total: int


# ─── Payslip ───

class PayslipGenerateRequest(BaseModel):
    month: int
    year: int
    employee_ids: Optional[list[str]] = None


class PayslipUpdate(BaseModel):
    status: Optional[str] = None
    payment_method: Optional[str] = None
    paid_at: Optional[str] = None
    notes: Optional[str] = None


class PayslipResponse(BaseModel):
    id: UUID
    employee_id: UUID
    employee_name: str = ""
    employee_code: str = ""
    salary_structure_id: Optional[UUID]
    structure_name: str = ""
    month: int
    year: int
    earnings: Optional[dict]
    deductions: Optional[dict]
    gross_pay: float
    total_deductions: float
    net_pay: float
    status: str = "draft"
    paid_at: Optional[datetime]
    payment_method: Optional[str]
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class PayslipListResponse(BaseModel):
    items: list[PayslipResponse]
    total: int
    page: int
    size: int


# ─── Dashboard ───

class HRDashboardResponse(BaseModel):
    total_employees: int
    active_employees: int
    departments: int
    today_present: int
    today_absent: int
    today_late: int
    pending_leaves: int
    pending_payslips: int
