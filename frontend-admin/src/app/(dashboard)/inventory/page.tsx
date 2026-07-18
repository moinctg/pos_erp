'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { inventoryAPI, productsAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import {
  Package, Plus, Warehouse, ArrowDown, ArrowUp,
  ArrowLeftRight, AlertTriangle, Settings, History,
  Search, ClipboardList,
} from 'lucide-react'

type Tab = 'stock' | 'stock-in' | 'stock-out' | 'transfer' | 'warehouses' | 'batches' | 'movements' | 'alerts'

export default function InventoryPage() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<Tab>('alerts')
  const [search, setSearch] = useState('')

  const tabs = [
    { id: 'alerts' as Tab, label: 'Alerts', icon: AlertTriangle },
    { id: 'stock' as Tab, label: 'Stock', icon: Package },
    { id: 'stock-in' as Tab, label: 'Stock In', icon: ArrowDown },
    { id: 'stock-out' as Tab, label: 'Stock Out', icon: ArrowUp },
    { id: 'transfer' as Tab, label: 'Transfer', icon: ArrowLeftRight },
    { id: 'warehouses' as Tab, label: 'Warehouses', icon: Warehouse },
    { id: 'batches' as Tab, label: 'Batches', icon: ClipboardList },
    { id: 'movements' as Tab, label: 'Movements', icon: History },
  ]

  const { data: stockData, isLoading: stockLoading } = useQuery({
    queryKey: ['inventory-stock', search],
    queryFn: () => inventoryAPI.stock.list({ search }).then((r) => r.data),
    enabled: tab === 'stock',
  })

const { data: warehouses } = useQuery({
    queryKey: ['warehouses'],
    queryFn: () => inventoryAPI.warehouses.list().then((r) => r.data),
  })

  const { data: alerts } = useQuery({
    queryKey: ['inventory-alerts'],
    queryFn: () => inventoryAPI.lowStockAlerts().then((r) => r.data),
    refetchInterval: 60000,
  })

  const { data: movements } = useQuery({
    queryKey: ['inventory-movements'],
    queryFn: () => inventoryAPI.movements({ limit: 30 }).then((r) => r.data),
    enabled: tab === 'movements',
  })

  const { data: batches } = useQuery({
    queryKey: ['inventory-batches'],
    queryFn: () => inventoryAPI.batches.list({}).then((r) => r.data),
    enabled: tab === 'batches',
  })

  const stockInMutation = useMutation({
    mutationFn: (data: any) => inventoryAPI.stockIn(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['inventory'] }); toast.success('Stock added'); setTab('stock') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const [formData, setFormData] = useState({
    product_id: '', warehouse_id: '', quantity: 0,
    batch_number: '', purchase_price: 0, notes: '',
  })

  const [outForm, setOutForm] = useState({
    product_id: '', warehouse_id: '', quantity: 0, reason: 'sale', notes: '',
  })

  const [transferForm, setTransferForm] = useState({
    product_id: '', from_warehouse_id: '', to_warehouse_id: '', quantity: 0, notes: '',
  })

  const { data: products } = useQuery({
    queryKey: ['products-list'],
    queryFn: () => productsAPI.list({ size: 100 }).then((r) => r.data),
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Inventory Management</h1>
        <span className="text-sm text-gray-500">
          {alerts && (
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
              alerts.total_alerts > 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
            }`}>
              {alerts.total_alerts} alerts
            </span>
          )}
        </span>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {tabs.map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition ${
                tab === t.id ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100 border'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          )
        })}
      </div>

      {tab === 'alerts' && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            Low Stock Alerts
            {alerts && <span className="text-sm font-normal text-gray-500">({alerts.total_alerts} items)</span>}
          </h3>
          {alerts?.items?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Product</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">SKU</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Stock</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Reorder Level</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Sold (30d)</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Est. Days Left</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Warehouse</th>
                  </tr>
                </thead>
                <tbody>
                  {alerts.items.map((item: any) => (
                    <tr key={item.product_id} className={`border-b hover:bg-gray-50 ${item.estimated_days_remaining <= 3 ? 'bg-red-50' : 'bg-yellow-50'}`}>
                      <td className="px-4 py-3 font-medium">{item.product_name}</td>
                      <td className="px-4 py-3 font-mono text-xs">{item.sku}</td>
                      <td className="px-4 py-3 text-right font-bold text-red-600">{item.current_stock}</td>
                      <td className="px-4 py-3 text-right">{item.reorder_level}</td>
                      <td className="px-4 py-3 text-right">{item.sold_last_30_days}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={`font-bold ${item.estimated_days_remaining <= 3 ? 'text-red-600' : 'text-orange-600'}`}>
                          {item.estimated_days_remaining}d
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs">{item.warehouse}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-400 text-center py-8">No low stock alerts. All inventory levels are healthy.</p>
          )}
        </Card>
      )}

      {tab === 'stock' && (
        <Card>
          <div className="p-4 border-b">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by product name or SKU..." className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Product</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">SKU</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Quantity</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Available</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Reorder Level</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Warehouse</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody>
                {stockLoading ? (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-400">Loading...</td></tr>
                ) : stockData?.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-400">No stock records found</td></tr>
                ) : (
                  stockData?.map((item: any) => {
                    const isLow = item.quantity <= item.reorder_level
                    return (
                      <tr key={item.id} className={`border-b hover:bg-gray-50 ${isLow ? 'bg-red-50' : ''}`}>
                        <td className="px-4 py-3 font-medium">{item.product_name}</td>
                        <td className="px-4 py-3 font-mono text-xs">{item.product_sku}</td>
                        <td className="px-4 py-3 text-right">{item.quantity}</td>
                        <td className="px-4 py-3 text-right">{item.available_quantity}</td>
                        <td className="px-4 py-3 text-right">{item.reorder_level}</td>
                        <td className="px-4 py-3 text-xs">{item.warehouse_name}</td>
                        <td className="px-4 py-3 text-center">
                          {isLow ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              <AlertTriangle className="w-3 h-3" /> Low
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              <Package className="w-3 h-3" /> In Stock
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
          {stockData && (
            <div className="px-4 py-3 border-t text-sm text-gray-500">Total: {stockData.length} records</div>
          )}
        </Card>
      )}

      {tab === 'stock-in' && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Stock In</h3>
          <form onSubmit={(e) => { e.preventDefault(); stockInMutation.mutate(formData) }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Product *</label>
              <select value={formData.product_id} onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required>
                <option value="">Select product</option>
                {products?.items?.map((p: any) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Warehouse *</label>
              <select value={formData.warehouse_id} onChange={(e) => setFormData({ ...formData, warehouse_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required>
                <option value="">Select warehouse</option>
                {warehouses?.items?.map((w: any) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity *</label>
              <input type="number" min="0.01" step="0.01" value={formData.quantity || ''} onChange={(e) => setFormData({ ...formData, quantity: +e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Batch Number</label>
              <input type="text" value={formData.batch_number} onChange={(e) => setFormData({ ...formData, batch_number: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Purchase Price (৳)</label>
              <input type="number" step="0.01" value={formData.purchase_price || ''} onChange={(e) => setFormData({ ...formData, purchase_price: +e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <input type="text" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div className="md:col-span-3">
              <button type="submit" className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm">
                Add Stock
              </button>
            </div>
          </form>
        </Card>
      )}

      {tab === 'stock-out' && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Stock Out</h3>
          <form onSubmit={(e) => { e.preventDefault(); inventoryAPI.stockOut(outForm).then(() => { toast.success('Stock removed'); queryClient.invalidateQueries(); }).catch((err: any) => toast.error(err.response?.data?.detail || 'Failed')) }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Product *</label>
              <select value={outForm.product_id} onChange={(e) => setOutForm({ ...outForm, product_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required>
                <option value="">Select product</option>
                {products?.items?.map((p: any) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Warehouse *</label>
              <select value={outForm.warehouse_id} onChange={(e) => setOutForm({ ...outForm, warehouse_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required>
                <option value="">Select warehouse</option>
                {warehouses?.items?.map((w: any) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity *</label>
              <input type="number" min="0.01" step="0.01" value={outForm.quantity || ''} onChange={(e) => setOutForm({ ...outForm, quantity: +e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
              <select value={outForm.reason} onChange={(e) => setOutForm({ ...outForm, reason: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="sale">Sale</option>
                <option value="damage">Damage</option>
                <option value="expiry">Expired</option>
                <option value="return">Return to Vendor</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <input type="text" value={outForm.notes} onChange={(e) => setOutForm({ ...outForm, notes: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div className="flex items-end">
              <button type="submit" className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm">
                Remove Stock
              </button>
            </div>
          </form>
        </Card>
      )}

      {tab === 'transfer' && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Transfer Stock Between Warehouses</h3>
          <form onSubmit={(e) => { e.preventDefault(); inventoryAPI.transfer(transferForm).then(() => { toast.success('Transfer completed'); queryClient.invalidateQueries(); }).catch((err: any) => toast.error(err.response?.data?.detail || 'Failed')) }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Product *</label>
              <select value={transferForm.product_id} onChange={(e) => setTransferForm({ ...transferForm, product_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required>
                <option value="">Select product</option>
                {products?.items?.map((p: any) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity *</label>
              <input type="number" min="0.01" step="0.01" value={transferForm.quantity || ''} onChange={(e) => setTransferForm({ ...transferForm, quantity: +e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">From Warehouse *</label>
              <select value={transferForm.from_warehouse_id} onChange={(e) => setTransferForm({ ...transferForm, from_warehouse_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required>
                <option value="">Select source</option>
                {warehouses?.items?.map((w: any) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">To Warehouse *</label>
              <select value={transferForm.to_warehouse_id} onChange={(e) => setTransferForm({ ...transferForm, to_warehouse_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required>
                <option value="">Select destination</option>
                {warehouses?.items?.map((w: any) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <input type="text" value={transferForm.notes} onChange={(e) => setTransferForm({ ...transferForm, notes: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div className="md:col-span-2">
              <button type="submit" className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
                Transfer Stock
              </button>
            </div>
          </form>
        </Card>
      )}

      {tab === 'warehouses' && (
        <WarehouseManager warehouses={warehouses?.items} />
      )}

      {tab === 'batches' && (
        <Card>
          <div className="p-4 border-b flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Batches</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Batch #</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Product</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Quantity</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Price</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Manufacturing</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Expiry</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody>
                {batches?.map((b: any) => (
                  <tr key={b.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs font-medium">{b.batch_number}</td>
                    <td className="px-4 py-3">{b.product_name}</td>
                    <td className="px-4 py-3 text-right">{b.quantity}</td>
                    <td className="px-4 py-3 text-right">{formatCurrency(b.purchase_price)}</td>
                    <td className="px-4 py-3 text-xs">{b.manufacturing_date || '-'}</td>
                    <td className="px-4 py-3 text-xs">{b.expiry_date || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${b.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                        {b.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'movements' && (
        <Card>
          <div className="p-4 border-b">
            <h3 className="font-semibold text-gray-900">Stock Movement History</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Product</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Qty</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Warehouse</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Notes</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                </tr>
              </thead>
              <tbody>
                {movements?.map((m: any) => (
                  <tr key={m.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{m.product_name}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                        m.movement_type === 'purchase' ? 'bg-green-100 text-green-700' :
                        m.movement_type === 'sale' ? 'bg-blue-100 text-blue-700' :
                        m.movement_type === 'transfer' ? 'bg-purple-100 text-purple-700' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {m.movement_type}
                      </span>
                    </td>
                    <td className={`px-4 py-3 text-right font-medium ${m.quantity > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {m.quantity > 0 ? '+' : ''}{m.quantity}
                    </td>
                    <td className="px-4 py-3 text-xs">{m.warehouse_name}</td>
                    <td className="px-4 py-3 text-xs text-gray-500 max-w-[200px] truncate">{m.notes || '-'}</td>
                    <td className="px-4 py-3 text-xs">{new Date(m.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}

function WarehouseManager({ warehouses }: { warehouses: any }) {
   const queryClient = useQueryClient()
   const [showForm, setShowForm] = useState(false)
   const [formData, setFormData] = useState({ name: '', code: '', location: '', address: '', city: '', contact_person: '', contact_phone: '', capacity: 0, is_default: false })

  const createMutation = useMutation({
    mutationFn: (data: any) => inventoryAPI.warehouses.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['warehouses'] }); setShowForm(false); toast.success('Warehouse created') },
  })

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Warehouses</h3>
        <button onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
          <Plus className="w-4 h-4" /> Add
        </button>
      </div>

      {showForm && (
        <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(formData) }}
          className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Name *</label>
            <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Code *</label>
            <input type="text" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Location</label>
            <input type="text" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">City</label>
            <input type="text" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-gray-700 mb-1">Address</label>
            <input type="text" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Contact Person</label>
            <input type="text" value={formData.contact_person} onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Contact Phone</label>
            <input type="text" value={formData.contact_phone} onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Capacity</label>
            <input type="number" value={formData.capacity || ''} onChange={(e) => setFormData({ ...formData, capacity: +e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="0" />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={formData.is_default} onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })} className="rounded" />
            <label className="text-sm text-gray-700">Default Warehouse</label>
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {warehouses?.map((w: any) => (
          <div key={w.id} className="border rounded-lg p-4 hover:shadow-md transition">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Warehouse className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{w.name}</p>
                <p className="text-xs text-gray-400">Code: {w.code}</p>
              </div>
            </div>
            {w.location && <p className="text-xs text-gray-500 mt-2">{w.location}</p>}
            <span className={`inline-block mt-2 px-2 py-0.5 rounded-full text-xs font-medium ${w.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
              {w.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
        ))}
      </div>
    </Card>
  )
}
