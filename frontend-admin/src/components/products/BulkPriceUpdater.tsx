'use client'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { productsAPI } from '@/lib/api'
import { toast } from 'sonner'
import { X, Upload, Download } from 'lucide-react'

interface Props {
  onClose: () => void
}

export default function BulkPriceUpdater({ onClose }: Props) {
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<'manual' | 'csv'>('manual')
  const [items, setItems] = useState([{ sku: '', selling_price: '' as any, purchase_price: '' as any, member_price: '' as any, wholesale_price: '' as any }])

  const mutation = useMutation({
    mutationFn: (data: any) => productsAPI.bulkPriceUpdate(data),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      toast.success(`${res.data?.updated || 0} products updated`)
      if (res.data?.failed?.length > 0) {
        toast.warning(`${res.data.failed.length} failed`)
      }
      onClose()
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Bulk update failed'),
  })

  const addRow = () => setItems([...items, { sku: '', selling_price: '', purchase_price: '', member_price: '', wholesale_price: '' }])

  const updateItem = (idx: number, field: string, value: any) => {
    const updated = [...items]
    updated[idx] = { ...updated[idx], [field]: value }
    setItems(updated)
  }

  const removeItem = (idx: number) => {
    if (items.length === 1) return
    setItems(items.filter((_, i) => i !== idx))
  }

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (evt) => {
      const text = evt.target?.result as string
      const lines = text.split('\n').filter(l => l.trim())
      if (lines.length < 2) { toast.error('CSV must have header + data rows'); return }
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase())
      const parsed = lines.slice(1).map(line => {
        const vals = line.split(',').map(v => v.trim())
        const row: any = { sku: '' }
        headers.forEach((h, i) => {
          if (h === 'sku') row.sku = vals[i] || ''
          else if (['selling_price', 'sell_price', 'selling'].some(x => h.includes(x))) row.selling_price = vals[i] ? +vals[i] : ''
          else if (['purchase_price', 'buy_price', 'cost'].some(x => h.includes(x))) row.purchase_price = vals[i] ? +vals[i] : ''
          else if (['member_price', 'member'].some(x => h.includes(x))) row.member_price = vals[i] ? +vals[i] : ''
          else if (['wholesale_price', 'wholesale'].some(x => h.includes(x))) row.wholesale_price = vals[i] ? +vals[i] : ''
        })
        return row
      }).filter(r => r.sku)
      setItems(parsed)
      toast.success(`Loaded ${parsed.length} products from CSV`)
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const handleSubmit = () => {
    const payload = {
      items: items.map(i => ({
        sku: i.sku,
        ...(i.selling_price !== '' && i.selling_price !== null ? { selling_price: +i.selling_price } : {}),
        ...(i.purchase_price !== '' && i.purchase_price !== null ? { purchase_price: +i.purchase_price } : {}),
        ...(i.member_price !== '' && i.member_price !== null ? { member_price: +i.member_price } : {}),
        ...(i.wholesale_price !== '' && i.wholesale_price !== null ? { wholesale_price: +i.wholesale_price } : {}),
      })),
    }
    mutation.mutate(payload)
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-semibold text-gray-900">Bulk Price Update</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-4 space-y-4">
          <div className="flex gap-2">
            <button onClick={() => setMode('manual')} className={`px-4 py-2 rounded-lg text-sm font-medium ${mode === 'manual' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'}`}>Manual Entry</button>
            <button onClick={() => setMode('csv')} className={`px-4 py-2 rounded-lg text-sm font-medium ${mode === 'csv' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'}`}>CSV Upload</button>
          </div>

          {mode === 'csv' && (
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" id="csv-price-input" />
              <label htmlFor="csv-price-input" className="cursor-pointer">
                <Upload className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-gray-700">Upload CSV</p>
                <p className="text-xs text-gray-500 mt-1">Headers: SKU, selling_price, purchase_price, member_price, wholesale_price</p>
              </label>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="data-table w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-2 py-2">SKU</th>
                  <th className="text-right px-2 py-2">Sell Price</th>
                  <th className="text-right px-2 py-2">Buy Price</th>
                  <th className="text-right px-2 py-2">Member</th>
                  <th className="text-right px-2 py-2">Wholesale</th>
                  <th className="text-center px-2 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx} className="border-b">
                    <td className="px-2 py-1.5">
                      <input type="text" value={item.sku} onChange={e => updateItem(idx, 'sku', e.target.value)} className="input-field text-xs py-1 w-24" placeholder="SKU" />
                    </td>
                    <td className="px-2 py-1.5">
                      <input type="number" step="0.01" value={item.selling_price} onChange={e => updateItem(idx, 'selling_price', e.target.value === '' ? '' : +e.target.value)} className="input-field text-xs py-1 w-20" placeholder="—" />
                    </td>
                    <td className="px-2 py-1.5">
                      <input type="number" step="0.01" value={item.purchase_price} onChange={e => updateItem(idx, 'purchase_price', e.target.value === '' ? '' : +e.target.value)} className="input-field text-xs py-1 w-20" placeholder="—" />
                    </td>
                    <td className="px-2 py-1.5">
                      <input type="number" step="0.01" value={item.member_price} onChange={e => updateItem(idx, 'member_price', e.target.value === '' ? '' : +e.target.value)} className="input-field text-xs py-1 w-20" placeholder="—" />
                    </td>
                    <td className="px-2 py-1.5">
                      <input type="number" step="0.01" value={item.wholesale_price} onChange={e => updateItem(idx, 'wholesale_price', e.target.value === '' ? '' : +e.target.value)} className="input-field text-xs py-1 w-20" placeholder="—" />
                    </td>
                    <td className="px-2 py-1.5 text-center">
                      <button onClick={() => removeItem(idx)} className="p-1 text-red-500 hover:bg-red-50 rounded text-xs">✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button onClick={addRow} className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800">
            + Add Row
          </button>

          <div className="flex gap-2 pt-2">
            <button onClick={handleSubmit} disabled={mutation.isPending || items.length === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
              {mutation.isPending ? 'Updating...' : `Update ${items.length} Products`}
            </button>
            <button onClick={onClose} className="px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  )
}
