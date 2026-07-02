'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { storeAPI } from '@/lib/api'
import { getMemberToken } from '@/lib/utils'
import { MapPin, Plus, Pencil, Trash2, Check, Star } from 'lucide-react'
import { toast } from 'sonner'

interface Address {
  id: string; label?: string; recipient_name: string; recipient_phone: string
  address_line1: string; address_line2?: string; city: string; state?: string
  postal_code?: string; country: string; is_default: boolean; instructions?: string
}

const emptyForm = {
  label: '', recipient_name: '', recipient_phone: '', address_line1: '',
  address_line2: '', city: '', state: '', postal_code: '', country: 'Bangladesh',
  is_default: false, instructions: '',
}

export default function AddressesPage() {
  const router = useRouter()
  const [addresses, setAddresses] = useState<Address[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!getMemberToken()) { router.push('/login'); return }
    loadAddresses()
  }, [])

  const loadAddresses = async () => {
    try {
      const res = await storeAPI.addresses.list()
      setAddresses(res.data || [])
    } catch { toast.error('Failed to load addresses') }
    setLoading(false)
  }

  const openCreate = () => {
    setForm(emptyForm)
    setEditingId(null)
    setShowForm(true)
  }

  const openEdit = (addr: Address) => {
    setForm({
      label: addr.label || '', recipient_name: addr.recipient_name,
      recipient_phone: addr.recipient_phone, address_line1: addr.address_line1,
      address_line2: addr.address_line2 || '', city: addr.city,
      state: addr.state || '', postal_code: addr.postal_code || '',
      country: addr.country, is_default: addr.is_default,
      instructions: addr.instructions || '',
    })
    setEditingId(addr.id)
    setShowForm(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editingId) {
        const res = await storeAPI.addresses.update(editingId, form)
        setAddresses(prev => prev.map(a => a.id === editingId ? res.data : a))
        toast.success('Address updated')
      } else {
        const res = await storeAPI.addresses.create(form)
        setAddresses(prev => [...prev, res.data])
        toast.success('Address created')
      }
      setShowForm(false)
    } catch (err: any) { toast.error(err.response?.data?.detail || 'Failed to save') }
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this address?')) return
    try {
      await storeAPI.addresses.delete(id)
      setAddresses(prev => prev.filter(a => a.id !== id))
      toast.success('Address deleted')
    } catch { toast.error('Failed to delete') }
  }

  const setDefault = async (addr: Address) => {
    try {
      await storeAPI.addresses.update(addr.id, { is_default: true })
      setAddresses(prev => prev.map(a => ({ ...a, is_default: a.id === addr.id })))
      toast.success('Default address updated')
    } catch { toast.error('Failed to update') }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Header />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <MapPin className="w-6 h-6 text-blue-600" /> My Addresses
          </h1>
          <button onClick={openCreate} className="btn-primary text-sm flex items-center gap-1">
            <Plus className="w-4 h-4" /> Add Address
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="bg-white rounded-xl border p-6 mb-6 space-y-4">
            <h3 className="font-semibold">{editingId ? 'Edit Address' : 'New Address'}</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2"><label className="text-xs text-gray-500 block mb-1">Label (e.g. Home, Office)</label>
                <input value={form.label} onChange={e => setForm({...form, label: e.target.value})} className="input-field w-full" /></div>
              <div><label className="text-xs text-gray-500 block mb-1">Recipient Name *</label>
                <input value={form.recipient_name} onChange={e => setForm({...form, recipient_name: e.target.value})} className="input-field w-full" required /></div>
              <div><label className="text-xs text-gray-500 block mb-1">Phone *</label>
                <input value={form.recipient_phone} onChange={e => setForm({...form, recipient_phone: e.target.value})} className="input-field w-full" required /></div>
              <div className="col-span-2"><label className="text-xs text-gray-500 block mb-1">Address Line 1 *</label>
                <input value={form.address_line1} onChange={e => setForm({...form, address_line1: e.target.value})} className="input-field w-full" required /></div>
              <div className="col-span-2"><label className="text-xs text-gray-500 block mb-1">Address Line 2</label>
                <input value={form.address_line2} onChange={e => setForm({...form, address_line2: e.target.value})} className="input-field w-full" /></div>
              <div><label className="text-xs text-gray-500 block mb-1">City *</label>
                <input value={form.city} onChange={e => setForm({...form, city: e.target.value})} className="input-field w-full" required /></div>
              <div><label className="text-xs text-gray-500 block mb-1">Postal Code</label>
                <input value={form.postal_code} onChange={e => setForm({...form, postal_code: e.target.value})} className="input-field w-full" /></div>
              <div><label className="text-xs text-gray-500 block mb-1">Division</label>
                <input value={form.state} onChange={e => setForm({...form, state: e.target.value})} className="input-field w-full" /></div>
              <div><label className="text-xs text-gray-500 block mb-1">Country</label>
                <input value={form.country} onChange={e => setForm({...form, country: e.target.value})} className="input-field w-full" /></div>
              <div className="col-span-2">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.is_default} onChange={e => setForm({...form, is_default: e.target.checked})} />
                  Set as default address
                </label>
              </div>
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="btn-primary text-sm">{saving ? 'Saving...' : 'Save Address'}</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-ghost text-sm">Cancel</button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="text-center py-12 text-gray-400">Loading...</div>
        ) : addresses.length === 0 ? (
          <div className="text-center py-16">
            <MapPin className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 mb-4">No addresses saved yet</p>
            <button onClick={openCreate} className="btn-primary">Add Address</button>
          </div>
        ) : (
          <div className="space-y-4">
            {addresses.map(addr => (
              <div key={addr.id} className={`bg-white rounded-xl border p-5 ${addr.is_default ? 'ring-2 ring-blue-500' : ''}`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-gray-400" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{addr.recipient_name}</span>
                        {addr.label && <span className="text-xs bg-gray-100 px-2 py-0.5 rounded">{addr.label}</span>}
                        {addr.is_default && <Star className="w-4 h-4 text-blue-500 fill-blue-500" />}
                      </div>
                      <p className="text-sm text-gray-500">{addr.recipient_phone}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {!addr.is_default && (
                      <button onClick={() => setDefault(addr)} className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition"
                        title="Set as default"><Check className="w-4 h-4" /></button>
                    )}
                    <button onClick={() => openEdit(addr)} className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition"
                      title="Edit"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete(addr.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                      title="Delete"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <p className="text-sm text-gray-700 mt-2 pl-7">
                  {addr.address_line1}{addr.address_line2 ? `, ${addr.address_line2}` : ''}<br />
                  {addr.city}{addr.state ? `, ${addr.state}` : ''} {addr.postal_code}<br />
                  {addr.country}
                </p>
                {addr.instructions && <p className="text-xs text-gray-400 mt-1 pl-7">Note: {addr.instructions}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  )
}
