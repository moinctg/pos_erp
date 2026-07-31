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
  Search, ClipboardList, ScanLine, CheckCircle2,
} from 'lucide-react'

type Tab = 'stock' | 'stock-in' | 'stock-out' | 'transfer' | 'warehouses' | 'batches' | 'movements' | 'alerts' | 'serial-numbers' | 'cycle-counts'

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
    { id: 'serial-numbers' as Tab, label: 'Serial #', icon: ScanLine },
    { id: 'cycle-counts' as Tab, label: 'Cycle Count', icon: CheckCircle2 },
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

      {tab === 'serial-numbers' && <SerialNumberManager />}

      {tab === 'cycle-counts' && <CycleCountManager />}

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

function SerialNumberManager() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showRegister, setShowRegister] = useState(false)
  const [showBulk, setShowBulk] = useState(false)
  const [form, setForm] = useState({ product_id: '', serial_number: '', warehouse_id: '', notes: '' })
  const [bulkForm, setBulkForm] = useState({ product_id: '', warehouse_id: '', serial_numbers: '' })

  const { data: serials } = useQuery({
    queryKey: ['serial-numbers', search, statusFilter],
    queryFn: () => inventoryAPI.serialNumbers.list({ search, status: statusFilter || undefined }).then(r => r.data),
  })

  const { data: products } = useQuery({
    queryKey: ['products-list'],
    queryFn: () => productsAPI.list({ size: 200 }).then(r => r.data),
  })

  const { data: warehouses } = useQuery({
    queryKey: ['warehouses'],
    queryFn: () => inventoryAPI.warehouses.list().then(r => r.data),
  })

  const registerMutation = useMutation({
    mutationFn: (data: any) => inventoryAPI.serialNumbers.register(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['serial-numbers'] }); setShowRegister(false); setForm({ product_id: '', serial_number: '', warehouse_id: '', notes: '' }); toast.success('Serial registered') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const bulkMutation = useMutation({
    mutationFn: (data: any) => inventoryAPI.serialNumbers.bulkRegister(data),
    onSuccess: (res: any) => { queryClient.invalidateQueries({ queryKey: ['serial-numbers'] }); setShowBulk(false); setBulkForm({ product_id: '', warehouse_id: '', serial_numbers: '' }); toast.success(`${res.data.created} serials registered, ${res.data.skipped} skipped`) },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  return (
    <Card>
      <div className="p-4 border-b flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search serial #..." className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
          <option value="">All Status</option>
          <option value="available">Available</option>
          <option value="reserved">Reserved</option>
          <option value="sold">Sold</option>
          <option value="returned">Returned</option>
          <option value="damaged">Damaged</option>
        </select>
        <button onClick={() => setShowRegister(true)} className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"><Plus className="w-4 h-4" /> Register</button>
        <button onClick={() => setShowBulk(true)} className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm hover:bg-gray-50"><ScanLine className="w-4 h-4" /> Bulk</button>
      </div>

      {showRegister && (
        <div className="p-4 border-b bg-gray-50">
          <form onSubmit={e => { e.preventDefault(); registerMutation.mutate(form) }} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Product *</label>
              <select value={form.product_id} onChange={e => setForm({ ...form, product_id: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" required>
                <option value="">Select</option>
                {products?.items?.map((p: any) => (<option key={p.id} value={p.id}>{p.name}</option>))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Serial Number *</label>
              <input type="text" value={form.serial_number} onChange={e => setForm({ ...form, serial_number: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" required />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Warehouse</label>
              <select value={form.warehouse_id} onChange={e => setForm({ ...form, warehouse_id: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="">Select</option>
                {warehouses?.items?.map((w: any) => (<option key={w.id} value={w.id}>{w.name}</option>))}
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm" disabled={registerMutation.isPending}>{registerMutation.isPending ? 'Saving...' : 'Save'}</button>
              <button type="button" onClick={() => setShowRegister(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {showBulk && (
        <div className="p-4 border-b bg-gray-50">
          <form onSubmit={e => { e.preventDefault(); bulkMutation.mutate({ product_id: bulkForm.product_id, warehouse_id: bulkForm.warehouse_id || undefined, serial_numbers: bulkForm.serial_numbers.split('\n').map(s => s.trim()).filter(Boolean) }) }} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Product *</label>
                <select value={bulkForm.product_id} onChange={e => setBulkForm({ ...bulkForm, product_id: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" required>
                  <option value="">Select</option>
                  {products?.items?.map((p: any) => (<option key={p.id} value={p.id}>{p.name}</option>))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Warehouse</label>
                <select value={bulkForm.warehouse_id} onChange={e => setBulkForm({ ...bulkForm, warehouse_id: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                  <option value="">Select</option>
                  {warehouses?.items?.map((w: any) => (<option key={w.id} value={w.id}>{w.name}</option>))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Serial Numbers (one per line)</label>
              <textarea value={bulkForm.serial_numbers} onChange={e => setBulkForm({ ...bulkForm, serial_numbers: e.target.value })} rows={6} className="w-full px-3 py-2 border rounded-lg text-sm font-mono" required placeholder="SN-001\nSN-002\nSN-003" />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm" disabled={bulkMutation.isPending}>{bulkMutation.isPending ? 'Registering...' : 'Register All'}</button>
              <button type="button" onClick={() => setShowBulk(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="text-left px-4 py-3 font-medium text-gray-600">Serial #</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Product</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Warehouse</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">Status</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Bin</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Created</th>
            </tr>
          </thead>
          <tbody>
            {serials?.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8 text-gray-400">No serial numbers registered</td></tr>
            ) : serials?.map((s: any) => (
              <tr key={s.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs font-medium">{s.serial_number}</td>
                <td className="px-4 py-3">
                  <div className="font-medium">{s.product_name}</div>
                  <div className="text-xs text-gray-400">{s.product_sku}</div>
                </td>
                <td className="px-4 py-3 text-xs">{s.warehouse_name || '-'}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                    s.status === 'available' ? 'bg-green-100 text-green-800' :
                    s.status === 'reserved' ? 'bg-yellow-100 text-yellow-800' :
                    s.status === 'sold' ? 'bg-blue-100 text-blue-800' :
                    s.status === 'returned' ? 'bg-purple-100 text-purple-800' :
                    'bg-red-100 text-red-800'
                  }`}>{s.status}</span>
                </td>
                <td className="px-4 py-3 text-xs">{s.location_bin || '-'}</td>
                <td className="px-4 py-3 text-xs">{new Date(s.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

function CycleCountManager() {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState<any>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [createForm, setCreateForm] = useState({ warehouse_id: '', zone: '', scheduled_date: '', notes: '' })
  const [counts, setCounts] = useState<Record<string, number>>({})

  const { data: cycleCounts } = useQuery({
    queryKey: ['cycle-counts', statusFilter],
    queryFn: () => inventoryAPI.cycleCounts.list({ status: statusFilter || undefined }).then(r => r.data),
  })

  const { data: ccDetail } = useQuery({
    queryKey: ['cycle-count', selected?.id],
    queryFn: () => inventoryAPI.cycleCounts.get(selected.id).then(r => r.data),
    enabled: !!selected,
  })

  const { data: warehouses } = useQuery({
    queryKey: ['warehouses'],
    queryFn: () => inventoryAPI.warehouses.list().then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => inventoryAPI.cycleCounts.create(data),
    onSuccess: (res: any) => { queryClient.invalidateQueries({ queryKey: ['cycle-counts'] }); setShowCreate(false); setSelected(res.data); toast.success('Cycle count created') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const startMutation = useMutation({
    mutationFn: (id: string) => inventoryAPI.cycleCounts.start(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['cycle-counts'] }); toast.success('Count started') },
  })

  const completeMutation = useMutation({
    mutationFn: (id: string) => inventoryAPI.cycleCounts.complete(id),
    onSuccess: (res: any) => { queryClient.invalidateQueries({ queryKey: ['cycle-counts', selected?.id] }); toast.success(`Count completed. ${res.data.adjustments_made} adjustments made.`) },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const updateItemMutation = useMutation({
    mutationFn: ({ ccId, itemId, data }: any) => inventoryAPI.cycleCounts.updateItem(ccId, itemId, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['cycle-count', selected?.id] }) },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const handleRecordCount = (itemId: string) => {
    const qty = counts[itemId]
    if (qty === undefined || qty === null) return
    updateItemMutation.mutate({ ccId: selected.id, itemId, data: { counted_quantity: qty } })
  }

  return (
    <div className="space-y-4">
      {!selected ? (
        <Card>
          <div className="p-4 border-b flex items-center justify-between gap-4">
            <h3 className="font-semibold text-gray-900">Cycle Counts</h3>
            <div className="flex gap-2">
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
                <option value="">All</option>
                <option value="draft">Draft</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
              <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"><Plus className="w-4 h-4" /> New Count</button>
            </div>
          </div>

          {showCreate && (
            <div className="p-4 border-b bg-gray-50">
              <form onSubmit={e => { e.preventDefault(); createMutation.mutate({ ...createForm, scheduled_date: createForm.scheduled_date || undefined }) }} className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Warehouse *</label>
                  <select value={createForm.warehouse_id} onChange={e => setCreateForm({ ...createForm, warehouse_id: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" required>
                    <option value="">Select</option>
                    {warehouses?.items?.map((w: any) => (<option key={w.id} value={w.id}>{w.name}</option>))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Zone</label>
                  <input type="text" value={createForm.zone} onChange={e => setCreateForm({ ...createForm, zone: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Scheduled Date</label>
                  <input type="date" value={createForm.scheduled_date} onChange={e => setCreateForm({ ...createForm, scheduled_date: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div className="flex items-end gap-2">
                  <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm" disabled={createMutation.isPending}>{createMutation.isPending ? 'Creating...' : 'Create'}</button>
                  <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
                </div>
              </form>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Count #</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Warehouse</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Zone</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Status</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Items</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Counted</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Variance</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600"></th>
                </tr>
              </thead>
              <tbody>
                {cycleCounts?.length === 0 ? (
                  <tr><td colSpan={9} className="text-center py-8 text-gray-400">No cycle counts yet</td></tr>
                ) : cycleCounts?.map((cc: any) => (
                  <tr key={cc.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs font-medium">{cc.count_number}</td>
                    <td className="px-4 py-3">{cc.warehouse_name}</td>
                    <td className="px-4 py-3 text-xs">{cc.zone || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        cc.status === 'draft' ? 'bg-gray-100 text-gray-700' :
                        cc.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }`}>{cc.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right">{cc.total_items}</td>
                    <td className="px-4 py-3 text-right">{cc.counted_items}</td>
                    <td className="px-4 py-3 text-right">{cc.total_variance}</td>
                    <td className="px-4 py-3 text-xs">{cc.scheduled_date || new Date(cc.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => setSelected(cc)} className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200">Open</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="p-4 border-b flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900">
                {ccDetail?.count_number} — {ccDetail?.warehouse_name}
                {ccDetail?.zone && <span className="text-sm font-normal text-gray-500 ml-2">({ccDetail.zone})</span>}
              </h3>
              <p className="text-xs text-gray-500">
                Status: {ccDetail?.status} | Items: {ccDetail?.counted_items}/{ccDetail?.total_items} | Variance: {ccDetail?.total_variance}
              </p>
            </div>
            <div className="flex gap-2">
              {ccDetail?.status === 'draft' && (
                <button onClick={() => startMutation.mutate(selected.id)} className="px-3 py-2 bg-yellow-600 text-white rounded-lg text-sm hover:bg-yellow-700">Start Count</button>
              )}
              {ccDetail?.status === 'in_progress' && (
                <button onClick={() => { if (confirm('Complete count and adjust inventory?')) completeMutation.mutate(selected.id) }} className="px-3 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">Complete & Adjust</button>
              )}
              <button onClick={() => setSelected(null)} className="px-3 py-2 border rounded-lg text-sm hover:bg-gray-50">Back</button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Product</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Expected</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Counted</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Variance</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Record</th>
                </tr>
              </thead>
              <tbody>
                {ccDetail?.items?.map((item: any) => (
                  <tr key={item.id} className={`border-b hover:bg-gray-50 ${
                    item.variance !== 0 ? (item.variance > 0 ? 'bg-green-50' : 'bg-red-50') : ''
                  }`}>
                    <td className="px-4 py-3">
                      <div className="font-medium">{item.product_name}</div>
                      <div className="text-xs text-gray-400">{item.product_sku}</div>
                    </td>
                    <td className="px-4 py-3 text-right">{item.expected_quantity}</td>
                    <td className="px-4 py-3 text-right font-medium">
                      {item.counted_quantity !== null ? item.counted_quantity : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className={`px-4 py-3 text-right font-bold ${
                      item.variance > 0 ? 'text-green-600' : item.variance < 0 ? 'text-red-600' : ''
                    }`}>
                      {item.variance !== 0 ? (item.variance > 0 ? '+' : '') + item.variance : item.variance === 0 && item.counted_quantity !== null ? '0' : '—'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {ccDetail?.status === 'in_progress' && (
                        <div className="flex items-center gap-2 justify-center">
                          <input type="number" step="0.01" className="w-20 px-2 py-1 border rounded text-sm" placeholder="Count"
                            onChange={e => setCounts({ ...counts, [item.id]: +e.target.value })} />
                          <button onClick={() => handleRecordCount(item.id)} disabled={updateItemMutation.isPending}
                            className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 disabled:opacity-50">
                            Save
                          </button>
                        </div>
                      )}
                    </td>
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
