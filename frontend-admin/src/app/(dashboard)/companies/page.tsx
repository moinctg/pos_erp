'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { companiesAPI } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import { Building2, Plus, Edit2, Globe, Phone, Mail } from 'lucide-react'

export default function CompaniesPage() {
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({
    code: '', name: '', name_bn: '', legal_name: '', legal_name_bn: '',
    address: '', address_bn: '', phone: '', mobile: '', email: '', website: '',
    currency: 'BDT', tax_id: '', bin: '', barcode_format: 'CODE128',
  })

  const { data: companies } = useQuery({
    queryKey: ['companies'],
    queryFn: () => companiesAPI.list().then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => companiesAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] })
      setShowForm(false)
      resetForm()
      toast.success('Company created')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => companiesAPI.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] })
      setEditingId(null)
      resetForm()
      toast.success('Company updated')
    },
  })

  const resetForm = () => setForm({
    code: '', name: '', name_bn: '', legal_name: '', legal_name_bn: '',
    address: '', address_bn: '', phone: '', mobile: '', email: '', website: '',
    currency: 'BDT', tax_id: '', bin: '', barcode_format: 'CODE128',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: form })
    } else {
      createMutation.mutate(form)
    }
  }

  const startEdit = (c: any) => {
    setEditingId(c.id)
    setForm({
      code: c.code || '', name: c.name || '', name_bn: c.name_bn || '', legal_name: c.legal_name || '',
      legal_name_bn: c.legal_name_bn || '', address: c.address || '', address_bn: c.address_bn || '',
      phone: c.phone || '', mobile: c.mobile || '', email: c.email || '', website: c.website || '',
      currency: c.currency || 'BDT', tax_id: c.tax_id || '', bin: c.bin || '', barcode_format: c.barcode_format || 'CODE128',
    })
    setShowForm(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Companies</h1>
        <button onClick={() => { setShowForm(!showForm); setEditingId(null); resetForm() }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
          <Plus className="w-4 h-4" /> Add Company
        </button>
      </div>

      {showForm && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4">{editingId ? 'Edit Company' : 'New Company'}</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Code *</label>
              <input type="text" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name (English) *</label>
              <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name (Bangla)</label>
              <input type="text" value={form.name_bn} onChange={e => setForm({ ...form, name_bn: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Legal Name</label>
              <input type="text" value={form.legal_name} onChange={e => setForm({ ...form, legal_name: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input type="text" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mobile</label>
              <input type="text" value={form.mobile} onChange={e => setForm({ ...form, mobile: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
              <input type="text" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
              <input type="text" value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tax ID</label>
              <input type="text" value={form.tax_id} onChange={e => setForm({ ...form, tax_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">BIN</label>
              <input type="text" value={form.bin} onChange={e => setForm({ ...form, bin: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
            </div>
            <div className="md:col-span-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <input type="text" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
            </div>
            <div className="md:col-span-3 flex gap-2">
              <button type="submit" disabled={createMutation.isPending || updateMutation.isPending}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50">
                {editingId ? 'Update' : 'Create'} Company
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditingId(null); resetForm() }}
                className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {companies?.map((c: any) => (
          <Card key={c.id} className="p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{c.name}</h3>
                  <p className="text-xs text-gray-400">{c.code}</p>
                </div>
              </div>
              <button onClick={() => startEdit(c)} className="p-1 text-gray-400 hover:text-blue-600">
                <Edit2 className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5 text-sm text-gray-600">
              {c.phone && <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-gray-400" />{c.phone}</div>}
              {c.email && <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-gray-400" />{c.email}</div>}
              {c.website && <div className="flex items-center gap-2"><Globe className="w-3.5 h-3.5 text-gray-400" />{c.website}</div>}
            </div>
            <div className="mt-3 pt-3 border-t text-xs text-gray-400 flex justify-between">
              <span>{c.currency}</span>
              <span>{c.is_active ? 'Active' : 'Inactive'}</span>
            </div>
          </Card>
        ))}
        {(!companies || companies.length === 0) && (
          <div className="col-span-full text-center py-12 text-gray-400">
            <Building2 className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No companies configured</p>
          </div>
        )}
      </div>
    </div>
  )
}
