'use client'

import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { hrAPI } from '@/lib/api'
import { toast } from 'sonner'
import {
  Users, Building2, Clock, CalendarDays, FileText, Settings, Plus, Search,
  Edit3, Trash2, ChevronDown, ChevronUp, Check, X, Download, Upload,
  Monitor, Smartphone, Fingerprint, Camera, Cpu, Wifi,
  UserCheck, UserX, AlertTriangle, BarChart3, Briefcase, DollarSign,
  CreditCard, Banknote, Percent,
} from 'lucide-react'
import { format } from 'date-fns'

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'attendance', label: 'Attendance', icon: Clock },
  { id: 'devices', label: 'Devices', icon: Monitor },
  { id: 'leave', label: 'Leave', icon: CalendarDays },
  { id: 'payroll', label: 'Payroll', icon: DollarSign },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function HRPage() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Human Resources</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white rounded-xl border p-1 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon
          return (
            <button key={tab.id} onClick={() => { setActiveTab(tab.id); setPage(1) }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === tab.id ? 'bg-emerald-50 text-emerald-700' : 'text-gray-500 hover:text-gray-700'
              }`}>
              <Icon className="w-4 h-4" /> {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'dashboard' && <HRDashboard />}
      {activeTab === 'employees' && <EmployeesTab search={search} setSearch={setSearch} page={page} setPage={setPage} />}
      {activeTab === 'attendance' && <AttendanceTab />}
      {activeTab === 'devices' && <DevicesTab />}
      {activeTab === 'leave' && <LeaveTab />}
      {activeTab === 'payroll' && <PayrollTab />}
      {activeTab === 'settings' && <SettingsTab />}
    </div>
  )
}

// ─── HR Dashboard ──────────────────────────────────────
function HRDashboard() {
  const { data: dash, isLoading } = useQuery({
    queryKey: ['hr-dashboard'],
    queryFn: () => hrAPI.dashboard().then(r => r.data),
    refetchInterval: 30000,
  })

  if (isLoading) return <div className="grid grid-cols-4 gap-4">{Array(8).fill(0).map((_, i) => <div key={i} className="bg-white rounded-xl border p-5 animate-pulse"><div className="h-3 bg-gray-100 rounded w-1/2 mb-2" /><div className="h-6 bg-gray-100 rounded w-1/3" /></div>)}</div>

  const cards = [
    { label: 'Total Employees', value: dash?.total_employees || 0, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Active', value: dash?.active_employees || 0, icon: UserCheck, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Departments', value: dash?.departments || 0, icon: Building2, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Today Present', value: dash?.today_present || 0, icon: UserCheck, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Today Absent', value: dash?.today_absent || 0, icon: UserX, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Today Late', value: dash?.today_late || 0, icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Pending Leaves', value: dash?.pending_leaves || 0, icon: CalendarDays, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Pending Payslips', value: dash?.pending_payslips || 0, icon: FileText, color: 'text-cyan-600', bg: 'bg-cyan-50' },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map(card => {
        const Icon = card.icon
        return (
          <div key={card.label} className="bg-white rounded-xl border p-5">
            <div className={`w-10 h-10 rounded-lg ${card.bg} flex items-center justify-center mb-3`}>
              <Icon className={`w-5 h-5 ${card.color}`} />
            </div>
            <p className="text-sm text-gray-500">{card.label}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{card.value}</p>
          </div>
        )
      })}
    </div>
  )
}

// ─── Employees Tab ──────────────────────────────────────
function EmployeesTab({ search, setSearch, page, setPage }: any) {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [deptFilter, setDeptFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const { data: employees, isLoading } = useQuery({
    queryKey: ['employees', page, search, deptFilter, statusFilter],
    queryFn: () => hrAPI.employees.list({ page, size: 20, search: search || undefined, department_id: deptFilter || undefined, status: statusFilter || undefined }).then(r => r.data),
  })
  const { data: depts } = useQuery({ queryKey: ['depts'], queryFn: () => hrAPI.departments.list().then(r => r.data) })

  const createMut = useMutation({ mutationFn: (d: any) => editing ? hrAPI.employees.update(editing.id, d) : hrAPI.employees.create(d), onSuccess: () => { qc.invalidateQueries({ queryKey: ['employees'] }); setShowForm(false); setEditing(null); toast.success(editing ? 'Updated' : 'Created') } })
  const deleteMut = useMutation({ mutationFn: (id: string) => hrAPI.employees.delete(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['employees'] }); toast.success('Deleted') } })

  const openEdit = (emp: any) => { setEditing(emp); setShowForm(true) }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-300" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search employees..." className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm" />
          </div>
          <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">All Depts</option>
            {depts?.items?.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="terminated">Terminated</option>
            <option value="resigned">Resigned</option>
            <option value="suspended">Suspended</option>
            <option value="on_leave">On Leave</option>
          </select>
        </div>
        <button onClick={() => { setEditing(null); setShowForm(true) }} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700">
          <Plus className="w-4 h-4" /> Add Employee
        </button>
      </div>

      <EmployeeFormModal open={showForm} onClose={() => { setShowForm(false); setEditing(null) }} onSubmit={(d: any) => createMut.mutate(d)} initial={editing} />

      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
            <tr><th className="text-left px-4 py-3">Code</th><th className="text-left px-4 py-3">Name</th><th className="text-left px-4 py-3">Department</th><th className="text-left px-4 py-3">Designation</th><th className="text-left px-4 py-3">Phone</th><th className="text-left px-4 py-3">Status</th><th className="text-left px-4 py-3">Salary</th><th className="text-right px-4 py-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y">
            {isLoading ? <tr><td colSpan={8} className="text-center py-8 text-gray-400">Loading...</td></tr> :
            employees?.items?.length === 0 ? <tr><td colSpan={8} className="text-center py-8 text-gray-400">No employees</td></tr> :
            employees?.items?.map((emp: any) => (
              <tr key={emp.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs">{emp.employee_code}</td>
                <td className="px-4 py-3 font-medium">{emp.full_name}</td>
                <td className="px-4 py-3 text-gray-500">{emp.department_name}</td>
                <td className="px-4 py-3 text-gray-500">{emp.designation_name}</td>
                <td className="px-4 py-3 text-gray-500">{emp.phone}</td>
                <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full ${
                  emp.employment_status === 'active' ? 'bg-green-100 text-green-700' :
                  emp.employment_status === 'terminated' ? 'bg-red-100 text-red-700' :
                  emp.employment_status === 'resigned' ? 'bg-gray-100 text-gray-500' :
                  'bg-yellow-100 text-yellow-700'
                }`}>{emp.employment_status}</span></td>
                <td className="px-4 py-3 font-mono text-xs">৳{emp.basic_salary?.toLocaleString()}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => openEdit(emp)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit3 className="w-4 h-4" /></button>
                  <button onClick={() => { if (confirm('Delete?')) deleteMut.mutate(emp.id) }} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function EmployeeFormModal({ open, onClose, onSubmit, initial }: any) {
  const { data: depts } = useQuery({ queryKey: ['depts'], queryFn: () => hrAPI.departments.list().then(r => r.data) })
  const { data: desigs } = useQuery({ queryKey: ['desigs'], queryFn: () => hrAPI.designations.list().then(r => r.data) })
  const { data: shifts } = useQuery({ queryKey: ['shifts-list'], queryFn: () => hrAPI.shifts.list().then(r => r.data) })
  const [f, setF] = useState<any>({})

  useEffect(() => { if (initial) setF(initial); else setF({}) }, [initial, open])

  const handleSubmit = (e: any) => {
    e.preventDefault()
    if (!f.employee_code || !f.full_name || !f.phone) { toast.error('Code, Name, Phone required'); return }
    onSubmit(f)
  }

  if (!open) return null
  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-10" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b sticky top-0 bg-white z-10">
          <h2 className="text-lg font-bold">{initial ? 'Edit Employee' : 'New Employee'}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 grid grid-cols-2 gap-4">
          <div><label className="text-xs font-medium text-gray-500">Employee Code *</label>
            <input value={f.employee_code || ''} onChange={e => setF({...f, employee_code: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" required /></div>
          <div><label className="text-xs font-medium text-gray-500">Full Name *</label>
            <input value={f.full_name || ''} onChange={e => setF({...f, full_name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" required /></div>
          <div><label className="text-xs font-medium text-gray-500">Phone *</label>
            <input value={f.phone || ''} onChange={e => setF({...f, phone: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" required /></div>
          <div><label className="text-xs font-medium text-gray-500">Email</label>
            <input type="email" value={f.email || ''} onChange={e => setF({...f, email: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
          <div><label className="text-xs font-medium text-gray-500">Department</label>
            <select value={f.department_id || ''} onChange={e => setF({...f, department_id: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1">
              <option value="">Select</option>
              {depts?.items?.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select></div>
          <div><label className="text-xs font-medium text-gray-500">Designation</label>
            <select value={f.designation_id || ''} onChange={e => setF({...f, designation_id: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1">
              <option value="">Select</option>
              {desigs?.items?.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select></div>
          <div><label className="text-xs font-medium text-gray-500">Shift</label>
            <select value={f.shift_id || ''} onChange={e => setF({...f, shift_id: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1">
              <option value="">Select</option>
              {shifts?.items?.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select></div>
          <div><label className="text-xs font-medium text-gray-500">Employment Status</label>
            <select value={f.employment_status || 'active'} onChange={e => setF({...f, employment_status: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1">
              <option value="active">Active</option>
              <option value="probation">Probation</option>
              <option value="terminated">Terminated</option>
              <option value="resigned">Resigned</option>
              <option value="suspended">Suspended</option>
            </select></div>
          <div><label className="text-xs font-medium text-gray-500">Employment Type</label>
            <select value={f.employment_type || 'permanent'} onChange={e => setF({...f, employment_type: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1">
              <option value="permanent">Permanent</option>
              <option value="probation">Probation</option>
              <option value="contract">Contract</option>
              <option value="intern">Intern</option>
            </select></div>
          <div><label className="text-xs font-medium text-gray-500">Salary Type</label>
            <select value={f.salary_type || 'monthly'} onChange={e => setF({...f, salary_type: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1">
              <option value="monthly">Monthly</option>
              <option value="hourly">Hourly</option>
              <option value="contract">Contract</option>
            </select></div>
          <div><label className="text-xs font-medium text-gray-500">Basic Salary (৳)</label>
            <input type="number" value={f.basic_salary || ''} onChange={e => setF({...f, basic_salary: parseFloat(e.target.value) || 0})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
          <div><label className="text-xs font-medium text-gray-500">Joining Date</label>
            <input type="date" value={f.joining_date ? f.joining_date.substring(0,10) : ''} onChange={e => setF({...f, joining_date: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
          <div><label className="text-xs font-medium text-gray-500">Date of Birth</label>
            <input type="date" value={f.date_of_birth ? f.date_of_birth.substring(0,10) : ''} onChange={e => setF({...f, date_of_birth: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
          <div><label className="text-xs font-medium text-gray-500">Gender</label>
            <select value={f.gender || ''} onChange={e => setF({...f, gender: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1">
              <option value="">Select</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select></div>
          <div><label className="text-xs font-medium text-gray-500">Blood Group</label>
            <input value={f.blood_group || ''} onChange={e => setF({...f, blood_group: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
          <div className="col-span-2"><label className="text-xs font-medium text-gray-500">Present Address</label>
            <textarea value={f.present_address || ''} onChange={e => setF({...f, present_address: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" rows={2} /></div>
          <div className="col-span-2"><label className="text-xs font-medium text-gray-500">Permanent Address</label>
            <textarea value={f.permanent_address || ''} onChange={e => setF({...f, permanent_address: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" rows={2} /></div>
          <div className="col-span-2 border-t pt-4"><h3 className="text-sm font-bold mb-3">Bank & Payment Info</h3></div>
          <div><label className="text-xs font-medium text-gray-500">Bank Name</label>
            <input value={f.bank_name || ''} onChange={e => setF({...f, bank_name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
          <div><label className="text-xs font-medium text-gray-500">Account Name</label>
            <input value={f.bank_account_name || ''} onChange={e => setF({...f, bank_account_name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
          <div><label className="text-xs font-medium text-gray-500">Account Number</label>
            <input value={f.bank_account_number || ''} onChange={e => setF({...f, bank_account_number: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
          <div><label className="text-xs font-medium text-gray-500">bKash</label>
            <input value={f.bkash_number || ''} onChange={e => setF({...f, bkash_number: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
          <div className="col-span-2 border-t pt-4"><h3 className="text-sm font-bold mb-3">Emergency Contact</h3></div>
          <div><label className="text-xs font-medium text-gray-500">Name</label>
            <input value={f.emergency_contact_name || ''} onChange={e => setF({...f, emergency_contact_name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
          <div><label className="text-xs font-medium text-gray-500">Phone</label>
            <input value={f.emergency_contact_phone || ''} onChange={e => setF({...f, emergency_contact_phone: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
          <div className="col-span-2 flex justify-end gap-3 mt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700">
              {initial ? 'Update' : 'Create'} Employee
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Attendance Tab ──────────────────────────────────────
function AttendanceTab() {
  const qc = useQueryClient()
  const today = new Date().toISOString().substring(0, 10)
  const [date, setDate] = useState(today)
  const [empFilter, setEmpFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showMark, setShowMark] = useState(false)
  const [markForm, setMarkForm] = useState({ employee_id: '', date: today, status: 'present', clock_in: '', clock_out: '' })

  const { data: attendance, isLoading } = useQuery({
    queryKey: ['attendance', date, empFilter, statusFilter],
    queryFn: () => hrAPI.attendance.list({ date, employee_id: empFilter || undefined, status: statusFilter || undefined, size: 50 }).then(r => r.data),
  })
  const { data: summary } = useQuery({
    queryKey: ['attendance-summary', date],
    queryFn: () => hrAPI.attendance.summary({ date }).then(r => r.data),
  })
  const { data: employees } = useQuery({ queryKey: ['employees-min'], queryFn: () => hrAPI.employees.list({ size: 200 }).then(r => r.data) })

  const markMut = useMutation({
    mutationFn: (d: any) => hrAPI.attendance.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['attendance'] }); qc.invalidateQueries({ queryKey: ['attendance-summary'] }); setShowMark(false); toast.success('Marked') },
  })

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-6 gap-3">
        {summary && [
          { label: 'Present', value: summary.present, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Absent', value: summary.absent, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Late', value: summary.late, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Half Day', value: summary.half_day, color: 'text-orange-600', bg: 'bg-orange-50' },
          { label: 'On Leave', value: summary.on_leave, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Total', value: summary.total_employees, color: 'text-gray-700', bg: 'bg-gray-50' },
        ].map(s => (
          <div key={s.label} className={`${s.bg} rounded-xl border p-4 text-center`}>
            <p className={`text-xs font-medium ${s.color}`}>{s.label}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <input type="date" value={date} onChange={e => setDate(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" />
        <select value={empFilter} onChange={e => setEmpFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
          <option value="">All Employees</option>
          {employees?.items?.map((e: any) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
          <option value="">All Status</option>
          <option value="present">Present</option>
          <option value="absent">Absent</option>
          <option value="late">Late</option>
          <option value="half_day">Half Day</option>
        </select>
        <button onClick={() => setShowMark(true)} className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 text-white rounded-lg text-sm ml-auto">
          <Plus className="w-4 h-4" /> Mark Attendance
        </button>
      </div>

      {/* Mark Modal */}
      {showMark && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-20" onClick={() => setShowMark(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b flex items-center justify-between">
              <h3 className="font-bold">Mark Attendance</h3>
              <button onClick={() => setShowMark(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-3">
              <select value={markForm.employee_id} onChange={e => setMarkForm({...markForm, employee_id: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="">Select Employee</option>
                {employees?.items?.map((e: any) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
              </select>
              <input type="date" value={markForm.date} onChange={e => setMarkForm({...markForm, date: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" />
              <select value={markForm.status} onChange={e => setMarkForm({...markForm, status: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
                <option value="half_day">Half Day</option>
              </select>
              <input type="datetime-local" value={markForm.clock_in} onChange={e => setMarkForm({...markForm, clock_in: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Clock In" />
              <input type="datetime-local" value={markForm.clock_out} onChange={e => setMarkForm({...markForm, clock_out: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Clock Out" />
              <button onClick={() => { if (!markForm.employee_id) { toast.error('Select employee'); return }; markMut.mutate(markForm) }} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
            <tr><th className="text-left px-4 py-3">Employee</th><th className="text-left px-4 py-3">Date</th><th className="text-left px-4 py-3">Status</th><th className="text-left px-4 py-3">Clock In</th><th className="text-left px-4 py-3">Clock Out</th><th className="text-left px-4 py-3">OT</th><th className="text-left px-4 py-3">Device</th></tr>
          </thead>
          <tbody className="divide-y">
            {isLoading ? <tr><td colSpan={7} className="text-center py-8 text-gray-400">Loading...</td></tr> :
            attendance?.items?.length === 0 ? <tr><td colSpan={7} className="text-center py-8 text-gray-400">No records</td></tr> :
            attendance?.items?.map((a: any) => (
              <tr key={a.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">{a.employee_name}<br /><span className="text-xs text-gray-400">{a.employee_code}</span></td>
                <td className="px-4 py-3">{a.date}</td>
                <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full ${
                  a.status === 'present' ? 'bg-green-100 text-green-700' :
                  a.status === 'absent' ? 'bg-red-100 text-red-700' :
                  a.status === 'late' ? 'bg-amber-100 text-amber-700' : 'bg-orange-100 text-orange-700'
                }`}>{a.status}</span></td>
                <td className="px-4 py-3 text-xs font-mono">{a.clock_in ? format(new Date(a.clock_in), 'HH:mm') : '-'}</td>
                <td className="px-4 py-3 text-xs font-mono">{a.clock_out ? format(new Date(a.clock_out), 'HH:mm') : '-'}</td>
                <td className="px-4 py-3 text-xs">{a.overtime_minutes > 0 ? `${a.overtime_minutes}m` : '-'}</td>
                <td className="px-4 py-3 text-xs text-gray-400">{a.device_name || (a.is_manual_entry ? 'Manual' : '-')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Devices Tab ──────────────────────────────────────
function DevicesTab() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [f, setF] = useState<any>({})

  const { data: devices } = useQuery({ queryKey: ['attendance-devices'], queryFn: () => hrAPI.attendanceDevices.list().then(r => r.data) })

  const createMut = useMutation({
    mutationFn: (d: any) => editing ? hrAPI.attendanceDevices.update(editing.id, d) : hrAPI.attendanceDevices.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['attendance-devices'] }); setShowForm(false); setEditing(null); toast.success(editing ? 'Updated' : 'Created') },
  })
  const deleteMut = useMutation({
    mutationFn: (id: string) => hrAPI.attendanceDevices.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['attendance-devices'] }); toast.success('Deleted') },
  })
  const syncMut = useMutation({
    mutationFn: (id: string) => hrAPI.attendanceDevices.sync(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['attendance-devices'] }); toast.success('Sync triggered') },
  })

  const deviceIcons: any = { biometric: Fingerprint, rfid: CreditCard, face_recognition: Camera, manual: Smartphone, plugin: Cpu }

  const openEdit = (d: any) => { setEditing(d); setF(d); setShowForm(true) }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">Manage attendance devices including biometric, RFID, face recognition, and plugin-based devices</p>
        <button onClick={() => { setEditing(null); setF({ device_type: 'manual', is_active: true }); setShowForm(true) }} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm">
          <Plus className="w-4 h-4" /> Add Device
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-20" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b flex items-center justify-between">
              <h3 className="font-bold">{editing ? 'Edit Device' : 'New Device'}</h3>
              <button onClick={() => setShowForm(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="text-xs font-medium text-gray-500">Device Name *</label>
                  <input value={f.name || ''} onChange={e => setF({...f, name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500">Device Type</label>
                  <select value={f.device_type || 'manual'} onChange={e => setF({...f, device_type: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1">
                    <option value="biometric">Biometric</option>
                    <option value="rfid">RFID</option>
                    <option value="face_recognition">Face Recognition</option>
                    <option value="manual">Manual</option>
                    <option value="plugin">Plugin</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500">Status</label>
                  <select value={f.is_active ? 'active' : 'inactive'} onChange={e => setF({...f, is_active: e.target.value === 'active'})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1">
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                {f.device_type !== 'manual' && f.device_type !== 'plugin' && (
                  <>
                    <div><label className="text-xs font-medium text-gray-500">IP Address</label>
                      <input value={f.ip_address || ''} onChange={e => setF({...f, ip_address: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
                    <div><label className="text-xs font-medium text-gray-500">Port</label>
                      <input type="number" value={f.port || ''} onChange={e => setF({...f, port: parseInt(e.target.value) || undefined})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
                    <div><label className="text-xs font-medium text-gray-500">Serial Number</label>
                      <input value={f.serial_number || ''} onChange={e => setF({...f, serial_number: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
                    <div><label className="text-xs font-medium text-gray-500">Model</label>
                      <input value={f.model || ''} onChange={e => setF({...f, model: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
                  </>
                )}
                {f.device_type === 'plugin' && (
                  <>
                    <div className="col-span-2">
                      <label className="text-xs font-medium text-gray-500">Plugin Name</label>
                      <input value={f.plugin_name || ''} onChange={e => setF({...f, plugin_name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
                      <p className="text-xs text-gray-400 mt-1">e.g., zkteco, hikvision, custom_api</p>
                    </div>
                  </>
                )}
                <div className="col-span-2">
                  <label className="text-xs font-medium text-gray-500">Location</label>
                  <input value={f.location || ''} onChange={e => setF({...f, location: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
                </div>
              </div>
              <button onClick={() => createMut.mutate(f)} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium">Save Device</button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {devices?.items?.map((d: any) => {
          const Icon = deviceIcons[d.device_type] || Monitor
          return (
            <div key={d.id} className={`bg-white rounded-xl border p-5 ${d.is_active ? '' : 'opacity-60'}`}>
              <div className="flex items-start justify-between mb-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  d.device_type === 'biometric' ? 'bg-green-50' :
                  d.device_type === 'rfid' ? 'bg-blue-50' :
                  d.device_type === 'face_recognition' ? 'bg-purple-50' :
                  d.device_type === 'plugin' ? 'bg-cyan-50' : 'bg-gray-50'
                }`}>
                  <Icon className={`w-5 h-5 ${
                    d.device_type === 'biometric' ? 'text-green-600' :
                    d.device_type === 'rfid' ? 'text-blue-600' :
                    d.device_type === 'face_recognition' ? 'text-purple-600' :
                    d.device_type === 'plugin' ? 'text-cyan-600' : 'text-gray-600'
                  }`} />
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(d)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => { if (confirm('Delete device?')) deleteMut.mutate(d.id) }} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <p className="font-medium text-sm">{d.name}</p>
              <p className="text-xs text-gray-400 mt-0.5 capitalize">{d.device_type}</p>
              {d.ip_address && <p className="text-xs text-gray-400 mt-1">{d.ip_address}:{d.port || ''}</p>}
              {d.location && <p className="text-xs text-gray-400">{d.location}</p>}
              {d.plugin_name && <p className="text-xs text-cyan-600 mt-1">Plugin: {d.plugin_name}</p>}
              <div className="flex items-center justify-between mt-3 pt-3 border-t">
                <span className={`text-xs ${d.is_active ? 'text-emerald-600' : 'text-gray-400'}`}>{d.is_active ? 'Active' : 'Inactive'}</span>
                <button onClick={() => syncMut.mutate(d.id)} className="flex items-center gap-1 text-xs text-blue-600 hover:bg-blue-50 px-2 py-1 rounded-lg">
                  <Wifi className="w-3 h-3" /> Sync
                </button>
              </div>
            </div>
          )
        })}
        {(!devices?.items || devices.items.length === 0) && (
          <div className="col-span-full bg-white rounded-xl border p-8 text-center text-gray-400">
            <Monitor className="w-10 h-10 mx-auto mb-3" />
            <p className="text-sm">No devices configured</p>
            <p className="text-xs mt-1">Add a biometric, RFID, face recognition, or plugin-based device</p>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Leave Tab ──────────────────────────────────────
function LeaveTab() {
  const qc = useQueryClient()
  const [subTab, setSubTab] = useState('applications')
  const [showAppForm, setShowAppForm] = useState(false)
  const [appForm, setAppForm] = useState({ employee_id: '', leave_type_id: '', start_date: '', end_date: '', reason: '' })
  const [statusFilter, setStatusFilter] = useState('')

  const { data: leaveApps } = useQuery({
    queryKey: ['leave-apps', statusFilter],
    queryFn: () => hrAPI.leaveApplications.list({ status: statusFilter || undefined, size: 50 }).then(r => r.data),
  })
  const { data: leaveTypes } = useQuery({ queryKey: ['leave-types'], queryFn: () => hrAPI.leaveTypes.list().then(r => r.data) })
  const { data: employees } = useQuery({ queryKey: ['employees-min'], queryFn: () => hrAPI.employees.list({ size: 200 }).then(r => r.data) })

  const appMut = useMutation({
    mutationFn: (d: any) => hrAPI.leaveApplications.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leave-apps'] }); setShowAppForm(false); toast.success('Application submitted') },
  })
  const approveMut = useMutation({
    mutationFn: ({ id, status, rejection_reason }: any) => hrAPI.leaveApplications.update(id, { status, rejection_reason }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leave-apps'] }); toast.success('Updated') },
  })

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <button onClick={() => setSubTab('applications')} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${subTab === 'applications' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-500 hover:bg-gray-50'}`}>Applications</button>
        <button onClick={() => setSubTab('types')} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${subTab === 'types' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-500 hover:bg-gray-50'}`}>Leave Types</button>
      </div>

      {subTab === 'types' && <LeaveTypesManager />}

      {subTab === 'applications' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm"><option value="">All Status</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select>
            </div>
            <button onClick={() => setShowAppForm(true)} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm">
              <Plus className="w-4 h-4" /> New Application
            </button>
          </div>

          {showAppForm && (
            <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-20" onClick={() => setShowAppForm(false)}>
              <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
                <div className="p-5 border-b flex items-center justify-between"><h3 className="font-bold">Leave Application</h3><button onClick={() => setShowAppForm(false)}><X className="w-5 h-5" /></button></div>
                <div className="p-5 space-y-3">
                  <select value={appForm.employee_id} onChange={e => setAppForm({...appForm, employee_id: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm"><option value="">Select Employee</option>{employees?.items?.map((e: any) => <option key={e.id} value={e.id}>{e.full_name}</option>)}</select>
                  <select value={appForm.leave_type_id} onChange={e => setAppForm({...appForm, leave_type_id: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm"><option value="">Leave Type</option>{leaveTypes?.items?.map((lt: any) => <option key={lt.id} value={lt.id}>{lt.name} ({lt.days_per_year} days)</option>)}</select>
                  <input type="date" value={appForm.start_date} onChange={e => setAppForm({...appForm, start_date: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" />
                  <input type="date" value={appForm.end_date} onChange={e => setAppForm({...appForm, end_date: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" />
                  <textarea value={appForm.reason} onChange={e => setAppForm({...appForm, reason: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" rows={3} placeholder="Reason" />
                  <button onClick={() => appMut.mutate(appForm)} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium">Submit</button>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                <tr><th className="text-left px-4 py-3">Employee</th><th className="text-left px-4 py-3">Type</th><th className="text-left px-4 py-3">From</th><th className="text-left px-4 py-3">To</th><th className="text-left px-4 py-3">Days</th><th className="text-left px-4 py-3">Status</th><th className="text-left px-4 py-3">Actions</th></tr>
              </thead>
              <tbody className="divide-y">
                {leaveApps?.items?.map((app: any) => (
                  <tr key={app.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">{app.employee_name}<br /><span className="text-xs text-gray-400">{app.employee_code}</span></td>
                    <td className="px-4 py-3">{app.leave_type_name}</td>
                    <td className="px-4 py-3 text-xs">{app.start_date}</td>
                    <td className="px-4 py-3 text-xs">{app.end_date}</td>
                    <td className="px-4 py-3">{app.total_days}</td>
                    <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full ${
                      app.status === 'approved' ? 'bg-green-100 text-green-700' :
                      app.status === 'rejected' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>{app.status}</span></td>
                    <td className="px-4 py-3">
                      {app.status === 'pending' && (
                        <div className="flex gap-1">
                          <button onClick={() => approveMut.mutate({ id: app.id, status: 'approved' })} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"><Check className="w-4 h-4" /></button>
                          <button onClick={() => { const r = prompt('Rejection reason (optional):'); approveMut.mutate({ id: app.id, status: 'rejected', rejection_reason: r || undefined }) }} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"><X className="w-4 h-4" /></button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function LeaveTypesManager() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [f, setF] = useState<any>({})

  const { data: leaveTypes } = useQuery({ queryKey: ['leave-types'], queryFn: () => hrAPI.leaveTypes.list().then(r => r.data) })

  const createMut = useMutation({
    mutationFn: (d: any) => editing ? hrAPI.leaveTypes.update(editing.id, d) : hrAPI.leaveTypes.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leave-types'] }); setShowForm(false); setEditing(null); toast.success(editing ? 'Updated' : 'Created') },
  })
  const deleteMut = useMutation({ mutationFn: (id: string) => hrAPI.leaveTypes.delete(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['leave-types'] }); toast.success('Deleted') } })

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => { setEditing(null); setF({}); setShowForm(true) }} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm"><Plus className="w-4 h-4" /> Add Leave Type</button>
      </div>
      {showForm && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-20" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b"><h3 className="font-bold">{editing ? 'Edit' : 'New'} Leave Type</h3></div>
            <div className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2"><input value={f.name || ''} onChange={e => setF({...f, name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Name" /></div>
                <div><input value={f.code || ''} onChange={e => setF({...f, code: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Code" /></div>
                <div><input type="number" value={f.days_per_year || ''} onChange={e => setF({...f, days_per_year: parseInt(e.target.value) || 0})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Days/Year" /></div>
                <div><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_paid !== false} onChange={e => setF({...f, is_paid: e.target.checked})} /> Paid</label></div>
                <div><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_carry_forward || false} onChange={e => setF({...f, is_carry_forward: e.target.checked})} /> Carry Forward</label></div>
              </div>
              <button onClick={() => createMut.mutate(f)} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium">Save</button>
            </div>
          </div>
        </div>
      )}
      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
            <tr><th className="text-left px-4 py-3">Name</th><th className="text-left px-4 py-3">Code</th><th className="text-left px-4 py-3">Days/Year</th><th className="text-left px-4 py-3">Paid</th><th className="text-left px-4 py-3">Carry Fwd</th><th className="text-right px-4 py-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y">
            {leaveTypes?.items?.map((lt: any) => (
              <tr key={lt.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{lt.name}</td>
                <td className="px-4 py-3 font-mono text-xs">{lt.code}</td>
                <td className="px-4 py-3">{lt.days_per_year}</td>
                <td className="px-4 py-3">{lt.is_paid ? <Check className="w-4 h-4 text-emerald-500" /> : <X className="w-4 h-4 text-red-400" />}</td>
                <td className="px-4 py-3">{lt.is_carry_forward ? <Check className="w-4 h-4 text-emerald-500" /> : <X className="w-4 h-4 text-red-400" />}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setEditing(lt); setF(lt); setShowForm(true) }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit3 className="w-4 h-4" /></button>
                  <button onClick={() => deleteMut.mutate(lt.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Payroll Tab ──────────────────────────────────────
function PayrollTab() {
  const [subTab, setSubTab] = useState('payslips')

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <button onClick={() => setSubTab('payslips')} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${subTab === 'payslips' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-500 hover:bg-gray-50'}`}>Payslips</button>
        <button onClick={() => setSubTab('structures')} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${subTab === 'structures' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-500 hover:bg-gray-50'}`}>Salary Structures</button>
        <button onClick={() => setSubTab('components')} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${subTab === 'components' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-500 hover:bg-gray-50'}`}>Components</button>
      </div>
      {subTab === 'components' && <SalaryComponents />}
      {subTab === 'structures' && <SalaryStructures />}
      {subTab === 'payslips' && <Payslips />}
    </div>
  )
}

function SalaryComponents() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [f, setF] = useState<any>({})
  const [typeFilter, setTypeFilter] = useState('')

  const { data: comps } = useQuery({ queryKey: ['salary-components', typeFilter], queryFn: () => hrAPI.salaryComponents.list({ type: typeFilter || undefined }).then(r => r.data) })
  const createMut = useMutation({
    mutationFn: (d: any) => editing ? hrAPI.salaryComponents.update(editing.id, d) : hrAPI.salaryComponents.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['salary-components'] }); setShowForm(false); setEditing(null); toast.success('Saved') },
  })

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm"><option value="">All</option><option value="earning">Earnings</option><option value="deduction">Deductions</option></select>
        <button onClick={() => { setEditing(null); setF({}); setShowForm(true) }} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm"><Plus className="w-4 h-4" /> Add Component</button>
      </div>
      {showForm && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-20" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b"><h3 className="font-bold">Salary Component</h3></div>
            <div className="p-5 space-y-3">
              <input value={f.name || ''} onChange={e => setF({...f, name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Name" />
              <input value={f.code || ''} onChange={e => setF({...f, code: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Code" />
              <select value={f.type || 'earning'} onChange={e => setF({...f, type: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="earning">Earning</option><option value="deduction">Deduction</option>
              </select>
              <input type="number" value={f.default_amount || ''} onChange={e => setF({...f, default_amount: parseFloat(e.target.value) || 0})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Default Amount" />
              <button onClick={() => createMut.mutate(f)} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium">Save</button>
            </div>
          </div>
        </div>
      )}
      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
            <tr><th className="text-left px-4 py-3">Name</th><th className="text-left px-4 py-3">Code</th><th className="text-left px-4 py-3">Type</th><th className="text-left px-4 py-3">Default</th><th className="text-right px-4 py-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y">
            {comps?.items?.map((c: any) => (
              <tr key={c.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{c.name}</td>
                <td className="px-4 py-3 font-mono text-xs">{c.code}</td>
                <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full ${c.type === 'earning' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{c.type}</span></td>
                <td className="px-4 py-3 font-mono text-xs">৳{c.default_amount?.toLocaleString()}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setEditing(c); setF(c); setShowForm(true) }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit3 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function SalaryStructures() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [f, setF] = useState<any>({ name: '', employee_id: '', lines: [] })

  const { data: structures } = useQuery({ queryKey: ['salary-structures'], queryFn: () => hrAPI.salaryStructures.list().then(r => r.data) })
  const { data: employees } = useQuery({ queryKey: ['employees-min'], queryFn: () => hrAPI.employees.list({ size: 200 }).then(r => r.data) })
  const { data: components } = useQuery({ queryKey: ['salary-components'], queryFn: () => hrAPI.salaryComponents.list().then(r => r.data) })

  const createMut = useMutation({
    mutationFn: (d: any) => hrAPI.salaryStructures.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['salary-structures'] }); setShowForm(false); toast.success('Created') },
  })
  const deleteMut = useMutation({ mutationFn: (id: string) => hrAPI.salaryStructures.delete(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['salary-structures'] }); toast.success('Deleted') } })

  const addLine = () => setF({...f, lines: [...f.lines, { component_id: '', amount: 0 }]})
  const updateLine = (i: number, key: string, val: any) => {
    const lines = [...f.lines]
    lines[i] = { ...lines[i], [key]: val }
    setF({...f, lines })
  }
  const removeLine = (i: number) => setF({...f, lines: f.lines.filter((_: any, idx: number) => idx !== i) })

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => setShowForm(true)} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm"><Plus className="w-4 h-4" /> New Structure</button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-10" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b"><h3 className="font-bold">Salary Structure</h3></div>
            <div className="p-5 space-y-3">
              <input value={f.name} onChange={e => setF({...f, name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Structure Name" />
              <select value={f.employee_id} onChange={e => setF({...f, employee_id: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="">Template (all employees)</option>
                {employees?.items?.map((e: any) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
              </select>
              <div className="space-y-2">
                <div className="flex items-center justify-between"><p className="text-xs font-medium text-gray-500">Components</p><button onClick={addLine} className="text-xs text-emerald-600">+ Add</button></div>
                {f.lines.map((line: any, i: number) => (
                  <div key={i} className="flex items-center gap-2">
                    <select value={line.component_id} onChange={e => updateLine(i, 'component_id', e.target.value)} className="flex-1 border rounded-lg px-3 py-2 text-sm">
                      <option value="">Select</option>
                      {components?.items?.map((c: any) => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
                    </select>
                    <input type="number" value={line.amount} onChange={e => updateLine(i, 'amount', parseFloat(e.target.value) || 0)} className="w-24 border rounded-lg px-3 py-2 text-sm" />
                    <button onClick={() => removeLine(i)} className="text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
              <button onClick={() => createMut.mutate(f)} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium">Create Structure</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
            <tr><th className="text-left px-4 py-3">Name</th><th className="text-left px-4 py-3">Employee</th><th className="text-left px-4 py-3">From</th><th className="text-left px-4 py-3">Earnings</th><th className="text-left px-4 py-3">Deductions</th><th className="text-left px-4 py-3">Net</th><th className="text-right px-4 py-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y">
            {structures?.items?.map((s: any) => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{s.name}</td>
                <td className="px-4 py-3 text-sm text-gray-500">{s.employee_name || 'Template'}</td>
                <td className="px-4 py-3 text-xs">{s.effective_from || '-'}</td>
                <td className="px-4 py-3 font-mono text-xs text-emerald-600">৳{s.total_earnings?.toLocaleString()}</td>
                <td className="px-4 py-3 font-mono text-xs text-red-500">৳{s.total_deductions?.toLocaleString()}</td>
                <td className="px-4 py-3 font-mono text-xs font-bold">৳{s.net_salary?.toLocaleString()}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => deleteMut.mutate(s.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Payslips() {
  const qc = useQueryClient()
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())
  const [statusFilter, setStatusFilter] = useState('')
  const [showGenerate, setShowGenerate] = useState(false)

  const { data: payslips } = useQuery({
    queryKey: ['payslips', month, year, statusFilter],
    queryFn: () => hrAPI.payslips.list({ month, year, status: statusFilter || undefined, size: 50 }).then(r => r.data),
  })
  const { data: employees } = useQuery({ queryKey: ['employees-min'], queryFn: () => hrAPI.employees.list({ size: 200 }).then(r => r.data) })

  const genMut = useMutation({
    mutationFn: (d: any) => hrAPI.payslips.generate(d),
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ['payslips'] }); setShowGenerate(false); toast.success(`Generated ${r.data?.generated || 0} payslips`) },
  })
  const payMut = useMutation({
    mutationFn: ({ id, data }: any) => hrAPI.payslips.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payslips'] }); toast.success('Updated') },
  })

  const [selectedEmps, setSelectedEmps] = useState<string[]>([])

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <select value={month} onChange={e => setMonth(parseInt(e.target.value))} className="border rounded-lg px-3 py-2 text-sm">
          {Array.from({ length: 12 }, (_, i) => i + 1).map(m => <option key={m} value={m}>{format(new Date(2024, m - 1), 'MMMM')}</option>)}
        </select>
        <select value={year} onChange={e => setYear(parseInt(e.target.value))} className="border rounded-lg px-3 py-2 text-sm">
          {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
          <option value="">All Status</option><option value="draft">Draft</option><option value="computed">Computed</option><option value="paid">Paid</option>
        </select>
        <button onClick={() => setShowGenerate(true)} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm ml-auto">
          <Download className="w-4 h-4" /> Generate
        </button>
      </div>

      {showGenerate && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-20" onClick={() => setShowGenerate(false)}>
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b"><h3 className="font-bold">Generate Payslips</h3></div>
            <div className="p-5 space-y-3">
              <p className="text-sm text-gray-500">Generate payslips for {format(new Date(year, month - 1), 'MMMM yyyy')}</p>
              <div className="border rounded-xl max-h-48 overflow-y-auto divide-y text-sm">
                {employees?.items?.map((e: any) => (
                  <label key={e.id} className="flex items-center gap-3 px-3 py-2 hover:bg-gray-50 cursor-pointer">
                    <input type="checkbox" checked={selectedEmps.includes(e.id)} onChange={() => setSelectedEmps(prev => prev.includes(e.id) ? prev.filter(id => id !== e.id) : [...prev, e.id])} />
                    <span>{e.full_name}</span><span className="text-xs text-gray-400">{e.employee_code}</span>
                  </label>
                ))}
              </div>
              <button onClick={() => genMut.mutate({ month, year, employee_ids: selectedEmps.length > 0 ? selectedEmps : undefined })}
                className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium">Generate</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
            <tr><th className="text-left px-4 py-3">Employee</th><th className="text-left px-4 py-3">Period</th><th className="text-left px-4 py-3">Gross</th><th className="text-left px-4 py-3">Deductions</th><th className="text-left px-4 py-3">Net Pay</th><th className="text-left px-4 py-3">Status</th><th className="text-left px-4 py-3">Paid At</th><th className="text-right px-4 py-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y">
            {payslips?.items?.map((p: any) => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">{p.employee_name}<br /><span className="text-xs text-gray-400">{p.employee_code}</span></td>
                <td className="px-4 py-3 text-xs">{format(new Date(p.year, p.month - 1), 'MMM yyyy')}</td>
                <td className="px-4 py-3 font-mono text-xs">৳{p.gross_pay?.toLocaleString()}</td>
                <td className="px-4 py-3 font-mono text-xs text-red-500">৳{p.total_deductions?.toLocaleString()}</td>
                <td className="px-4 py-3 font-mono text-xs font-bold text-emerald-600">৳{p.net_pay?.toLocaleString()}</td>
                <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full ${
                  p.status === 'paid' ? 'bg-green-100 text-green-700' :
                  p.status === 'computed' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'
                }`}>{p.status}</span></td>
                <td className="px-4 py-3 text-xs">{p.paid_at ? format(new Date(p.paid_at), 'dd/MM/yy') : '-'}</td>
                <td className="px-4 py-3 text-right">
                  {p.status === 'draft' && (
                    <div className="flex gap-1 justify-end">
                      <button onClick={() => payMut.mutate({ id: p.id, data: { status: 'computed' } })} className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-lg">Compute</button>
                      <button onClick={() => payMut.mutate({ id: p.id, data: { status: 'paid' } })} className="text-xs px-2 py-1 bg-emerald-100 text-emerald-700 rounded-lg">Pay</button>
                    </div>
                  )}
                  {p.status === 'computed' && (
                    <button onClick={() => payMut.mutate({ id: p.id, data: { status: 'paid', payment_method: 'bank' } })} className="text-xs px-2 py-1 bg-emerald-100 text-emerald-700 rounded-lg">Mark Paid</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Settings Tab ──────────────────────────────────────
function SettingsTab() {
  const [subTab, setSubTab] = useState('departments')

  return (
    <div>
      <div className="flex items-center gap-2 mb-4 overflow-x-auto">
        {['departments', 'designations', 'shifts', 'holidays'].map(tab => (
          <button key={tab} onClick={() => setSubTab(tab)} className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize whitespace-nowrap ${
            subTab === tab ? 'bg-emerald-50 text-emerald-700' : 'text-gray-500 hover:bg-gray-50'
          }`}>{tab}</button>
        ))}
      </div>
      {subTab === 'departments' && <DepartmentsManager />}
      {subTab === 'designations' && <DesignationsManager />}
      {subTab === 'shifts' && <ShiftsManager />}
      {subTab === 'holidays' && <HolidaysManager />}
    </div>
  )
}

function DepartmentsManager() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [f, setF] = useState<any>({})

  const { data: depts } = useQuery({ queryKey: ['depts'], queryFn: () => hrAPI.departments.list().then(r => r.data) })
  const createMut = useMutation({
    mutationFn: (d: any) => editing ? hrAPI.departments.update(editing.id, d) : hrAPI.departments.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['depts'] }); setShowForm(false); setEditing(null); toast.success('Saved') },
  })
  const deleteMut = useMutation({ mutationFn: (id: string) => hrAPI.departments.delete(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['depts'] }); toast.success('Deleted') } })

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => { setEditing(null); setF({}); setShowForm(true) }} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm"><Plus className="w-4 h-4" /> Add Department</button>
      </div>
      {showForm && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-20" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b"><h3 className="font-bold">Department</h3></div>
            <div className="p-5 space-y-3">
              <input value={f.name || ''} onChange={e => setF({...f, name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Name" />
              <input value={f.code || ''} onChange={e => setF({...f, code: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Code" />
              <button onClick={() => createMut.mutate(f)} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium">Save</button>
            </div>
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {depts?.items?.map((d: any) => (
          <div key={d.id} className="bg-white rounded-xl border p-4 flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">{d.name}</p>
              <p className="text-xs text-gray-400">{d.code}</p>
            </div>
            <div className="flex gap-1">
              <button onClick={() => { setEditing(d); setF(d); setShowForm(true) }} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><Edit3 className="w-3.5 h-3.5" /></button>
              <button onClick={() => deleteMut.mutate(d.id)} className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function DesignationsManager() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [f, setF] = useState<any>({})

  const { data: desigs } = useQuery({ queryKey: ['desigs'], queryFn: () => hrAPI.designations.list().then(r => r.data) })
  const { data: depts } = useQuery({ queryKey: ['depts'], queryFn: () => hrAPI.departments.list().then(r => r.data) })
  const createMut = useMutation({
    mutationFn: (d: any) => editing ? hrAPI.designations.update(editing.id, d) : hrAPI.designations.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['desigs'] }); setShowForm(false); setEditing(null); toast.success('Saved') },
  })
  const deleteMut = useMutation({ mutationFn: (id: string) => hrAPI.designations.delete(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['desigs'] }); toast.success('Deleted') } })

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => { setEditing(null); setF({}); setShowForm(true) }} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm"><Plus className="w-4 h-4" /> Add Designation</button>
      </div>
      {showForm && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-20" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b"><h3 className="font-bold">Designation</h3></div>
            <div className="p-5 space-y-3">
              <input value={f.name || ''} onChange={e => setF({...f, name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Name" />
              <select value={f.department_id || ''} onChange={e => setF({...f, department_id: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm"><option value="">Department</option>{depts?.items?.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
              <button onClick={() => createMut.mutate(f)} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium">Save</button>
            </div>
          </div>
        </div>
      )}
      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
            <tr><th className="text-left px-4 py-3">Name</th><th className="text-left px-4 py-3">Department</th><th className="text-right px-4 py-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y">
            {desigs?.items?.map((d: any) => (
              <tr key={d.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{d.name}</td>
                <td className="px-4 py-3 text-gray-500">{d.department_name}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setEditing(d); setF(d); setShowForm(true) }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit3 className="w-4 h-4" /></button>
                  <button onClick={() => deleteMut.mutate(d.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function ShiftsManager() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [f, setF] = useState<any>({ name: '', start_time: '09:00', end_time: '17:00', late_threshold_minutes: 15 })

  const { data: shifts } = useQuery({ queryKey: ['shifts-list'], queryFn: () => hrAPI.shifts.list().then(r => r.data) })
  const createMut = useMutation({
    mutationFn: (d: any) => hrAPI.shifts.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['shifts-list'] }); setShowForm(false); toast.success('Created') },
  })
  const deleteMut = useMutation({ mutationFn: (id: string) => hrAPI.shifts.delete(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['shifts-list'] }); toast.success('Deleted') } })

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => setShowForm(true)} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm"><Plus className="w-4 h-4" /> Add Shift</button>
      </div>
      {showForm && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-20" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b"><h3 className="font-bold">Shift</h3></div>
            <div className="p-5 space-y-3">
              <input value={f.name} onChange={e => setF({...f, name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Shift Name" />
              <div className="grid grid-cols-2 gap-2">
                <div><label className="text-xs text-gray-500">Start</label><input type="time" value={f.start_time} onChange={e => setF({...f, start_time: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="text-xs text-gray-500">End</label><input type="time" value={f.end_time} onChange={e => setF({...f, end_time: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
              </div>
              <input type="number" value={f.late_threshold_minutes} onChange={e => setF({...f, late_threshold_minutes: parseInt(e.target.value) || 15})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Late Threshold (min)" />
              <button onClick={() => createMut.mutate(f)} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium">Save</button>
            </div>
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {shifts?.items?.map((s: any) => (
          <div key={s.id} className="bg-white rounded-xl border p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="font-medium text-sm">{s.name}</p>
              <button onClick={() => deleteMut.mutate(s.id)} className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
            <p className="text-xs text-gray-500">{s.start_time} - {s.end_time}</p>
            <p className="text-xs text-gray-400">Late after {s.late_threshold_minutes}min</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function HolidaysManager() {
  const qc = useQueryClient()
  const [year, setYear] = useState(new Date().getFullYear())
  const [showForm, setShowForm] = useState(false)
  const [f, setF] = useState<any>({ name: '', date: '', year: new Date().getFullYear(), type: 'public' })

  const { data: holidays } = useQuery({ queryKey: ['holidays', year], queryFn: () => hrAPI.holidays.list({ year }).then(r => r.data) })
  const createMut = useMutation({
    mutationFn: (d: any) => hrAPI.holidays.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['holidays'] }); setShowForm(false); toast.success('Added') },
  })
  const deleteMut = useMutation({ mutationFn: (id: string) => hrAPI.holidays.delete(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['holidays'] }); toast.success('Deleted') } })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <select value={year} onChange={e => setYear(parseInt(e.target.value))} className="border rounded-lg px-3 py-2 text-sm">
          {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm"><Plus className="w-4 h-4" /> Add Holiday</button>
      </div>
      {showForm && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-20" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b"><h3 className="font-bold">Holiday</h3></div>
            <div className="p-5 space-y-3">
              <input value={f.name} onChange={e => setF({...f, name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Holiday Name" />
              <input type="date" value={f.date} onChange={e => setF({...f, date: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" />
              <select value={f.type} onChange={e => setF({...f, type: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="public">Public</option><option value="religious">Religious</option><option value="special">Special</option><option value="company">Company</option>
              </select>
              <button onClick={() => createMut.mutate(f)} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium">Save</button>
            </div>
          </div>
        </div>
      )}
      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
            <tr><th className="text-left px-4 py-3">Date</th><th className="text-left px-4 py-3">Name</th><th className="text-left px-4 py-3">Type</th><th className="text-right px-4 py-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y">
            {holidays?.items?.map((h: any) => (
              <tr key={h.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-xs font-mono">{h.date}</td>
                <td className="px-4 py-3 font-medium">{h.name}</td>
                <td className="px-4 py-3"><span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 capitalize">{h.type}</span></td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => deleteMut.mutate(h.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
