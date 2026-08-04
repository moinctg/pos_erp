'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { promotionsAPI, productsAPI } from '@/lib/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import {
  Plus, Tag, Search, ToggleLeft, ToggleRight, Trash2, Percent,
  Layers, Sparkles, DollarSign,
} from 'lucide-react'

export default function PromotionsPage() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<'promotions' | 'tiered'>('promotions')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({
    name: '', description: '', promotion_type: 'percentage_discount', discount_value: 0,
    max_discount_amount: 0, min_purchase_amount: 0, apply_to: 'all_products',
    valid_from: '', valid_to: '', usage_limit: 0,
    product_ids: [] as string[], category_ids: [] as string[],
    bogo_buy_quantity: 0, bogo_free_quantity: 0,
  })

  const { data: promotions } = useQuery({
    queryKey: ['promotions', search],
    queryFn: () => promotionsAPI.list({ search: search || undefined }).then(r => r.data.items),
  })

  const { data: tieredPricing } = useQuery({
    queryKey: ['tiered-pricing'],
    queryFn: () => promotionsAPI.tieredPricing.list().then(r => r.data),
    enabled: tab === 'tiered',
  })

  const { data: products } = useQuery({
    queryKey: ['products-for-promo'],
    queryFn: () => productsAPI.list({ size: 200 }).then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => promotionsAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promotions'] })
      setShowForm(false); resetForm()
      toast.success('Promotion created')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => promotionsAPI.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promotions'] })
      setShowForm(false); setEditingId(null); resetForm()
      toast.success('Promotion updated')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const toggleMutation = useMutation({
    mutationFn: (id: string) => promotionsAPI.toggle(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['promotions'] }); toast.success('Updated') },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => promotionsAPI.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['promotions'] }); toast.success('Deleted') },
  })

  const resetForm = () => {
    setForm({
      name: '', description: '', promotion_type: 'percentage_discount', discount_value: 0,
      max_discount_amount: 0, min_purchase_amount: 0, apply_to: 'all_products',
      valid_from: '', valid_to: '', usage_limit: 0,
      product_ids: [], category_ids: [], bogo_buy_quantity: 0, bogo_free_quantity: 0,
    })
  }

  const handleEdit = (p: any) => {
    setEditingId(p.id)
    setForm({
      name: p.name, description: p.description || '',
      promotion_type: p.promotion_type, discount_value: p.discount_value,
      max_discount_amount: p.max_discount_amount || 0, min_purchase_amount: p.min_purchase_amount || 0,
      apply_to: p.apply_to, valid_from: p.valid_from?.split('T')[0] || '',
      valid_to: p.valid_to?.split('T')[0] || '', usage_limit: p.usage_limit || 0,
      product_ids: p.product_ids || [], category_ids: p.category_ids || [],
      bogo_buy_quantity: p.bogo_buy_quantity || 0, bogo_free_quantity: p.bogo_free_quantity || 0,
    })
    setShowForm(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: form })
    } else {
      createMutation.mutate(form)
    }
  }

  const promoTypeLabel = (t: string) => {
    const labels: Record<string, string> = {
      percentage_discount: '% Discount', fixed_discount: 'Fixed Discount',
      bogo: 'BOGO', bundle: 'Bundle',
    }
    return labels[t] || t
  }

  const promoTypeIcon = (t: string) => {
    if (t === 'percentage_discount') return <Percent className="w-4 h-4 text-blue-500" />
    if (t === 'fixed_discount') return <DollarSign className="w-4 h-4 text-green-500" />
    if (t === 'bogo') return <Layers className="w-4 h-4 text-orange-500" />
    return <Sparkles className="w-4 h-4 text-purple-500" />
  }

  // Tiered Pricing States
  const [tierForm, setTierForm] = useState({ product_id: '', min_quantity: 1, max_quantity: 0, unit_price: 0, discount_percent: 0 })
  const [showTierForm, setShowTierForm] = useState(false)
  const [editTierId, setEditTierId] = useState<string | null>(null)

  const createTierMutation = useMutation({
    mutationFn: (data: any) => promotionsAPI.tieredPricing.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tiered-pricing'] })
      setShowTierForm(false); setTierForm({ product_id: '', min_quantity: 1, max_quantity: 0, unit_price: 0, discount_percent: 0 })
      toast.success('Tier created')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const updateTierMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => promotionsAPI.tieredPricing.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tiered-pricing'] })
      setShowTierForm(false); setEditTierId(null); setTierForm({ product_id: '', min_quantity: 1, max_quantity: 0, unit_price: 0, discount_percent: 0 })
      toast.success('Tier updated')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const deleteTierMutation = useMutation({
    mutationFn: (id: string) => promotionsAPI.tieredPricing.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['tiered-pricing'] }); toast.success('Tier deleted') },
  })

  const handleTierSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (editTierId) {
      updateTierMutation.mutate({ id: editTierId, data: tierForm })
    } else {
      createTierMutation.mutate(tierForm)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Promotions & Pricing</h1>
        <div className="flex items-center gap-2">
          <div className="flex bg-gray-100 rounded-lg p-1 text-sm">
            <button onClick={() => setTab('promotions')}
              className={`px-3 py-1.5 rounded-md transition ${tab === 'promotions' ? 'bg-white shadow-sm font-medium' : 'text-gray-600'}`}>
              <Tag className="w-4 h-4 inline mr-1" />Promotions
            </button>
            <button onClick={() => setTab('tiered')}
              className={`px-3 py-1.5 rounded-md transition ${tab === 'tiered' ? 'bg-white shadow-sm font-medium' : 'text-gray-600'}`}>
              <Layers className="w-4 h-4 inline mr-1" />Tiered Pricing
            </button>
          </div>
        </div>
      </div>

      {tab === 'promotions' && (
        <>
          <div className="flex items-center justify-between">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="text" placeholder="Search promotions..." value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-10 pr-4 py-2 border rounded-lg text-sm w-80 focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <button onClick={() => { setShowForm(!showForm); setEditingId(null); resetForm() }}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
              <Plus className="w-4 h-4" /> Create Promotion
            </button>
          </div>

          {showForm && (
            <Card className="p-6">
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                  <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" rows={2} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select value={form.promotion_type} onChange={e => setForm({ ...form, promotion_type: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                    <option value="percentage_discount">Percentage Discount</option>
                    <option value="fixed_discount">Fixed Discount</option>
                    <option value="bogo">BOGO (Buy One Get One)</option>
                    <option value="bundle">Bundle</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Discount Value *</label>
                  <input type="number" step="0.01" value={form.discount_value} onChange={e => setForm({ ...form, discount_value: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Max Discount (0 = none)</label>
                  <input type="number" step="0.01" value={form.max_discount_amount} onChange={e => setForm({ ...form, max_discount_amount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Apply To</label>
                  <select value={form.apply_to} onChange={e => setForm({ ...form, apply_to: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                    <option value="all_products">All Products</option>
                    <option value="specific_products">Specific Products</option>
                    <option value="specific_categories">Specific Categories</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Min Purchase (0 = none)</label>
                  <input type="number" step="0.01" value={form.min_purchase_amount} onChange={e => setForm({ ...form, min_purchase_amount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Usage Limit (0 = unlimited)</label>
                  <input type="number" value={form.usage_limit} onChange={e => setForm({ ...form, usage_limit: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Valid From *</label>
                  <input type="date" value={form.valid_from} onChange={e => setForm({ ...form, valid_from: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Valid To *</label>
                  <input type="date" value={form.valid_to} onChange={e => setForm({ ...form, valid_to: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required />
                </div>
                {form.promotion_type === 'bogo' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Buy Qty</label>
                      <input type="number" value={form.bogo_buy_quantity} onChange={e => setForm({ ...form, bogo_buy_quantity: parseInt(e.target.value) || 0 })}
                        className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Free Qty</label>
                      <input type="number" value={form.bogo_free_quantity} onChange={e => setForm({ ...form, bogo_free_quantity: parseInt(e.target.value) || 0 })}
                        className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                  </>
                )}
                {form.apply_to === 'specific_products' && (
                  <div className="md:col-span-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Products (select)</label>
                    <select multiple size={4} value={form.product_ids} onChange={e => setForm({ ...form, product_ids: Array.from(e.target.selectedOptions, o => o.value) })}
                      className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                      {products?.items?.map((p: any) => (
                        <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="md:col-span-3 flex gap-2">
                  <button type="submit" disabled={createMutation.isPending || updateMutation.isPending}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50">
                    {createMutation.isPending || updateMutation.isPending ? 'Saving...' : editingId ? 'Update Promotion' : 'Create Promotion'}
                  </button>
                  <button type="button" onClick={() => { setShowForm(false); setEditingId(null); resetForm() }}
                    className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
                </div>
              </form>
            </Card>
          )}

          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Promotion</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Value</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Valid</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">Usage</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Applies To</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">Active</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {promotions?.map((p: any) => (
                    <tr key={p.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="font-medium">{p.name}</div>
                        {p.description && <div className="text-xs text-gray-400 truncate max-w-[200px]">{p.description}</div>}
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-1">
                          {promoTypeIcon(p.promotion_type)}
                          {promoTypeLabel(p.promotion_type)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {p.promotion_type === 'percentage_discount' ? `${p.discount_value}%` : formatCurrency(p.discount_value)}
                        {p.max_discount_amount > 0 && <span className="text-xs text-gray-400 ml-1">(max {formatCurrency(p.max_discount_amount)})</span>}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div>{formatDate(p.valid_from)}</div>
                        <div className="text-gray-400">to {formatDate(p.valid_to)}</div>
                      </td>
                      <td className="px-4 py-3 text-center">{p.used_count}/{p.usage_limit || '∞'}</td>
                      <td className="px-4 py-3 text-xs">
                        {p.apply_to === 'all_products' ? 'All Products' :
                         p.apply_to === 'specific_products' ? `${p.product_ids?.length || 0} products` :
                         `${p.category_ids?.length || 0} categories`}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => toggleMutation.mutate(p.id)} className="hover:opacity-70">
                          {p.is_active ? <ToggleRight className="w-5 h-5 text-green-500" /> : <ToggleLeft className="w-5 h-5 text-gray-400" />}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex gap-1 justify-end">
                          <button onClick={() => handleEdit(p)}
                            className="p-1 text-blue-500 hover:bg-blue-50 rounded">
                            <Tag className="w-4 h-4" />
                          </button>
                          <button onClick={() => deleteMutation.mutate(p.id)}
                            className="p-1 text-red-500 hover:bg-red-50 rounded">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {(!promotions || promotions.length === 0) && (
                    <tr><td colSpan={8} className="text-center py-8 text-gray-400">No promotions yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {tab === 'tiered' && (
        <>
          <div className="flex justify-end">
            <button onClick={() => { setShowTierForm(!showTierForm); setEditTierId(null); setTierForm({ product_id: '', min_quantity: 1, max_quantity: 0, unit_price: 0, discount_percent: 0 }) }}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
              <Plus className="w-4 h-4" /> Add Tier
            </button>
          </div>

          {showTierForm && (
            <Card className="p-6">
              <form onSubmit={handleTierSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Product *</label>
                  <select value={tierForm.product_id} onChange={e => setTierForm({ ...tierForm, product_id: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required>
                    <option value="">Select product</option>
                    {products?.items?.map((p: any) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Min Qty</label>
                  <input type="number" value={tierForm.min_quantity} onChange={e => setTierForm({ ...tierForm, min_quantity: parseFloat(e.target.value) || 1 })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Max Qty (0 = any)</label>
                  <input type="number" value={tierForm.max_quantity} onChange={e => setTierForm({ ...tierForm, max_quantity: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unit Price</label>
                  <input type="number" step="0.01" value={tierForm.unit_price} onChange={e => setTierForm({ ...tierForm, unit_price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Discount %</label>
                  <input type="number" step="0.1" value={tierForm.discount_percent} onChange={e => setTierForm({ ...tierForm, discount_percent: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div className="md:col-span-5 flex gap-2">
                  <button type="submit" disabled={createTierMutation.isPending}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50">
                    {createTierMutation.isPending ? 'Saving...' : editTierId ? 'Update' : 'Create'}
                  </button>
                  <button type="button" onClick={() => { setShowTierForm(false); setEditTierId(null) }}
                    className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
                </div>
              </form>
            </Card>
          )}

          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Product</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">Min Qty</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">Max Qty</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Unit Price</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Discount %</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">Active</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tieredPricing?.map((t: any) => (
                    <tr key={t.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">
                        {products?.items?.find((p: any) => p.id === t.product_id)?.name || t.product_id}
                      </td>
                      <td className="px-4 py-3 text-center">{t.min_quantity}</td>
                      <td className="px-4 py-3 text-center">{t.max_quantity || 'Any'}</td>
                      <td className="px-4 py-3 text-right">{t.unit_price ? formatCurrency(t.unit_price) : '-'}</td>
                      <td className="px-4 py-3 text-right">{t.discount_percent ? `${t.discount_percent}%` : '-'}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-block w-2 h-2 rounded-full ${t.is_active ? 'bg-green-500' : 'bg-gray-300'}`} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => deleteTierMutation.mutate(t.id)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {(!tieredPricing || tieredPricing.length === 0) && (
                    <tr><td colSpan={7} className="text-center py-8 text-gray-400">No tiered pricing yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
