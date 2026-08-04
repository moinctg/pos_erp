'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { usersAPI, membersAPI, customersAPI } from '@/lib/api'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import { Search, Plus, UserCheck, UserX, Shield, Edit3, Trash2, Users, ShoppingBag, Contact, Store } from 'lucide-react'

const ROLE_BADGES: Record<string, string> = {
  admin: 'bg-red-100 text-red-800',
  manager: 'bg-purple-100 text-purple-800',
  cashier: 'bg-blue-100 text-blue-800',
  accountant: 'bg-green-100 text-green-800',
  inventory: 'bg-yellow-100 text-yellow-800',
  delivery: 'bg-orange-100 text-orange-800',
  customer: 'bg-teal-100 text-teal-800',
  member: 'bg-indigo-100 text-indigo-800',
}

const MEMBER_STATUS_BADGES: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  active: 'bg-green-100 text-green-800',
  suspended: 'bg-red-100 text-red-800',
  terminated: 'bg-gray-100 text-gray-800',
}

const STAFF_ROLES = ['admin', 'manager', 'cashier', 'accountant', 'inventory', 'delivery']

type Tab = 'staff' | 'customers' | 'members' | 'pos_customers'

const EMPTY_STAFF_FORM = { username: '', email: '', password: '', full_name: '', phone: '', role: 'cashier' }
const EMPTY_CUSTOMER_FORM = { username: '', email: '', password: '', full_name: '', phone: '' }
const EMPTY_MEMBER_FORM = { full_name: '', phone: '', email: '', gender: '', present_address: '', occupation: '' }

export default function UsersPage() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<Tab>('staff')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [editingUser, setEditingUser] = useState<any>(null)
  const [editingMember, setEditingMember] = useState<any>(null)
  const [formData, setFormData] = useState<any>(EMPTY_STAFF_FORM)

  const { data, isLoading } = useQuery({
    queryKey: ['users', page, search],
    queryFn: () => usersAPI.list({ page, size: 20, search, exclude_role: 'customer' }).then((r) => r.data),
  })

  const customersQuery = useQuery({
    queryKey: ['users-customers', page, search],
    queryFn: () => usersAPI.list({ page, size: 20, search, role: 'customer' }).then((r) => r.data),
    enabled: tab === 'customers',
  })

  const membersQuery = useQuery({
    queryKey: ['users-members', page, search],
    queryFn: () => membersAPI.list({ page, size: 20, search }).then((r) => r.data),
    enabled: tab === 'members',
  })

  const posCustomersQuery = useQuery({
    queryKey: ['pos-customers', page, search],
    queryFn: () => customersAPI.list({ page, size: 20, search }).then((r) => r.data),
    enabled: tab === 'pos_customers',
  })

  const rolesQuery = useQuery({
    queryKey: ['roles'],
    queryFn: () => usersAPI.roles().then((r) => r.data.roles),
  })

  const suggestQuery = useQuery({
    queryKey: ['user-suggest', search],
    queryFn: async () => {
      const [usersRes, membersRes, customersRes] = await Promise.all([
        usersAPI.list({ page: 1, size: 8, search }),
        membersAPI.list({ page: 1, size: 8, search }),
        customersAPI.list({ page: 1, size: 8, search }),
      ])
      return {
        users: usersRes.data.items || [],
        members: membersRes.data.items || [],
        customers: customersRes.data.items || [],
      }
    },
    enabled: search.trim().length > 0 && !showForm,
  })

  const createUserMutation = useMutation({
    mutationFn: (data: any) => usersAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['users-customers'] })
      queryClient.invalidateQueries({ queryKey: ['user-suggest'] })
      setShowForm(false)
      setEditingUser(null)
      setFormData(EMPTY_STAFF_FORM)
      toast.success(tab === 'customers' ? 'Customer created' : 'User created')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const createMemberMutation = useMutation({
    mutationFn: (data: any) => membersAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users-members'] })
      queryClient.invalidateQueries({ queryKey: ['user-suggest'] })
      setShowForm(false)
      setEditingMember(null)
      setFormData(EMPTY_MEMBER_FORM)
      toast.success('Member created')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => usersAPI.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['users-customers'] })
      queryClient.invalidateQueries({ queryKey: ['user-suggest'] })
      setShowForm(false)
      setEditingUser(null)
      toast.success('User updated')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const updateMemberMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => membersAPI.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users-members'] })
      queryClient.invalidateQueries({ queryKey: ['user-suggest'] })
      setShowForm(false)
      setEditingMember(null)
      toast.success('Member updated')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => usersAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['users-customers'] })
      toast.success('User deleted')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const toggleMutation = useMutation({
    mutationFn: (user: any) => usersAPI.update(user.id, { is_active: !user.is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['users-customers'] })
      toast.success('User updated')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (tab === 'members') {
      if (editingMember) {
        const { full_name, phone, email, gender, present_address, occupation } = formData as any
        updateMemberMutation.mutate({ id: editingMember.id, data: { full_name, phone, email, gender, present_address, occupation } })
      } else {
        createMemberMutation.mutate(formData)
      }
      return
    }
    if (editingUser) {
      const { password, ...data } = formData
      updateMutation.mutate({ id: editingUser.id, data: password ? formData : data })
    } else {
      createUserMutation.mutate(tab === 'customers' ? { ...formData, role: 'customer' } : formData)
    }
  }

  const openAddForm = () => {
    setEditingUser(null)
    setEditingMember(null)
    setFormData(tab === 'staff' ? EMPTY_STAFF_FORM : tab === 'customers' ? EMPTY_CUSTOMER_FORM : EMPTY_MEMBER_FORM)
    setShowForm(true)
  }

  const startEdit = (user: any) => {
    setEditingUser(user)
    setEditingMember(null)
    setFormData({
      username: user.username, email: user.email, password: '',
      full_name: user.full_name, phone: user.phone || '', role: user.role,
    })
    setShowForm(true)
  }

  const startEditMember = (m: any) => {
    setEditingMember(m)
    setEditingUser(null)
    setFormData({
      full_name: m.full_name, phone: m.phone, email: m.email || '',
      gender: m.gender || '', present_address: m.present_address || '', occupation: m.occupation || '',
    })
    setShowForm(true)
  }

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Delete user "${name}"?`)) deleteMutation.mutate(id)
  }

  const switchTab = (t: Tab) => {
    setTab(t)
    setSearch('')
    setPage(1)
    setShowForm(false)
  }

  const formField = (label: string, key: string, type: string = 'text', required = false, extra?: any) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}{required && ' *'}</label>
      <input
        type={type}
        value={(formData as any)[key] || ''}
        onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
        required={required}
        {...extra}
      />
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
        {tab !== 'pos_customers' && (
          <button onClick={openAddForm}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
            <Plus className="w-4 h-4" /> Add {tab === 'staff' ? 'User' : tab === 'customers' ? 'Customer' : 'Member'}
          </button>
        )}
      </div>

      <div className="flex gap-2 border-b">
        <button onClick={() => switchTab('staff')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition ${tab === 'staff' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
          <Users className="w-4 h-4" /> POS ERP Staff
        </button>
        <button onClick={() => switchTab('customers')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition ${tab === 'customers' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
          <ShoppingBag className="w-4 h-4" /> eCommerce Customers
        </button>
        <button onClick={() => switchTab('pos_customers')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition ${tab === 'pos_customers' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
          <Store className="w-4 h-4" /> POS Customers
        </button>
        <button onClick={() => switchTab('members')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition ${tab === 'members' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
          <Contact className="w-4 h-4" /> POS Members
        </button>
      </div>

      {showForm && (
        <Card className="p-6">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {tab === 'staff' && (
              <>
                {formField('Username', 'username', 'text', true)}
                {formField('Email', 'email', 'email', true)}
                {formField('Password', 'password', 'password', !editingUser, { placeholder: editingUser ? 'Leave blank to keep current' : '' })}
                {formField('Full Name', 'full_name', 'text', true)}
                {formField('Phone', 'phone')}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                  <select value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500">
                    {(rolesQuery.data || []).filter((r: string) => STAFF_ROLES.includes(r)).map((r: string) => (
                      <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
                    ))}
                  </select>
                </div>
              </>
            )}
            {tab === 'customers' && (
              <>
                {formField('Username', 'username', 'text', true)}
                {formField('Email', 'email', 'email', true)}
                {formField('Password', 'password', 'password', !editingUser, { placeholder: editingUser ? 'Leave blank to keep current' : '' })}
                {formField('Full Name', 'full_name', 'text', true)}
                {formField('Phone', 'phone', 'text', true)}
                <div className="flex items-end">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-teal-100 text-teal-800">
                    <ShoppingBag className="w-3 h-3" /> eCommerce Customer
                  </span>
                </div>
              </>
            )}
      {tab === 'pos_customers' && (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Customer ID</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Name</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Phone</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Address</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Total Purchases</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Orders</th>
                </tr>
              </thead>
              <tbody>
                {posCustomersQuery.isLoading ? (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-400">Loading...</td></tr>
                ) : posCustomersQuery.data?.items?.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-400">No POS customers yet — they are saved automatically when a customer gives their info at checkout</td></tr>
                ) : (
                  posCustomersQuery.data?.items?.map((c: any) => (
                    <tr key={c.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs">{c.customer_id}</td>
                      <td className="px-4 py-3 font-medium">{c.name}</td>
                      <td className="px-4 py-3">{c.phone || '-'}</td>
                      <td className="px-4 py-3 text-gray-500">{c.email || '-'}</td>
                      <td className="px-4 py-3 text-gray-500 max-w-[200px] truncate">{c.address || '-'}</td>
                      <td className="px-4 py-3 text-right">৳{(c.total_purchases || 0).toFixed(2)}</td>
                      <td className="px-4 py-3 text-center">{c.purchase_count || 0}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'members' && (
              <>
                {formField('Full Name', 'full_name', 'text', true)}
                {formField('Phone', 'phone', 'text', true)}
                {formField('Email', 'email', 'email')}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                  <select value={(formData as any).gender || ''} onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select...</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                {formField('Occupation', 'occupation')}
                {formField('Present Address', 'present_address')}
              </>
            )}
            <div className="md:col-span-3 flex gap-2">
              <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
                {editingUser || editingMember ? 'Update' : 'Create'}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditingUser(null); setEditingMember(null) }}
                className="px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">Cancel</button>
            </div>
          </form>
        </Card>
      )}

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          placeholder="Search by name, phone, email, or member ID..." className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />

        {!showForm && search.trim().length > 0 && (
          <Card className="absolute z-20 mt-1 w-full max-w-md max-h-80 overflow-y-auto shadow-xl">
            {suggestQuery.isLoading ? (
              <div className="px-4 py-3 text-sm text-gray-400">Searching...</div>
            ) : (suggestQuery.data?.users?.length === 0 && suggestQuery.data?.members?.length === 0 && suggestQuery.data?.customers?.length === 0) ? (
              <div className="px-4 py-3 text-sm text-gray-400">No matches found</div>
            ) : (
              <>
                {suggestQuery.data?.users?.map((u: any) => (
                  <button key={`u-${u.id}`} type="button" onClick={() => { setSearch(u.full_name || u.username); setPage(1); }}
                    className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-gray-50 border-b last:border-0">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-gray-800 truncate">{u.full_name}</div>
                      <div className="text-xs text-gray-400">{u.phone || u.email || u.username}</div>
                    </div>
                    <span className={`inline-flex shrink-0 items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${ROLE_BADGES[u.role] || 'bg-gray-100 text-gray-800'}`}>
                      <Shield className="w-3 h-3" />{u.role}
                    </span>
                  </button>
                ))}
                {suggestQuery.data?.customers?.map((c: any) => (
                  <button key={`c-${c.id}`} type="button" onClick={() => { setSearch(c.name || c.phone); setPage(1); }}
                    className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-gray-50 border-b last:border-0">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-gray-800 truncate">{c.name}</div>
                      <div className="text-xs text-gray-400">{c.phone} · {c.customer_id}</div>
                    </div>
                    <span className={`inline-flex shrink-0 items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-teal-100 text-teal-800`}>
                      <Store className="w-3 h-3" />POS Customer
                    </span>
                  </button>
                ))}
                {suggestQuery.data?.members?.map((m: any) => (
                  <button key={`m-${m.id}`} type="button" onClick={() => { setSearch(m.full_name || m.phone); setPage(1); }}
                    className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-gray-50 border-b last:border-0">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-gray-800 truncate">{m.full_name}</div>
                      <div className="text-xs text-gray-400">{m.phone} · {m.member_id}</div>
                    </div>
                    <span className={`inline-flex shrink-0 items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800`}>
                      <Contact className="w-3 h-3" />Member
                    </span>
                  </button>
                ))}
              </>
            )}
          </Card>
        )}
      </div>

      {tab === 'staff' && (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Username</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Full Name</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Phone</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Role</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Status</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-400">Loading...</td></tr>
                ) : data?.items?.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-400">No staff found</td></tr>
                ) : (
                  data?.items?.map((user: any) => (
                    <tr key={user.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs font-medium">{user.username}</td>
                      <td className="px-4 py-3">{user.full_name}</td>
                      <td className="px-4 py-3 text-gray-500">{user.email}</td>
                      <td className="px-4 py-3">{user.phone || '-'}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${ROLE_BADGES[user.role] || 'bg-gray-100 text-gray-800'}`}>
                          <Shield className="w-3 h-3" />{user.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => toggleMutation.mutate(user)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                            user.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                          {user.is_active ? <UserCheck className="w-3 h-3" /> : <UserX className="w-3 h-3" />}
                          {user.is_active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => startEdit(user)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded" title="Edit">
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDelete(user.id, user.full_name)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded" title="Delete">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'customers' && (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Username</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Full Name</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Phone</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Status</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customersQuery.isLoading ? (
                  <tr><td colSpan={6} className="text-center py-8 text-gray-400">Loading...</td></tr>
                ) : customersQuery.data?.items?.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-8 text-gray-400">No eCommerce customers found</td></tr>
                ) : (
                  customersQuery.data?.items?.map((u: any) => (
                    <tr key={u.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs font-medium">{u.username}</td>
                      <td className="px-4 py-3 font-medium">{u.full_name}</td>
                      <td className="px-4 py-3 text-gray-500">{u.email}</td>
                      <td className="px-4 py-3">{u.phone || '-'}</td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => toggleMutation.mutate(u)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                            u.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                          {u.is_active ? <UserCheck className="w-3 h-3" /> : <UserX className="w-3 h-3" />}
                          {u.is_active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => startEdit(u)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded" title="Edit">
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDelete(u.id, u.full_name)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded" title="Delete">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'members' && (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Member ID</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Name</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Phone</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Points</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Total Purchases</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Status</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {membersQuery.isLoading ? (
                  <tr><td colSpan={8} className="text-center py-8 text-gray-400">Loading...</td></tr>
                ) : membersQuery.data?.items?.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-8 text-gray-400">No members found</td></tr>
                ) : (
                  membersQuery.data?.items?.map((m: any) => (
                    <tr key={m.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs">{m.member_id}</td>
                      <td className="px-4 py-3 font-medium">{m.full_name}</td>
                      <td className="px-4 py-3">{m.phone}</td>
                      <td className="px-4 py-3 text-gray-500">{m.email || '-'}</td>
                      <td className="px-4 py-3 text-center">{m.loyalty_points || 0}</td>
                      <td className="px-4 py-3 text-right">৳{(m.total_purchases || 0).toFixed(2)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${MEMBER_STATUS_BADGES[m.status] || 'bg-gray-100 text-gray-800'}`}>
                          {m.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => startEditMember(m)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded" title="Edit">
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
