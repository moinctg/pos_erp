'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { productsAPI } from '@/lib/api'
import { toast } from 'sonner'
import { X, Plus, Trash2, Layers } from 'lucide-react'

interface Props {
  productId: string
  productName: string
  onClose: () => void
}

export default function VariantMatrixEditor({ productId, productName, onClose }: Props) {
  const queryClient = useQueryClient()
  const [attributes, setAttributes] = useState<{ name: string; values: string[] }[]>([
    { name: 'Size', values: [''] },
  ])

  const { data: variants, isLoading } = useQuery({
    queryKey: ['variants', productId],
    queryFn: () => productsAPI.listVariants(productId).then(r => r.data),
  })

  const mutation = useMutation({
    mutationFn: (data: any) => productsAPI.bulkCreateVariants(productId, data),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['variants', productId] })
      toast.success(`${res.data?.created || 0} variants created`)
      if (res.data?.created === 0) toast.warning('All variants already exist')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to create variants'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productsAPI.deleteVariant(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['variants', productId] })
      toast.success('Variant deleted')
    },
  })

  const addAttribute = () => {
    if (attributes.length >= 3) { toast.warning('Max 3 attributes'); return }
    setAttributes([...attributes, { name: '', values: [''] }])
  }

  const updateAttr = (idx: number, field: string, value: any) => {
    const updated = [...attributes]
    if (field === 'name') updated[idx].name = value
    if (field === 'values') updated[idx].values = value
    setAttributes(updated)
  }

  const addValue = (attrIdx: number) => {
    const updated = [...attributes]
    updated[attrIdx].values.push('')
    setAttributes(updated)
  }

  const removeValue = (attrIdx: number, valIdx: number) => {
    const updated = [...attributes]
    updated[attrIdx].values = updated[attrIdx].values.filter((_, i) => i !== valIdx)
    setAttributes(updated)
  }

  const removeAttribute = (idx: number) => {
    if (attributes.length <= 1) return
    setAttributes(attributes.filter((_, i) => i !== idx))
  }

  const previewCombinations = () => {
    const valid = attributes.every(a => a.name.trim() && a.values.some(v => v.trim()))
    if (!valid) return null
    const values = attributes.map(a => a.values.filter(v => v.trim()))
    const combos = values.reduce((acc, v) => {
      if (!acc.length) return v
      return acc.flatMap(d => v.map(v => `${d} / ${v}`))
    }, [] as string[])
    return combos
  }

  const handleGenerate = () => {
    const attrMap: Record<string, string[]> = {}
    for (const a of attributes) {
      if (a.name.trim() && a.values.some(v => v.trim())) {
        attrMap[a.name.trim()] = a.values.filter(v => v.trim())
      }
    }
    if (Object.keys(attrMap).length === 0) {
      toast.error('Add at least one attribute with values')
      return
    }
    mutation.mutate({ attributes: attrMap, base_selling_price: 0, base_purchase_price: 0 })
  }

  const combos = previewCombinations()

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h3 className="font-semibold text-gray-900">Variant Matrix Editor</h3>
            <p className="text-sm text-gray-500">{productName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-4 space-y-4">
          {attributes.map((attr, ai) => (
            <div key={ai} className="border rounded-lg p-3 space-y-2 bg-gray-50">
              <div className="flex items-center justify-between">
                <input type="text" value={attr.name} onChange={e => updateAttr(ai, 'name', e.target.value)}
                  className="input-field text-sm font-medium w-40" placeholder="Attribute name (e.g. Size)" />
                {attributes.length > 1 && (
                  <button onClick={() => removeAttribute(ai)} className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4" /></button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {attr.values.map((val, vi) => (
                  <div key={vi} className="flex items-center gap-1">
                    <input type="text" value={val} onChange={e => {
                      const updated = [...attr.values]
                      updated[vi] = e.target.value
                      updateAttr(ai, 'values', updated)
                    }} className="input-field text-xs py-1 w-20" placeholder={`Value ${vi + 1}`} />
                    {attr.values.length > 1 && (
                      <button onClick={() => removeValue(ai, vi)} className="p-0.5 text-gray-400 hover:text-red-500">×</button>
                    )}
                  </div>
                ))}
                <button onClick={() => addValue(ai)} className="px-2 py-1 text-xs border rounded-lg hover:bg-white text-blue-600">+ Value</button>
              </div>
            </div>
          ))}

          <button onClick={addAttribute} className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800">
            <Plus className="w-4 h-4" /> Add Attribute Dimension
          </button>

          {combos && combos.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-xs font-medium text-blue-800 mb-1">Preview: {combos.length} combinations</p>
              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                {combos.map((c, i) => (
                  <span key={i} className="px-2 py-0.5 bg-white rounded text-xs border border-blue-200">{c}</span>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button onClick={handleGenerate} disabled={mutation.isPending}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
              <Layers className="w-4 h-4" /> {mutation.isPending ? 'Generating...' : `Generate ${combos?.length || 0} Variants`}
            </button>
          </div>

          {variants && variants.length > 0 && (
            <div>
              <h4 className="font-medium text-sm text-gray-700 mb-2">Existing Variants ({variants.length})</h4>
              <div className="overflow-x-auto">
                <table className="data-table w-full text-xs">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left px-2 py-1">SKU</th>
                      <th className="text-left px-2 py-1">Name</th>
                      {attributes.length >= 1 && <th className="text-left px-2 py-1">{attributes[0]?.name || 'Attr1'}</th>}
                      {attributes.length >= 2 && <th className="text-left px-2 py-1">{attributes[1]?.name || 'Attr2'}</th>}
                      <th className="text-right px-2 py-1">Price</th>
                      <th className="text-center px-2 py-1"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {variants.map((v: any) => (
                      <tr key={v.id} className="border-b">
                        <td className="px-2 py-1 font-mono">{v.sku}</td>
                        <td className="px-2 py-1">{v.name}</td>
                        <td className="px-2 py-1">{v.attribute1_value || '-'}</td>
                        <td className="px-2 py-1">{v.attribute2_value || '-'}</td>
                        <td className="px-2 py-1 text-right">৳{v.selling_price}</td>
                        <td className="px-2 py-1 text-center">
                          <button onClick={() => { if (confirm('Delete this variant?')) deleteMutation.mutate(v.id) }}
                            className="p-0.5 text-red-500 hover:bg-red-50 rounded">×</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {isLoading && <p className="text-center text-gray-400 py-4 text-sm">Loading variants...</p>}
        </div>
      </div>
    </div>
  )
}
