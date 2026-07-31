'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { productsAPI } from '@/lib/api'
import { toast } from 'sonner'
import { X, Plus, Trash2, Package } from 'lucide-react'

interface Props {
  productId: string
  productName: string
  onClose: () => void
}

export default function ProductUOMManager({ productId, productName, onClose }: Props) {
  const queryClient = useQueryClient()
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ uom_id: '', factor: 1, is_base: false, is_purchase_uom: false, selling_price: '' })

  const { data: uoms, isLoading } = useQuery({
    queryKey: ['product-uoms', productId],
    queryFn: () => productsAPI.uoms.list(productId).then(r => r.data),
  })

  const { data: unitsData } = useQuery({
    queryKey: ['units'],
    queryFn: () => productsAPI.units.list().then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => productsAPI.uoms.create(productId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['product-uoms', productId] })
      setShowAdd(false)
      setForm({ uom_id: '', factor: 1, is_base: false, is_purchase_uom: false, selling_price: '' })
      toast.success('UOM added')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to add UOM'),
  })

  const deleteMutation = useMutation({
    mutationFn: (uomId: string) => productsAPI.uoms.delete(uomId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['product-uoms', productId] })
      toast.success('UOM removed')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to delete UOM'),
  })

  const units: any[] = Array.isArray(unitsData) ? unitsData : (unitsData?.items || [])

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h3 className="font-semibold text-gray-900">UOM Manager</h3>
            <p className="text-sm text-gray-500">{productName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-4 space-y-3">
          {isLoading ? (
            <p className="text-center text-gray-400 py-4">Loading...</p>
          ) : uoms?.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No UOMs defined. Add the base UOM first.</p>
            </div>
          ) : (
            <table className="data-table w-full">
              <thead>
                <tr className="border-b bg-gray-50 text-xs">
                  <th className="text-left px-3 py-2">UOM</th>
                  <th className="text-right px-3 py-2">Factor</th>
                  <th className="text-center px-3 py-2">Base</th>
                  <th className="text-center px-3 py-2">Purchase</th>
                  <th className="text-right px-3 py-2">Price</th>
                  <th className="text-center px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {uoms?.map((u: any) => (
                  <tr key={u.id} className="border-b text-sm">
                    <td className="px-3 py-2">{u.uom_name} <span className="text-gray-400">({u.uom_short})</span></td>
                    <td className="px-3 py-2 text-right">{u.factor}x</td>
                    <td className="px-3 py-2 text-center">{u.is_base ? '✓' : '-'}</td>
                    <td className="px-3 py-2 text-center">{u.is_purchase_uom ? '✓' : '-'}</td>
                    <td className="px-3 py-2 text-right">{u.selling_price ? `৳${u.selling_price}` : '-'}</td>
                    <td className="px-3 py-2 text-center">
                      {!u.is_base && (
                        <button onClick={() => { if (confirm('Remove this UOM?')) deleteMutation.mutate(u.id) }}
                          className="p-1 text-red-500 hover:bg-red-50 rounded">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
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
                  <label className="block text-xs font-medium text-gray-700 mb-1">Unit</label>
                  <select value={form.uom_id} onChange={e => setForm({ ...form, uom_id: e.target.value })} className="input-field text-sm">
                    <option value="">Select unit</option>
                    {units.map((u: any) => <option key={u.id} value={u.id}>{u.name} ({u.short_name})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Factor (vs base)</label>
                  <input type="number" step="0.01" min="0" value={form.factor} onChange={e => setForm({ ...form, factor: +e.target.value })} className="input-field text-sm" placeholder="e.g. 12" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Selling Price (optional)</label>
                  <input type="number" step="0.01" min="0" value={form.selling_price} onChange={e => setForm({ ...form, selling_price: e.target.value })} className="input-field text-sm" placeholder="Auto from base" />
                </div>
                <div className="flex items-end gap-3 pb-1">
                  <label className="flex items-center gap-1.5 text-sm">
                    <input type="checkbox" checked={form.is_base} onChange={e => setForm({ ...form, is_base: e.target.checked, is_purchase_uom: e.target.checked ? true : form.is_purchase_uom })} />
                    Base UOM
                  </label>
                  <label className="flex items-center gap-1.5 text-sm">
                    <input type="checkbox" checked={form.is_purchase_uom} onChange={e => setForm({ ...form, is_purchase_uom: e.target.checked })} disabled={form.is_base} />
                    Purchase UOM
                  </label>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => createMutation.mutate(form)} disabled={!form.uom_id || createMutation.isPending}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
                  {createMutation.isPending ? 'Adding...' : 'Add UOM'}
                </button>
                <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 border rounded-lg text-sm hover:bg-gray-50">Cancel</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm hover:bg-gray-50 w-full justify-center">
              <Plus className="w-4 h-4" /> Add UOM
            </button>
          )}

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800">
            <strong>Tip:</strong> The base UOM is the smallest unit (e.g., "Piece" or "Kg"). Other UOMs are multiples
            (e.g., "Carton" = 12 Pieces). When creating a Purchase Order, the purchase UOM will be used.
          </div>
        </div>
      </div>
    </div>
  )
}
