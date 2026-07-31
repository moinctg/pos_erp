'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { productsAPI } from '@/lib/api'
import { toast } from 'sonner'
import { X, Plus, Trash2, Package, AlertTriangle } from 'lucide-react'

interface Props {
  productId: string
  productName: string
  onClose: () => void
}

export default function BOMManager({ productId, productName, onClose }: Props) {
  const queryClient = useQueryClient()
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ component_id: '', quantity: 1, wastage_percent: 0, notes: '' })
  const [checkQty, setCheckQty] = useState(1)

  const { data: bom, isLoading } = useQuery({
    queryKey: ['bom', productId],
    queryFn: () => productsAPI.bom.list(productId).then(r => r.data),
  })

  const { data: products } = useQuery({
    queryKey: ['products-select'],
    queryFn: () => productsAPI.list({ size: 200 }).then(r => r.data),
  })

  const { data: checkResult, refetch: checkAvail } = useQuery({
    queryKey: ['bom-check', productId, checkQty],
    queryFn: () => productsAPI.bom.check(productId, checkQty).then(r => r.data),
    enabled: false,
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => productsAPI.bom.create(productId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bom', productId] })
      setShowAdd(false)
      setForm({ component_id: '', quantity: 1, wastage_percent: 0, notes: '' })
      toast.success('Component added to BOM')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to add component'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productsAPI.bom.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bom', productId] })
      toast.success('Component removed')
    },
  })

  const productList: any[] = products?.items || []

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h3 className="font-semibold text-gray-900">BOM / Kit Manager</h3>
            <p className="text-sm text-gray-500">{productName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-4 space-y-4">
          {isLoading ? (
            <p className="text-center text-gray-400 py-4">Loading...</p>
          ) : bom?.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No BOM defined. Add components that make up this product.</p>
              <p className="text-xs mt-1">When sold, stock is deducted from components automatically.</p>
            </div>
          ) : (
            <table className="data-table w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-3 py-2">Component</th>
                  <th className="text-right px-3 py-2">Qty</th>
                  <th className="text-right px-3 py-2">Wastage %</th>
                  <th className="text-left px-3 py-2">Notes</th>
                  <th className="text-center px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {bom?.map((b: any) => (
                  <tr key={b.id} className="border-b">
                    <td className="px-3 py-2">
                      <div className="font-medium">{b.component_name}</div>
                      <div className="text-xs text-gray-400">{b.component_sku}</div>
                    </td>
                    <td className="px-3 py-2 text-right">{b.quantity}</td>
                    <td className="px-3 py-2 text-right">{b.wastage_percent}%</td>
                    <td className="px-3 py-2 text-xs text-gray-500">{b.notes || '-'}</td>
                    <td className="px-3 py-2 text-center">
                      <button onClick={() => { if (confirm('Remove component?')) deleteMutation.mutate(b.id) }}
                        className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {showAdd ? (
            <div className="border rounded-lg p-4 space-y-3 bg-gray-50">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Component Product</label>
                  <select value={form.component_id} onChange={e => setForm({ ...form, component_id: e.target.value })} className="input-field text-sm">
                    <option value="">Select product</option>
                    {productList.filter((p: any) => p.id !== productId).map((p: any) => (
                      <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Quantity Needed</label>
                  <input type="number" step="0.01" min="0.01" value={form.quantity} onChange={e => setForm({ ...form, quantity: +e.target.value })} className="input-field text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Wastage %</label>
                  <input type="number" step="0.1" min="0" value={form.wastage_percent} onChange={e => setForm({ ...form, wastage_percent: +e.target.value })} className="input-field text-sm" placeholder="e.g. 5 = 5%" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Notes</label>
                  <input type="text" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="input-field text-sm" />
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => createMutation.mutate(form)} disabled={!form.component_id || createMutation.isPending}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
                  {createMutation.isPending ? 'Adding...' : 'Add Component'}
                </button>
                <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 border rounded-lg text-sm hover:bg-gray-50">Cancel</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm hover:bg-gray-50 w-full justify-center">
              <Plus className="w-4 h-4" /> Add Component
            </button>
          )}

          {bom && bom.length > 0 && (
            <div className="border rounded-lg p-4 space-y-2 bg-yellow-50">
              <h4 className="font-medium text-sm flex items-center gap-1"><AlertTriangle className="w-4 h-4" /> Availability Check</h4>
              <div className="flex items-center gap-2">
                <input type="number" min="1" value={checkQty} onChange={e => setCheckQty(+e.target.value)} className="input-field text-sm w-24" />
                <button onClick={() => checkAvail()} className="px-3 py-1.5 bg-yellow-600 text-white rounded-lg text-sm hover:bg-yellow-700">Check Stock</button>
              </div>
              {checkResult && (
                <div className="text-sm space-y-1">
                  <p>Can make <strong>{checkResult.can_make}</strong> units{checkResult.limiting_component ? ` (limited by: ${checkResult.limiting_component})` : ''}</p>
                  <div className="text-xs space-y-0.5 text-gray-600">
                    {checkResult.components?.map((c: any) => (
                      <p key={c.component_id}>{c.component_name}: need {c.needed_total}, have {c.available}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800">
            <strong>How it works:</strong> When a kit/BOM product is sold at POS or ordered, stock is deducted from
            each component (not from the kit itself). Wastage % adds buffer (e.g., 5% = need 1.05 units per kit).
          </div>
        </div>
      </div>
    </div>
  )
}
