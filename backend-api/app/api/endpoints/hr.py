from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, and_
from sqlalchemy.orm import selectinload
from datetime import datetime, date, timezone, time

from app.core.database import get_db
from app.core.deps import require_permission
from app.models.user import User
from app.models.hr import (
    Department, Designation, Shift, Holiday, AttendanceDevice,
    Employee, EmploymentStatus,
    Attendance,
    LeaveType, LeaveApplication, LeaveStatus,
    SalaryComponent, ComponentType,
    SalaryStructure, SalaryStructureLine,
    Payslip, PayslipStatus,
)
from app.schemas.hr import (
    DepartmentCreate, DepartmentUpdate, DepartmentResponse, DepartmentListResponse,
    DesignationCreate, DesignationUpdate, DesignationResponse, DesignationListResponse,
    ShiftCreate, ShiftUpdate, ShiftResponse, ShiftListResponse,
    HolidayCreate, HolidayResponse, HolidayListResponse,
    AttendanceDeviceCreate, AttendanceDeviceUpdate, AttendanceDeviceResponse, AttendanceDeviceListResponse,
    EmployeeCreate, EmployeeUpdate, EmployeeResponse, EmployeeListResponse,
    AttendanceCreate, AttendanceUpdate, AttendanceResponse, AttendanceListResponse,
    AttendanceBulkCreate, AttendanceSummary,
    LeaveTypeCreate, LeaveTypeUpdate, LeaveTypeResponse, LeaveTypeListResponse,
    LeaveApplicationCreate, LeaveApplicationUpdate, LeaveApplicationResponse, LeaveApplicationListResponse,
    SalaryComponentCreate, SalaryComponentUpdate, SalaryComponentResponse, SalaryComponentListResponse,
    SalaryStructureCreate, SalaryStructureUpdate, SalaryStructureResponse, SalaryStructureListResponse,
    SalaryStructureLineResponse,
    PayslipUpdate, PayslipResponse, PayslipListResponse, PayslipGenerateRequest,
    HRDashboardResponse,
)

router = APIRouter(prefix="/hr", tags=["HR"])


# ──────────────────────────────────────────────
# Helper
# ──────────────────────────────────────────────

def _parse_date(d: str | None) -> date | None:
    if not d:
        return None
    try:
        return datetime.strptime(d, "%Y-%m-%d").date()
    except ValueError:
        return None


def _parse_datetime(d: str | None) -> datetime | None:
    if not d:
        return None
    try:
        return datetime.fromisoformat(d)
    except ValueError:
        return None


def _parse_time(t: str | None):
    if not t:
        return None
    try:
        parts = t.split(":")
        return time(int(parts[0]), int(parts[1]) if len(parts) > 1 else 0)
    except (ValueError, IndexError):
        return None


# ──────────────────────────────────────────────
# HR Dashboard
# ──────────────────────────────────────────────

@router.get("/dashboard", response_model=HRDashboardResponse)
async def hr_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    today = date.today()

    total = (await db.execute(select(func.count(Employee.id)))).scalar() or 0
    active = (await db.execute(select(func.count(Employee.id)).where(Employee.employment_status == EmploymentStatus.ACTIVE))).scalar() or 0
    depts = (await db.execute(select(func.count(Department.id)).where(Department.is_active == True))).scalar() or 0

    today_att = await db.execute(
        select(Attendance.status, func.count(Attendance.id))
        .where(Attendance.date == today)
        .group_by(Attendance.status)
    )
    att_map = {row[0].value if hasattr(row[0], 'value') else row[0]: row[1] for row in today_att.fetchall()}
    present = att_map.get("present", 0)
    absent = att_map.get("absent", 0)
    late = att_map.get("late", 0)

    pending_leaves = (await db.execute(
        select(func.count(LeaveApplication.id)).where(LeaveApplication.status == LeaveStatus.PENDING)
    )).scalar() or 0

    pending_payslips = (await db.execute(
        select(func.count(Payslip.id)).where(Payslip.status == PayslipStatus.DRAFT)
    )).scalar() or 0

    return HRDashboardResponse(
        total_employees=total, active_employees=active, departments=depts,
        today_present=present, today_absent=absent, today_late=late,
        pending_leaves=pending_leaves, pending_payslips=pending_payslips,
    )


# ──────────────────────────────────────────────
# Departments CRUD
# ──────────────────────────────────────────────

@router.get("/departments", response_model=DepartmentListResponse)
async def list_departments(
    search: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    q = select(Department).options(selectinload(Department.children)).order_by(Department.name)
    if search:
        q = q.where(Department.name.ilike(f"%{search}%"))
    result = await db.execute(q)
    items = result.scalars().all()
    return DepartmentListResponse(items=items, total=len(items))


@router.get("/departments/{dept_id}", response_model=DepartmentResponse)
async def get_department(
    dept_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    result = await db.execute(
        select(Department).options(selectinload(Department.children)).where(Department.id == dept_id)
    )
    dept = result.scalar_one_or_none()
    if not dept:
        raise HTTPException(404, "Department not found")
    return dept


@router.post("/departments", response_model=DepartmentResponse, status_code=201)
async def create_department(
    data: DepartmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    existing = await db.execute(select(Department).where(Department.code == data.code))
    if existing.scalar_one_or_none():
        raise HTTPException(400, "Department code already exists")

    dept = Department(name=data.name, code=data.code, description=data.description, is_active=data.is_active)
    if data.parent_id:
        dept.parent_id = data.parent_id
    db.add(dept)
    await db.flush()
    result = await db.execute(
        select(Department).options(selectinload(Department.children)).where(Department.id == dept.id)
    )
    dept = result.scalar_one()
    return dept


@router.put("/departments/{dept_id}", response_model=DepartmentResponse)
async def update_department(
    dept_id: str,
    data: DepartmentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    result = await db.execute(select(Department).where(Department.id == dept_id))
    dept = result.scalar_one_or_none()
    if not dept:
        raise HTTPException(404, "Department not found")
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(dept, key, val)
    await db.flush()
    result = await db.execute(
        select(Department).options(selectinload(Department.children)).where(Department.id == dept.id)
    )
    dept = result.scalar_one()
    return dept


@router.delete("/departments/{dept_id}")
async def delete_department(
    dept_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:delete")),
):
    result = await db.execute(select(Department).where(Department.id == dept_id))
    dept = result.scalar_one_or_none()
    if not dept:
        raise HTTPException(404, "Department not found")
    emp_count = (await db.execute(select(func.count(Employee.id)).where(Employee.department_id == dept_id))).scalar() or 0
    if emp_count > 0:
        raise HTTPException(400, f"Cannot delete: {emp_count} employee(s) belong to this department")
    await db.delete(dept)
    await db.flush()
    return {"message": "Department deleted"}


# ──────────────────────────────────────────────
# Designations CRUD
# ──────────────────────────────────────────────

@router.get("/designations", response_model=DesignationListResponse)
async def list_designations(
    department_id: str = Query(None),
    search: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    q = select(Designation).options(selectinload(Designation.department)).order_by(Designation.name)
    if department_id:
        q = q.where(Designation.department_id == department_id)
    if search:
        q = q.where(Designation.name.ilike(f"%{search}%"))
    result = await db.execute(q)
    items = result.scalars().all()
    resp = []
    for d in items:
        resp.append(DesignationResponse(
            id=d.id, name=d.name, code=d.code, department_id=d.department_id,
            department_name=d.department.name if d.department else "",
            description=d.description, is_active=d.is_active,
            created_at=d.created_at, updated_at=d.updated_at,
        ))
    return DesignationListResponse(items=resp, total=len(resp))


@router.post("/designations", response_model=DesignationResponse, status_code=201)
async def create_designation(
    data: DesignationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    dept = await db.execute(select(Department).where(Department.id == data.department_id))
    if not dept.scalar_one_or_none():
        raise HTTPException(400, "Department not found")

    desig = Designation(name=data.name, code=data.code, department_id=data.department_id, description=data.description)
    db.add(desig)
    await db.flush()
    await db.refresh(desig)
    return desig


@router.put("/designations/{desig_id}", response_model=DesignationResponse)
async def update_designation(
    desig_id: str,
    data: DesignationUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    result = await db.execute(select(Designation).where(Designation.id == desig_id))
    desig = result.scalar_one_or_none()
    if not desig:
        raise HTTPException(404, "Designation not found")
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(desig, key, val)
    await db.flush()
    await db.refresh(desig)
    return desig


@router.delete("/designations/{desig_id}")
async def delete_designation(
    desig_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:delete")),
):
    result = await db.execute(select(Designation).where(Designation.id == desig_id))
    desig = result.scalar_one_or_none()
    if not desig:
        raise HTTPException(404, "Designation not found")
    emp_count = (await db.execute(select(func.count(Employee.id)).where(Employee.designation_id == desig_id))).scalar() or 0
    if emp_count > 0:
        raise HTTPException(400, f"Cannot delete: {emp_count} employee(s) have this designation")
    await db.delete(desig)
    await db.flush()
    return {"message": "Designation deleted"}


# ──────────────────────────────────────────────
# Shifts CRUD
# ──────────────────────────────────────────────

@router.get("/shifts", response_model=ShiftListResponse)
async def list_shifts(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    result = await db.execute(select(Shift).order_by(Shift.name))
    items = result.scalars().all()
    return ShiftListResponse(items=items, total=len(items))


@router.post("/shifts", response_model=ShiftResponse, status_code=201)
async def create_shift(
    data: ShiftCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    st = _parse_time(data.start_time)
    et = _parse_time(data.end_time)
    if not st or not et:
        raise HTTPException(400, "Invalid time format. Use HH:MM")
    shift = Shift(
        name=data.name, start_time=st, end_time=et,
        late_threshold_minutes=data.late_threshold_minutes,
        early_leave_threshold_minutes=data.early_leave_threshold_minutes,
        is_flexible=data.is_flexible, is_active=data.is_active,
    )
    db.add(shift)
    await db.flush()
    await db.refresh(shift)
    return shift


@router.put("/shifts/{shift_id}", response_model=ShiftResponse)
async def update_shift(
    shift_id: str,
    data: ShiftUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    result = await db.execute(select(Shift).where(Shift.id == shift_id))
    shift = result.scalar_one_or_none()
    if not shift:
        raise HTTPException(404, "Shift not found")
    update_data = data.model_dump(exclude_unset=True)
    if "start_time" in update_data:
        update_data["start_time"] = _parse_time(data.start_time)
    if "end_time" in update_data:
        update_data["end_time"] = _parse_time(data.end_time)
    for key, val in update_data.items():
        setattr(shift, key, val)
    await db.flush()
    await db.refresh(shift)
    return shift


@router.delete("/shifts/{shift_id}")
async def delete_shift(
    shift_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:delete")),
):
    result = await db.execute(select(Shift).where(Shift.id == shift_id))
    shift = result.scalar_one_or_none()
    if not shift:
        raise HTTPException(404, "Shift not found")
    await db.delete(shift)
    await db.flush()
    return {"message": "Shift deleted"}


# ──────────────────────────────────────────────
# Holidays CRUD
# ──────────────────────────────────────────────

@router.get("/holidays", response_model=HolidayListResponse)
async def list_holidays(
    year: int = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    q = select(Holiday).order_by(Holiday.date)
    if year:
        q = q.where(Holiday.year == year)
    else:
        q = q.where(Holiday.year == datetime.now().year)
    result = await db.execute(q)
    items = result.scalars().all()
    return HolidayListResponse(items=items, total=len(items))


@router.post("/holidays", response_model=HolidayResponse, status_code=201)
async def create_holiday(
    data: HolidayCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    holiday_date = _parse_date(data.date)
    if not holiday_date:
        raise HTTPException(400, "Invalid date format. Use YYYY-MM-DD")
    holiday = Holiday(name=data.name, date=holiday_date, year=data.year, type=data.type, is_recurring_annual=data.is_recurring_annual)
    db.add(holiday)
    await db.flush()
    await db.refresh(holiday)
    return holiday


@router.delete("/holidays/{holiday_id}")
async def delete_holiday(
    holiday_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:delete")),
):
    result = await db.execute(select(Holiday).where(Holiday.id == holiday_id))
    holiday = result.scalar_one_or_none()
    if not holiday:
        raise HTTPException(404, "Holiday not found")
    await db.delete(holiday)
    await db.flush()
    return {"message": "Holiday deleted"}


# ──────────────────────────────────────────────
# Attendance Devices CRUD
# ──────────────────────────────────────────────

@router.get("/attendance-devices", response_model=AttendanceDeviceListResponse)
async def list_attendance_devices(
    device_type: str = Query(None),
    is_active: bool = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    q = select(AttendanceDevice).order_by(AttendanceDevice.name)
    if device_type:
        q = q.where(AttendanceDevice.device_type == device_type)
    if is_active is not None:
        q = q.where(AttendanceDevice.is_active == is_active)
    result = await db.execute(q)
    items = result.scalars().all()
    return AttendanceDeviceListResponse(items=items, total=len(items))


@router.post("/attendance-devices", response_model=AttendanceDeviceResponse, status_code=201)
async def create_attendance_device(
    data: AttendanceDeviceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    if data.serial_number:
        existing = await db.execute(select(AttendanceDevice).where(AttendanceDevice.serial_number == data.serial_number))
        if existing.scalar_one_or_none():
            raise HTTPException(400, "Device with this serial number already exists")

    dev = AttendanceDevice(
        name=data.name, device_type=data.device_type,
        ip_address=data.ip_address, port=data.port,
        serial_number=data.serial_number, location=data.location,
        model=data.model, plugin_name=data.plugin_name,
        plugin_config=data.plugin_config, is_active=data.is_active,
    )
    db.add(dev)
    await db.flush()
    await db.refresh(dev)
    return dev


@router.put("/attendance-devices/{dev_id}", response_model=AttendanceDeviceResponse)
async def update_attendance_device(
    dev_id: str,
    data: AttendanceDeviceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    result = await db.execute(select(AttendanceDevice).where(AttendanceDevice.id == dev_id))
    dev = result.scalar_one_or_none()
    if not dev:
        raise HTTPException(404, "Device not found")
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(dev, key, val)
    await db.flush()
    await db.refresh(dev)
    return dev


@router.delete("/attendance-devices/{dev_id}")
async def delete_attendance_device(
    dev_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:delete")),
):
    result = await db.execute(select(AttendanceDevice).where(AttendanceDevice.id == dev_id))
    dev = result.scalar_one_or_none()
    if not dev:
        raise HTTPException(404, "Device not found")
    await db.delete(dev)
    await db.flush()
    return {"message": "Device deleted"}


@router.post("/attendance-devices/{dev_id}/sync")
async def sync_attendance_device(
    dev_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    result = await db.execute(select(AttendanceDevice).where(AttendanceDevice.id == dev_id))
    dev = result.scalar_one_or_none()
    if not dev:
        raise HTTPException(404, "Device not found")

    dev.last_sync_at = datetime.now(timezone.utc)
    dev.last_sync_status = "synced"
    await db.flush()
    return {"message": "Device synced", "device": dev.name, "sync_at": str(dev.last_sync_at)}


# ──────────────────────────────────────────────
# Employees CRUD
# ──────────────────────────────────────────────

@router.get("/employees", response_model=EmployeeListResponse)
async def list_employees(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    search: str = Query(None),
    department_id: str = Query(None),
    status: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    q = select(Employee).options(
        selectinload(Employee.department), selectinload(Employee.designation), selectinload(Employee.shift),
    )
    if search:
        q = q.where(or_(
            Employee.full_name.ilike(f"%{search}%"),
            Employee.employee_code.ilike(f"%{search}%"),
            Employee.phone.ilike(f"%{search}%"),
            Employee.email.ilike(f"%{search}%"),
        ))
    if department_id:
        q = q.where(Employee.department_id == department_id)
    if status:
        q = q.where(Employee.employment_status == status)

    total_q = select(func.count(Employee.id))
    if search or department_id or status:
        conds = []
        if search:
            conds.append(or_(
                Employee.full_name.ilike(f"%{search}%"),
                Employee.employee_code.ilike(f"%{search}%"),
                Employee.phone.ilike(f"%{search}%"),
            ))
        if department_id:
            conds.append(Employee.department_id == department_id)
        if status:
            conds.append(Employee.employment_status == status)
        total_q = total_q.where(and_(*conds) if len(conds) > 1 else conds[0])

    total = (await db.execute(total_q)).scalar() or 0
    q = q.order_by(Employee.full_name).offset((page - 1) * size).limit(size)
    result = await db.execute(q)
    items = result.scalars().all()

    resp = []
    for e in items:
        resp.append(EmployeeResponse(
            id=e.id, employee_code=e.employee_code, full_name=e.full_name,
            phone=e.phone, email=e.email, date_of_birth=e.date_of_birth,
            gender=e.gender, blood_group=e.blood_group, profile_image=e.profile_image,
            department_id=e.department_id, department_name=e.department.name if e.department else "",
            designation_id=e.designation_id, designation_name=e.designation.name if e.designation else "",
            shift_id=e.shift_id, shift_name=e.shift.name if e.shift else "",
            reporting_to=e.reporting_to,
            employment_status=e.employment_status.value if e.employment_status else "active",
            employment_type=e.employment_type.value if e.employment_type else "permanent",
            salary_type=e.salary_type.value if e.salary_type else "monthly",
            basic_salary=e.basic_salary or 0,
            joining_date=e.joining_date, confirmation_date=e.confirmation_date,
            resignation_date=e.resignation_date,
            present_address=e.present_address, permanent_address=e.permanent_address,
            division=e.division, district=e.district,
            emergency_contact_name=e.emergency_contact_name,
            emergency_contact_phone=e.emergency_contact_phone,
            emergency_contact_relation=e.emergency_contact_relation,
            bank_name=e.bank_name, bank_account_name=e.bank_account_name,
            bank_account_number=e.bank_account_number, bkash_number=e.bkash_number,
            nagad_number=e.nagad_number,
            is_active=e.is_active, created_at=e.created_at, updated_at=e.updated_at,
        ))
    return EmployeeListResponse(items=resp, total=total, page=page, size=size)


@router.get("/employees/{emp_id}", response_model=EmployeeResponse)
async def get_employee(
    emp_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    result = await db.execute(
        select(Employee).options(
            selectinload(Employee.department), selectinload(Employee.designation), selectinload(Employee.shift),
        ).where(Employee.id == emp_id)
    )
    e = result.scalar_one_or_none()
    if not e:
        raise HTTPException(404, "Employee not found")
    return EmployeeResponse(
        id=e.id, employee_code=e.employee_code, full_name=e.full_name,
        phone=e.phone, email=e.email, date_of_birth=e.date_of_birth,
        gender=e.gender, blood_group=e.blood_group, profile_image=e.profile_image,
        department_id=e.department_id, department_name=e.department.name if e.department else "",
        designation_id=e.designation_id, designation_name=e.designation.name if e.designation else "",
        shift_id=e.shift_id, shift_name=e.shift.name if e.shift else "",
        reporting_to=e.reporting_to,
        employment_status=e.employment_status.value if e.employment_status else "active",
        employment_type=e.employment_type.value if e.employment_type else "permanent",
        salary_type=e.salary_type.value if e.salary_type else "monthly",
        basic_salary=e.basic_salary or 0,
        joining_date=e.joining_date, confirmation_date=e.confirmation_date,
        resignation_date=e.resignation_date,
        present_address=e.present_address, permanent_address=e.permanent_address,
        division=e.division, district=e.district,
        emergency_contact_name=e.emergency_contact_name,
        emergency_contact_phone=e.emergency_contact_phone,
        emergency_contact_relation=e.emergency_contact_relation,
        bank_name=e.bank_name, bank_account_name=e.bank_account_name,
        bank_account_number=e.bank_account_number, bkash_number=e.bkash_number,
        nagad_number=e.nagad_number,
        is_active=e.is_active, created_at=e.created_at, updated_at=e.updated_at,
    )


@router.post("/employees", response_model=EmployeeResponse, status_code=201)
async def create_employee(
    data: EmployeeCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    existing = await db.execute(
        select(Employee).where(
            (Employee.employee_code == data.employee_code) |
            (Employee.phone == data.phone)
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(400, "Employee code or phone already exists")

    if data.email:
        email_exists = await db.execute(select(Employee).where(Employee.email == data.email))
        if email_exists.scalar_one_or_none():
            raise HTTPException(400, "Email already in use")

    emp = Employee(
        employee_code=data.employee_code, full_name=data.full_name, phone=data.phone,
        email=data.email, date_of_birth=_parse_date(data.date_of_birth),
        gender=data.gender, blood_group=data.blood_group,
        department_id=data.department_id, designation_id=data.designation_id,
        shift_id=data.shift_id, reporting_to=data.reporting_to,
        employment_status=data.employment_status, employment_type=data.employment_type,
        salary_type=data.salary_type, basic_salary=data.basic_salary or 0,
        joining_date=_parse_date(data.joining_date),
        confirmation_date=_parse_date(data.confirmation_date),
        present_address=data.present_address, permanent_address=data.permanent_address,
        division=data.division, district=data.district,
        emergency_contact_name=data.emergency_contact_name,
        emergency_contact_phone=data.emergency_contact_phone,
        emergency_contact_relation=data.emergency_contact_relation,
        bank_name=data.bank_name, bank_account_name=data.bank_account_name,
        bank_account_number=data.bank_account_number,
        bkash_number=data.bkash_number, nagad_number=data.nagad_number,
        profile_image=data.profile_image,
    )
    db.add(emp)
    await db.flush()
    await db.refresh(emp)

    # Reload with relations
    result = await db.execute(
        select(Employee).options(
            selectinload(Employee.department), selectinload(Employee.designation), selectinload(Employee.shift),
        ).where(Employee.id == emp.id)
    )
    e = result.scalar_one()
    return EmployeeResponse(
        id=e.id, employee_code=e.employee_code, full_name=e.full_name,
        phone=e.phone, email=e.email, date_of_birth=e.date_of_birth,
        gender=e.gender, blood_group=e.blood_group, profile_image=e.profile_image,
        department_id=e.department_id, department_name=e.department.name if e.department else "",
        designation_id=e.designation_id, designation_name=e.designation.name if e.designation else "",
        shift_id=e.shift_id, shift_name=e.shift.name if e.shift else "",
        reporting_to=e.reporting_to,
        employment_status=e.employment_status.value if e.employment_status else "active",
        employment_type=e.employment_type.value if e.employment_type else "permanent",
        salary_type=e.salary_type.value if e.salary_type else "monthly",
        basic_salary=e.basic_salary or 0,
        joining_date=e.joining_date, confirmation_date=e.confirmation_date,
        resignation_date=e.resignation_date,
        present_address=e.present_address, permanent_address=e.permanent_address,
        division=e.division, district=e.district,
        emergency_contact_name=e.emergency_contact_name,
        emergency_contact_phone=e.emergency_contact_phone,
        emergency_contact_relation=e.emergency_contact_relation,
        bank_name=e.bank_name, bank_account_name=e.bank_account_name,
        bank_account_number=e.bank_account_number, bkash_number=e.bkash_number,
        nagad_number=e.nagad_number,
        is_active=e.is_active, created_at=e.created_at, updated_at=e.updated_at,
    )


@router.put("/employees/{emp_id}", response_model=EmployeeResponse)
async def update_employee(
    emp_id: str,
    data: EmployeeUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    result = await db.execute(select(Employee).where(Employee.id == emp_id))
    emp = result.scalar_one_or_none()
    if not emp:
        raise HTTPException(404, "Employee not found")

    update_data = data.model_dump(exclude_unset=True)
    if "date_of_birth" in update_data:
        update_data["date_of_birth"] = _parse_date(data.date_of_birth)
    if "joining_date" in update_data:
        update_data["joining_date"] = _parse_date(data.joining_date)
    if "confirmation_date" in update_data:
        update_data["confirmation_date"] = _parse_date(data.confirmation_date)

    for key, val in update_data.items():
        setattr(emp, key, val)

    await db.flush()
    await db.refresh(emp)

    result = await db.execute(
        select(Employee).options(
            selectinload(Employee.department), selectinload(Employee.designation), selectinload(Employee.shift),
        ).where(Employee.id == emp.id)
    )
    e = result.scalar_one()
    return EmployeeResponse(
        id=e.id, employee_code=e.employee_code, full_name=e.full_name,
        phone=e.phone, email=e.email, date_of_birth=e.date_of_birth,
        gender=e.gender, blood_group=e.blood_group, profile_image=e.profile_image,
        department_id=e.department_id, department_name=e.department.name if e.department else "",
        designation_id=e.designation_id, designation_name=e.designation.name if e.designation else "",
        shift_id=e.shift_id, shift_name=e.shift.name if e.shift else "",
        reporting_to=e.reporting_to,
        employment_status=e.employment_status.value if e.employment_status else "active",
        employment_type=e.employment_type.value if e.employment_type else "permanent",
        salary_type=e.salary_type.value if e.salary_type else "monthly",
        basic_salary=e.basic_salary or 0,
        joining_date=e.joining_date, confirmation_date=e.confirmation_date,
        resignation_date=e.resignation_date,
        present_address=e.present_address, permanent_address=e.permanent_address,
        division=e.division, district=e.district,
        emergency_contact_name=e.emergency_contact_name,
        emergency_contact_phone=e.emergency_contact_phone,
        emergency_contact_relation=e.emergency_contact_relation,
        bank_name=e.bank_name, bank_account_name=e.bank_account_name,
        bank_account_number=e.bank_account_number, bkash_number=e.bkash_number,
        nagad_number=e.nagad_number,
        is_active=e.is_active, created_at=e.created_at, updated_at=e.updated_at,
    )


@router.delete("/employees/{emp_id}")
async def delete_employee(
    emp_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:delete")),
):
    result = await db.execute(select(Employee).where(Employee.id == emp_id))
    emp = result.scalar_one_or_none()
    if not emp:
        raise HTTPException(404, "Employee not found")
    await db.delete(emp)
    await db.flush()
    return {"message": "Employee deleted"}


# ──────────────────────────────────────────────
# Attendance
# ──────────────────────────────────────────────

@router.get("/attendance", response_model=AttendanceListResponse)
async def list_attendance(
    date_str: str = Query(None, alias="date"),
    employee_id: str = Query(None),
    department_id: str = Query(None),
    status: str = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    q = select(Attendance).options(
        selectinload(Attendance.employee), selectinload(Attendance.shift), selectinload(Attendance.device),
    )
    if date_str:
        att_date = _parse_date(date_str)
        if att_date:
            q = q.where(Attendance.date == att_date)
    else:
        q = q.where(Attendance.date == date.today())
    if employee_id:
        q = q.where(Attendance.employee_id == employee_id)
    if department_id:
        q = q.join(Employee).where(Employee.department_id == department_id)
    if status:
        q = q.where(Attendance.status == status)

    total_q = select(func.count(Attendance.id))
    if date_str or employee_id or department_id or status:
        conds = []
        if date_str and att_date:
            conds.append(Attendance.date == att_date)
        if employee_id:
            conds.append(Attendance.employee_id == employee_id)
        if department_id:
            conds.append(Attendance.employee_id == Employee.id)
            total_q = total_q.where(Employee.department_id == department_id)
        if status:
            conds.append(Attendance.status == status)
        if conds:
            total_q = total_q.where(and_(*conds) if len(conds) > 1 else conds[0])

    total = (await db.execute(total_q)).scalar() or 0
    q = q.order_by(Attendance.created_at.desc()).offset((page - 1) * size).limit(size)
    result = await db.execute(q)
    items = result.scalars().all()

    resp = []
    for a in items:
        resp.append(AttendanceResponse(
            id=a.id, employee_id=a.employee_id,
            employee_name=a.employee.full_name if a.employee else "",
            employee_code=a.employee.employee_code if a.employee else "",
            date=a.date, clock_in=a.clock_in, clock_out=a.clock_out,
            status=a.status.value if a.status else "present",
            shift_id=a.shift_id, shift_name=a.shift.name if a.shift else "",
            device_id=a.device_id, device_name=a.device.name if a.device else "",
            notes=a.notes, overtime_minutes=a.overtime_minutes or 0,
            is_manual_entry=a.is_manual_entry, created_at=a.created_at, updated_at=a.updated_at,
        ))
    return AttendanceListResponse(items=resp, total=total, page=page, size=size)


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
async def mark_attendance(
    data: AttendanceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    emp_result = await db.execute(select(Employee).where(Employee.id == data.employee_id))
    if not emp_result.scalar_one_or_none():
        raise HTTPException(404, "Employee not found")

    att_date = _parse_date(data.date)
    if not att_date:
        raise HTTPException(400, "Invalid date")

    existing = await db.execute(
        select(Attendance).where(
            Attendance.employee_id == data.employee_id,
            Attendance.date == att_date,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(400, "Attendance already marked for this date. Use PUT to update.")

    att = Attendance(
        employee_id=data.employee_id, date=att_date,
        clock_in=_parse_datetime(data.clock_in) if data.clock_in else None,
        clock_out=_parse_datetime(data.clock_out) if data.clock_out else None,
        status=data.status, shift_id=data.shift_id,
        device_id=data.device_id, notes=data.notes,
        overtime_minutes=data.overtime_minutes or 0,
        is_manual_entry=data.is_manual_entry,
        verified_by=current_user.id if data.is_manual_entry else None,
    )
    db.add(att)
    await db.flush()
    await db.refresh(att)

    result = await db.execute(
        select(Attendance).options(
            selectinload(Attendance.employee), selectinload(Attendance.shift), selectinload(Attendance.device),
        ).where(Attendance.id == att.id)
    )
    a = result.scalar_one()
    return AttendanceResponse(
        id=a.id, employee_id=a.employee_id,
        employee_name=a.employee.full_name if a.employee else "",
        employee_code=a.employee.employee_code if a.employee else "",
        date=a.date, clock_in=a.clock_in, clock_out=a.clock_out,
        status=a.status.value if a.status else "present",
        shift_id=a.shift_id, shift_name=a.shift.name if a.shift else "",
        device_id=a.device_id, device_name=a.device.name if a.device else "",
        notes=a.notes, overtime_minutes=a.overtime_minutes or 0,
        is_manual_entry=a.is_manual_entry, created_at=a.created_at, updated_at=a.updated_at,
    )


@router.post("/attendance/bulk", status_code=201)
async def bulk_mark_attendance(
    data: AttendanceBulkCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    created = 0
    errors = []
    for rec in data.records:
        try:
            att_date = _parse_date(rec.date)
            if not att_date:
                errors.append({"employee_id": rec.employee_id, "error": "Invalid date"})
                continue
            att = Attendance(
                employee_id=rec.employee_id, date=att_date,
                clock_in=_parse_datetime(rec.clock_in) if rec.clock_in else None,
                clock_out=_parse_datetime(rec.clock_out) if rec.clock_out else None,
                status=rec.status, shift_id=rec.shift_id,
                device_id=rec.device_id, notes=rec.notes,
                overtime_minutes=rec.overtime_minutes or 0,
                is_manual_entry=rec.is_manual_entry,
                verified_by=current_user.id,
            )
            db.add(att)
            created += 1
        except Exception as e:
            errors.append({"employee_id": rec.employee_id, "error": str(e)})
    await db.flush()
    return {"created": created, "errors": errors}


@router.put("/attendance/{att_id}", response_model=AttendanceResponse)
async def update_attendance(
    att_id: str,
    data: AttendanceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    result = await db.execute(
        select(Attendance).options(
            selectinload(Attendance.employee), selectinload(Attendance.shift), selectinload(Attendance.device),
        ).where(Attendance.id == att_id)
    )
    att = result.scalar_one_or_none()
    if not att:
        raise HTTPException(404, "Attendance record not found")

    update_data = data.model_dump(exclude_unset=True)
    if "clock_in" in update_data:
        update_data["clock_in"] = _parse_datetime(data.clock_in) if data.clock_in else None
    if "clock_out" in update_data:
        update_data["clock_out"] = _parse_datetime(data.clock_out) if data.clock_out else None
    if "is_manual_entry" in update_data and data.is_manual_entry:
        update_data["verified_by"] = current_user.id

    for key, val in update_data.items():
        setattr(att, key, val)
    await db.flush()

    # Reload
    result = await db.execute(
        select(Attendance).options(
            selectinload(Attendance.employee), selectinload(Attendance.shift), selectinload(Attendance.device),
        ).where(Attendance.id == att_id)
    )
    a = result.scalar_one()
    return AttendanceResponse(
        id=a.id, employee_id=a.employee_id,
        employee_name=a.employee.full_name if a.employee else "",
        employee_code=a.employee.employee_code if a.employee else "",
        date=a.date, clock_in=a.clock_in, clock_out=a.clock_out,
        status=a.status.value if a.status else "present",
        shift_id=a.shift_id, shift_name=a.shift.name if a.shift else "",
        device_id=a.device_id, device_name=a.device.name if a.device else "",
        notes=a.notes, overtime_minutes=a.overtime_minutes or 0,
        is_manual_entry=a.is_manual_entry, created_at=a.created_at, updated_at=a.updated_at,
    )


@router.get("/attendance/summary", response_model=AttendanceSummary)
async def attendance_summary(
    date_str: str = Query(None, alias="date"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    att_date = _parse_date(date_str) if date_str else date.today()

    total = (await db.execute(
        select(func.count(Employee.id)).where(Employee.employment_status == EmploymentStatus.ACTIVE)
    )).scalar() or 0

    statuses = await db.execute(
        select(Attendance.status, func.count(Attendance.id))
        .where(Attendance.date == att_date)
        .group_by(Attendance.status)
    )
    counts = {"present": 0, "absent": 0, "late": 0, "half_day": 0}
    for row in statuses.fetchall():
        s = row[0].value if hasattr(row[0], 'value') else row[0]
        counts[s] = row[1]

    return AttendanceSummary(
        total_employees=total, **counts,
        on_leave=max(0, total - sum(counts.values())),
    )


# ──────────────────────────────────────────────
# Leave Types CRUD
# ──────────────────────────────────────────────

@router.get("/leave-types", response_model=LeaveTypeListResponse)
async def list_leave_types(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    result = await db.execute(select(LeaveType).order_by(LeaveType.name))
    items = result.scalars().all()
    return LeaveTypeListResponse(items=items, total=len(items))


@router.post("/leave-types", response_model=LeaveTypeResponse, status_code=201)
async def create_leave_type(
    data: LeaveTypeCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    existing = await db.execute(select(LeaveType).where(LeaveType.code == data.code))
    if existing.scalar_one_or_none():
        raise HTTPException(400, "Leave type code already exists")
    lt = LeaveType(**data.model_dump())
    db.add(lt)
    await db.flush()
    await db.refresh(lt)
    return lt


@router.put("/leave-types/{lt_id}", response_model=LeaveTypeResponse)
async def update_leave_type(
    lt_id: str,
    data: LeaveTypeUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    result = await db.execute(select(LeaveType).where(LeaveType.id == lt_id))
    lt = result.scalar_one_or_none()
    if not lt:
        raise HTTPException(404, "Leave type not found")
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(lt, key, val)
    await db.flush()
    await db.refresh(lt)
    return lt


@router.delete("/leave-types/{lt_id}")
async def delete_leave_type(
    lt_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:delete")),
):
    result = await db.execute(select(LeaveType).where(LeaveType.id == lt_id))
    lt = result.scalar_one_or_none()
    if not lt:
        raise HTTPException(404, "Leave type not found")
    await db.delete(lt)
    await db.flush()
    return {"message": "Leave type deleted"}


# ──────────────────────────────────────────────
# Leave Applications
# ──────────────────────────────────────────────

@router.get("/leave-applications", response_model=LeaveApplicationListResponse)
async def list_leave_applications(
    status: str = Query(None),
    employee_id: str = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    q = select(LeaveApplication).options(
        selectinload(LeaveApplication.employee), selectinload(LeaveApplication.leave_type),
    )
    if status:
        q = q.where(LeaveApplication.status == status)
    if employee_id:
        q = q.where(LeaveApplication.employee_id == employee_id)

    total_q = select(func.count(LeaveApplication.id))
    if status:
        total_q = total_q.where(LeaveApplication.status == status)
    if employee_id:
        total_q = total_q.where(LeaveApplication.employee_id == employee_id)

    total = (await db.execute(total_q)).scalar() or 0
    q = q.order_by(LeaveApplication.created_at.desc()).offset((page - 1) * size).limit(size)
    result = await db.execute(q)
    items = result.scalars().all()

    resp = []
    for l in items:
        resp.append(LeaveApplicationResponse(
            id=l.id, employee_id=l.employee_id,
            employee_name=l.employee.full_name if l.employee else "",
            employee_code=l.employee.employee_code if l.employee else "",
            leave_type_id=l.leave_type_id,
            leave_type_name=l.leave_type.name if l.leave_type else "",
            start_date=l.start_date, end_date=l.end_date, total_days=l.total_days,
            reason=l.reason, status=l.status.value if l.status else "pending",
            approved_by=l.approved_by, approved_at=l.approved_at,
            rejection_reason=l.rejection_reason,
            created_at=l.created_at, updated_at=l.updated_at,
        ))
    return LeaveApplicationListResponse(items=resp, total=total, page=page, size=size)


@router.post("/leave-applications", response_model=LeaveApplicationResponse, status_code=201)
async def create_leave_application(
    data: LeaveApplicationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    emp = await db.execute(select(Employee).where(Employee.id == data.employee_id))
    if not emp.scalar_one_or_none():
        raise HTTPException(404, "Employee not found")

    lt = await db.execute(select(LeaveType).where(LeaveType.id == data.leave_type_id))
    lt_obj = lt.scalar_one_or_none()
    if not lt_obj:
        raise HTTPException(404, "Leave type not found")

    start = _parse_date(data.start_date)
    end = _parse_date(data.end_date)
    if not start or not end:
        raise HTTPException(400, "Invalid dates")
    if end < start:
        raise HTTPException(400, "End date must be after start date")
    if end < date.today():
        raise HTTPException(400, "Cannot apply for past dates")

    total_days = (end - start).days + 1

    if lt_obj.max_consecutive_days and total_days > lt_obj.max_consecutive_days:
        raise HTTPException(400, f"Max consecutive days for {lt_obj.name} is {lt_obj.max_consecutive_days}")

    # Check overlap
    overlap = await db.execute(
        select(func.count(LeaveApplication.id)).where(
            LeaveApplication.employee_id == data.employee_id,
            LeaveApplication.status.in_([LeaveStatus.PENDING, LeaveStatus.APPROVED]),
            LeaveApplication.start_date <= end,
            LeaveApplication.end_date >= start,
        )
    )
    if overlap.scalar() > 0:
        raise HTTPException(400, "Overlapping leave application exists")

    app = LeaveApplication(
        employee_id=data.employee_id, leave_type_id=data.leave_type_id,
        start_date=start, end_date=end, total_days=total_days,
        reason=data.reason,
    )
    db.add(app)
    await db.flush()
    await db.refresh(app)

    result = await db.execute(
        select(LeaveApplication).options(
            selectinload(LeaveApplication.employee), selectinload(LeaveApplication.leave_type),
        ).where(LeaveApplication.id == app.id)
    )
    l = result.scalar_one()
    return LeaveApplicationResponse(
        id=l.id, employee_id=l.employee_id,
        employee_name=l.employee.full_name if l.employee else "",
        employee_code=l.employee.employee_code if l.employee else "",
        leave_type_id=l.leave_type_id,
        leave_type_name=l.leave_type.name if l.leave_type else "",
        start_date=l.start_date, end_date=l.end_date, total_days=l.total_days,
        reason=l.reason, status=l.status.value if l.status else "pending",
        approved_by=l.approved_by, approved_at=l.approved_at,
        rejection_reason=l.rejection_reason,
        created_at=l.created_at, updated_at=l.updated_at,
    )


@router.put("/leave-applications/{app_id}", response_model=LeaveApplicationResponse)
async def update_leave_application(
    app_id: str,
    data: LeaveApplicationUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    result = await db.execute(
        select(LeaveApplication).options(
            selectinload(LeaveApplication.employee), selectinload(LeaveApplication.leave_type),
        ).where(LeaveApplication.id == app_id)
    )
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(404, "Leave application not found")

    if data.status:
        app.status = data.status
        if data.status in ("approved", "rejected"):
            app.approved_by = current_user.id
            app.approved_at = datetime.now(timezone.utc)
    if data.rejection_reason:
        app.rejection_reason = data.rejection_reason

    await db.flush()
    await db.refresh(app)

    result = await db.execute(
        select(LeaveApplication).options(
            selectinload(LeaveApplication.employee), selectinload(LeaveApplication.leave_type),
        ).where(LeaveApplication.id == app.id)
    )
    l = result.scalar_one()
    return LeaveApplicationResponse(
        id=l.id, employee_id=l.employee_id,
        employee_name=l.employee.full_name if l.employee else "",
        employee_code=l.employee.employee_code if l.employee else "",
        leave_type_id=l.leave_type_id,
        leave_type_name=l.leave_type.name if l.leave_type else "",
        start_date=l.start_date, end_date=l.end_date, total_days=l.total_days,
        reason=l.reason, status=l.status.value if l.status else "pending",
        approved_by=l.approved_by, approved_at=l.approved_at,
        rejection_reason=l.rejection_reason,
        created_at=l.created_at, updated_at=l.updated_at,
    )


@router.delete("/leave-applications/{app_id}")
async def delete_leave_application(
    app_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:delete")),
):
    result = await db.execute(select(LeaveApplication).where(LeaveApplication.id == app_id))
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(404, "Leave application not found")
    await db.delete(app)
    await db.flush()
    return {"message": "Leave application deleted"}


# ──────────────────────────────────────────────
# Salary Components
# ──────────────────────────────────────────────

@router.get("/salary-components", response_model=SalaryComponentListResponse)
async def list_salary_components(
    type: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    q = select(SalaryComponent).order_by(SalaryComponent.name)
    if type:
        q = q.where(SalaryComponent.type == type)
    result = await db.execute(q)
    items = result.scalars().all()
    return SalaryComponentListResponse(items=items, total=len(items))


@router.post("/salary-components", response_model=SalaryComponentResponse, status_code=201)
async def create_salary_component(
    data: SalaryComponentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    existing = await db.execute(select(SalaryComponent).where(SalaryComponent.code == data.code))
    if existing.scalar_one_or_none():
        raise HTTPException(400, "Component code already exists")
    comp = SalaryComponent(**data.model_dump())
    db.add(comp)
    await db.flush()
    await db.refresh(comp)
    return comp


@router.put("/salary-components/{comp_id}", response_model=SalaryComponentResponse)
async def update_salary_component(
    comp_id: str,
    data: SalaryComponentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    result = await db.execute(select(SalaryComponent).where(SalaryComponent.id == comp_id))
    comp = result.scalar_one_or_none()
    if not comp:
        raise HTTPException(404, "Salary component not found")
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(comp, key, val)
    await db.flush()
    await db.refresh(comp)
    return comp


# ──────────────────────────────────────────────
# Salary Structures
# ──────────────────────────────────────────────

@router.get("/salary-structures", response_model=SalaryStructureListResponse)
async def list_salary_structures(
    employee_id: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    q = select(SalaryStructure).options(
        selectinload(SalaryStructure.lines), selectinload(SalaryStructure.employee),
    ).order_by(SalaryStructure.created_at.desc())
    if employee_id:
        q = q.where(SalaryStructure.employee_id == employee_id)
    result = await db.execute(q)
    items = result.scalars().all()
    resp = []
    for s in items:
        lines = []
        for line in s.lines:
            comp = await db.execute(select(SalaryComponent).where(SalaryComponent.id == line.component_id))
            comp_obj = comp.scalar_one_or_none()
            lines.append(SalaryStructureLineResponse(
                id=line.id, component_id=line.component_id,
                component_name=comp_obj.name if comp_obj else "",
                component_type=comp_obj.type.value if comp_obj and comp_obj.type else "",
                amount=line.amount,
            ))
        resp.append(SalaryStructureResponse(
            id=s.id, name=s.name, employee_id=s.employee_id,
            employee_name=s.employee.full_name if s.employee else "",
            effective_from=s.effective_from, effective_to=s.effective_to,
            total_earnings=s.total_earnings, total_deductions=s.total_deductions,
            net_salary=s.net_salary, is_active=s.is_active,
            lines=lines, created_at=s.created_at, updated_at=s.updated_at,
        ))
    return SalaryStructureListResponse(items=resp, total=len(resp))


@router.post("/salary-structures", response_model=SalaryStructureResponse, status_code=201)
async def create_salary_structure(
    data: SalaryStructureCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    if data.employee_id:
        emp = await db.execute(select(Employee).where(Employee.id == data.employee_id))
        if not emp.scalar_one_or_none():
            raise HTTPException(404, "Employee not found")

    structure = SalaryStructure(
        name=data.name, employee_id=data.employee_id,
        effective_from=_parse_date(data.effective_from) if data.effective_from else None,
        effective_to=_parse_date(data.effective_to) if data.effective_to else None,
    )
    db.add(structure)
    await db.flush()

    total_earnings = 0
    total_deductions = 0
    for line_data in data.lines:
        comp = await db.execute(select(SalaryComponent).where(SalaryComponent.id == line_data.component_id))
        comp_obj = comp.scalar_one_or_none()
        if not comp_obj:
            continue
        line = SalaryStructureLine(
            salary_structure_id=structure.id,
            component_id=line_data.component_id,
            amount=line_data.amount,
        )
        db.add(line)
        if comp_obj.type == ComponentType.EARNING:
            total_earnings += line_data.amount
        else:
            total_deductions += line_data.amount

    structure.total_earnings = total_earnings
    structure.total_deductions = total_deductions
    structure.net_salary = total_earnings - total_deductions
    await db.flush()

    # Reload
    result = await db.execute(
        select(SalaryStructure).options(
            selectinload(SalaryStructure.lines), selectinload(SalaryStructure.employee),
        ).where(SalaryStructure.id == structure.id)
    )
    s = result.scalar_one()
    lines = []
    for line in s.lines:
        comp = await db.execute(select(SalaryComponent).where(SalaryComponent.id == line.component_id))
        comp_obj = comp.scalar_one_or_none()
        lines.append(SalaryStructureLineResponse(
            id=line.id, component_id=line.component_id,
            component_name=comp_obj.name if comp_obj else "",
            component_type=comp_obj.type.value if comp_obj and comp_obj.type else "",
            amount=line.amount,
        ))
    return SalaryStructureResponse(
        id=s.id, name=s.name, employee_id=s.employee_id,
        employee_name=s.employee.full_name if s.employee else "",
        effective_from=s.effective_from, effective_to=s.effective_to,
        total_earnings=s.total_earnings, total_deductions=s.total_deductions,
        net_salary=s.net_salary, is_active=s.is_active,
        lines=lines, created_at=s.created_at, updated_at=s.updated_at,
    )


@router.put("/salary-structures/{struct_id}", response_model=SalaryStructureResponse)
async def update_salary_structure(
    struct_id: str,
    data: SalaryStructureUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    result = await db.execute(
        select(SalaryStructure).options(selectinload(SalaryStructure.lines)).where(SalaryStructure.id == struct_id)
    )
    s = result.scalar_one_or_none()
    if not s:
        raise HTTPException(404, "Salary structure not found")

    if data.name is not None:
        s.name = data.name
    if data.effective_from:
        s.effective_from = _parse_date(data.effective_from)
    if data.effective_to:
        s.effective_to = _parse_date(data.effective_to)
    if data.is_active is not None:
        s.is_active = data.is_active

    if data.lines is not None:
        # Remove old lines
        for old_line in s.lines:
            await db.delete(old_line)
        await db.flush()

        total_earnings = 0
        total_deductions = 0
        for line_data in data.lines:
            comp = await db.execute(select(SalaryComponent).where(SalaryComponent.id == line_data.component_id))
            comp_obj = comp.scalar_one_or_none()
            if not comp_obj:
                continue
            line = SalaryStructureLine(
                salary_structure_id=s.id,
                component_id=line_data.component_id,
                amount=line_data.amount,
            )
            db.add(line)
            if comp_obj.type == ComponentType.EARNING:
                total_earnings += line_data.amount
            else:
                total_deductions += line_data.amount
        s.total_earnings = total_earnings
        s.total_deductions = total_deductions
        s.net_salary = total_earnings - total_deductions

    await db.flush()

    result = await db.execute(
        select(SalaryStructure).options(
            selectinload(SalaryStructure.lines), selectinload(SalaryStructure.employee),
        ).where(SalaryStructure.id == struct_id)
    )
    s = result.scalar_one()
    lines = []
    for line in s.lines:
        comp = await db.execute(select(SalaryComponent).where(SalaryComponent.id == line.component_id))
        comp_obj = comp.scalar_one_or_none()
        lines.append(SalaryStructureLineResponse(
            id=line.id, component_id=line.component_id,
            component_name=comp_obj.name if comp_obj else "",
            component_type=comp_obj.type.value if comp_obj and comp_obj.type else "",
            amount=line.amount,
        ))
    return SalaryStructureResponse(
        id=s.id, name=s.name, employee_id=s.employee_id,
        employee_name=s.employee.full_name if s.employee else "",
        effective_from=s.effective_from, effective_to=s.effective_to,
        total_earnings=s.total_earnings, total_deductions=s.total_deductions,
        net_salary=s.net_salary, is_active=s.is_active,
        lines=lines, created_at=s.created_at, updated_at=s.updated_at,
    )


@router.delete("/salary-structures/{struct_id}")
async def delete_salary_structure(
    struct_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:delete")),
):
    result = await db.execute(select(SalaryStructure).where(SalaryStructure.id == struct_id))
    s = result.scalar_one_or_none()
    if not s:
        raise HTTPException(404, "Salary structure not found")
    await db.delete(s)
    await db.flush()
    return {"message": "Salary structure deleted"}


# ──────────────────────────────────────────────
# Payslips
# ──────────────────────────────────────────────

@router.get("/payslips", response_model=PayslipListResponse)
async def list_payslips(
    employee_id: str = Query(None),
    month: int = Query(None),
    year: int = Query(None),
    status: str = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    q = select(Payslip).options(
        selectinload(Payslip.employee), selectinload(Payslip.salary_structure),
    )
    if employee_id:
        q = q.where(Payslip.employee_id == employee_id)
    if month:
        q = q.where(Payslip.month == month)
    if year:
        q = q.where(Payslip.year == year)
    if status:
        q = q.where(Payslip.status == status)

    total_q = select(func.count(Payslip.id))
    if employee_id:
        total_q = total_q.where(Payslip.employee_id == employee_id)
    if month:
        total_q = total_q.where(Payslip.month == month)
    if year:
        total_q = total_q.where(Payslip.year == year)
    if status:
        total_q = total_q.where(Payslip.status == status)

    total = (await db.execute(total_q)).scalar() or 0
    q = q.order_by(Payslip.year.desc(), Payslip.month.desc()).offset((page - 1) * size).limit(size)
    result = await db.execute(q)
    items = result.scalars().all()

    resp = []
    for p in items:
        resp.append(PayslipResponse(
            id=p.id, employee_id=p.employee_id,
            employee_name=p.employee.full_name if p.employee else "",
            employee_code=p.employee.employee_code if p.employee else "",
            salary_structure_id=p.salary_structure_id,
            structure_name=p.salary_structure.name if p.salary_structure else "",
            month=p.month, year=p.year,
            earnings=p.earnings, deductions=p.deductions,
            gross_pay=p.gross_pay, total_deductions=p.total_deductions, net_pay=p.net_pay,
            status=p.status.value if p.status else "draft",
            paid_at=p.paid_at, payment_method=p.payment_method,
            notes=p.notes, created_at=p.created_at, updated_at=p.updated_at,
        ))
    return PayslipListResponse(items=resp, total=total, page=page, size=size)


@router.post("/payslips/generate", status_code=201)
async def generate_payslips(
    data: PayslipGenerateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    emp_q = select(Employee).where(Employee.employment_status == EmploymentStatus.ACTIVE)
    if data.employee_ids:
        emp_q = emp_q.where(Employee.id.in_(data.employee_ids))
    result = await db.execute(emp_q)
    employees = result.scalars().all()

    generated = 0
    errors = []

    for emp in employees:
        # Check existing payslip for this period
        existing = await db.execute(
            select(Payslip).where(
                Payslip.employee_id == emp.id,
                Payslip.month == data.month,
                Payslip.year == data.year,
            )
        )
        if existing.scalar_one_or_none():
            errors.append({"employee": emp.full_name, "error": "Payslip already exists for this period"})
            continue

        # Get employee's active salary structure
        struct_result = await db.execute(
            select(SalaryStructure).options(selectinload(SalaryStructure.lines))
            .where(
                SalaryStructure.employee_id == emp.id,
                SalaryStructure.is_active == True,
            )
            .order_by(SalaryStructure.created_at.desc())
            .limit(1)
        )
        struct = struct_result.scalar_one_or_none()
        if not struct:
            # Use template (no employee_id)
            template_result = await db.execute(
                select(SalaryStructure).options(selectinload(SalaryStructure.lines))
                .where(
                    SalaryStructure.employee_id.is_(None),
                    SalaryStructure.is_active == True,
                )
                .order_by(SalaryStructure.created_at.desc())
                .limit(1)
            )
            struct = template_result.scalar_one_or_none()
            if not struct:
                errors.append({"employee": emp.full_name, "error": "No salary structure found"})
                continue

        # Compute earnings & deductions
        earnings = {}
        deductions = {}
        gross_pay = 0
        total_deductions = 0

        for line in struct.lines:
            comp = await db.execute(select(SalaryComponent).where(SalaryComponent.id == line.component_id))
            comp_obj = comp.scalar_one_or_none()
            if not comp_obj:
                continue
            if comp_obj.type == ComponentType.EARNING:
                earnings[comp_obj.code] = {"name": comp_obj.name, "amount": line.amount}
                gross_pay += line.amount
            else:
                deductions[comp_obj.code] = {"name": comp_obj.name, "amount": line.amount}
                total_deductions += line.amount

        net_pay = gross_pay - total_deductions

        payslip = Payslip(
            employee_id=emp.id,
            salary_structure_id=struct.id,
            month=data.month,
            year=data.year,
            earnings=earnings,
            deductions=deductions,
            gross_pay=gross_pay,
            total_deductions=total_deductions,
            net_pay=net_pay,
            status=PayslipStatus.DRAFT,
        )
        db.add(payslip)
        generated += 1

    await db.flush()
    return {"generated": generated, "errors": errors, "total_employees": len(employees)}


@router.get("/payslips/{ps_id}", response_model=PayslipResponse)
async def get_payslip(
    ps_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:read")),
):
    result = await db.execute(
        select(Payslip).options(
            selectinload(Payslip.employee), selectinload(Payslip.salary_structure),
        ).where(Payslip.id == ps_id)
    )
    p = result.scalar_one_or_none()
    if not p:
        raise HTTPException(404, "Payslip not found")
    return PayslipResponse(
        id=p.id, employee_id=p.employee_id,
        employee_name=p.employee.full_name if p.employee else "",
        employee_code=p.employee.employee_code if p.employee else "",
        salary_structure_id=p.salary_structure_id,
        structure_name=p.salary_structure.name if p.salary_structure else "",
        month=p.month, year=p.year,
        earnings=p.earnings, deductions=p.deductions,
        gross_pay=p.gross_pay, total_deductions=p.total_deductions, net_pay=p.net_pay,
        status=p.status.value if p.status else "draft",
        paid_at=p.paid_at, payment_method=p.payment_method,
        notes=p.notes, created_at=p.created_at, updated_at=p.updated_at,
    )


@router.put("/payslips/{ps_id}", response_model=PayslipResponse)
async def update_payslip(
    ps_id: str,
    data: PayslipUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("hr:write")),
):
    result = await db.execute(
        select(Payslip).options(
            selectinload(Payslip.employee), selectinload(Payslip.salary_structure),
        ).where(Payslip.id == ps_id)
    )
    p = result.scalar_one_or_none()
    if not p:
        raise HTTPException(404, "Payslip not found")
    if data.status:
        p.status = data.status
        if data.status == "paid":
            p.paid_at = datetime.now(timezone.utc)
    if data.payment_method:
        p.payment_method = data.payment_method
    if data.paid_at:
        p.paid_at = _parse_datetime(data.paid_at)
    if data.notes:
        p.notes = data.notes

    await db.flush()
    await db.refresh(p)

    result = await db.execute(
        select(Payslip).options(
            selectinload(Payslip.employee), selectinload(Payslip.salary_structure),
        ).where(Payslip.id == ps_id)
    )
    p = result.scalar_one()
    return PayslipResponse(
        id=p.id, employee_id=p.employee_id,
        employee_name=p.employee.full_name if p.employee else "",
        employee_code=p.employee.employee_code if p.employee else "",
        salary_structure_id=p.salary_structure_id,
        structure_name=p.salary_structure.name if p.salary_structure else "",
        month=p.month, year=p.year,
        earnings=p.earnings, deductions=p.deductions,
        gross_pay=p.gross_pay, total_deductions=p.total_deductions, net_pay=p.net_pay,
        status=p.status.value if p.status else "draft",
        paid_at=p.paid_at, payment_method=p.payment_method,
        notes=p.notes, created_at=p.created_at, updated_at=p.updated_at,
    )
