'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { purchasesAPI, vendorsAPI, productsAPI, inventoryAPI } from '@/lib/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import {
  Plus, Search, CheckCircle, XCircle, Truck, BarChart3, TrendingUp, DollarSign,
  Clock, AlertTriangle, FileText, Eye, History, Package, X,
} from 'lucide-react'

type Tab = 'dashboard' | 'orders' | 'create' | 'receive' | 'performance' | 'comparison'

export default function PurchasesPage() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<Tab>('dashboard')
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedPo, setSelectedPo] = useState<any>(null)
  const [searchPo, setSearchPo] = useState('')

  const { data: purchaseOrders, isLoading } = useQuery({
    queryKey: ['purchase-orders', page, statusFilter],
    queryFn: () => purchasesAPI.list({ page, size: 20, status: statusFilter || undefined }).then((r) => r.data),
  })

  const { data: vendors } = useQuery({
    queryKey: ['vendors-list'],
    queryFn: () => vendorsAPI.list({ size: 100 }).then((r) => r.data),
  })

  const { data: warehouses } = useQuery({
    queryKey: ['warehouses-list'],
    queryFn: () => inventoryAPI.warehouses.list().then((r) => r.data),
  })

  const { data: products } = useQuery({
    queryKey: ['products-all'],
    queryFn: () => productsAPI.list({ size: 100 }).then((r) => r.data),
  })

  const [prodSearch, setProdSearch] = useState('')
  const { data: searchedProducts } = useQuery({
    queryKey: ['products-search', prodSearch],
    queryFn: () => productsAPI.list({ search: prodSearch || undefined, size: 50 }).then((r) => r.data),
  })

  const { data: performance } = useQuery({
    queryKey: ['vendor-performance'],
    queryFn: () => purchasesAPI.vendorPerformance().then((r) => r.data),
    enabled: tab === 'performance',
  })

  const { data: dashboard } = useQuery({
    queryKey: ['po-dashboard'],
    queryFn: () => purchasesAPI.dashboard().then((r) => r.data),
    enabled: tab === 'dashboard',
    refetchInterval: 30000,
  })

  const { data: poReceipts } = useQuery({
    queryKey: ['po-receipts', selectedPo?.id],
    queryFn: () => purchasesAPI.receipts(selectedPo.id).then((r) => r.data),
    enabled: !!selectedPo,
  })

  const [poForm, setPoForm] = useState({
    vendor_id: '', warehouse_id: '', expected_delivery_date: '', notes: '',
    items: [{ product_id: '', quantity: 1, unit_price: 0 }],
  })

  const [receiveForm, setReceiveForm] = useState({
    purchase_order_id: '', notes: '',
    items: [] as { product_id: string; quantity: number; unit_price: number; product_name?: string; received_qty?: number; ordered_qty?: number }[],
  })

  const [comparisonProduct, setComparisonProduct] = useState('')
  const { data: comparison } = useQuery({
    queryKey: ['supplier-comparison', comparisonProduct],
    queryFn: () => purchasesAPI.supplierComparison({ product_id: comparisonProduct }).then((r) => r.data),
    enabled: tab === 'comparison' && !!comparisonProduct,
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => purchasesAPI.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['purchase-orders'] }); setTab('orders'); setPage(1); toast.success('Purchase order created') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const submitMutation = useMutation({
    mutationFn: (id: string) => purchasesAPI.submit(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['purchase-orders'] }); toast.success('Order submitted') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const approveMutation = useMutation({
    mutationFn: (id: string) => purchasesAPI.approve(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['purchase-orders'] }); toast.success('Order approved') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const cancelMutation = useMutation({
    mutationFn: (id: string) => purchasesAPI.cancel(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['purchase-orders'] }); toast.success('Order cancelled') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const receiveMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => purchasesAPI.receive(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['purchase-orders'] }); setTab('orders'); setPage(1); toast.success('Goods received') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const addItem = () => setPoForm({ ...poForm, items: [...poForm.items, { product_id: '', quantity: 1, unit_price: 0 }] })
  const removeItem = (i: number) => setPoForm({ ...poForm, items: poForm.items.filter((_, idx) => idx !== i) })
  const updateItem = (i: number, field: string, val: any) => {
    const items = [...poForm.items]
    items[i] = { ...items[i], [field]: val }
    setPoForm({ ...poForm, items })
  }

  const handleCreatePO = (e: React.FormEvent) => {
    e.preventDefault()
    const items = poForm.items.filter((i) => i.product_id && i.quantity > 0)
    if (items.length === 0) { toast.error('Add at least one item'); return }
    createMutation.mutate({ ...poForm, items })
  }

  const loadPoForReceive = async (poId: string) => {
    try {
      const res = await purchasesAPI.get(poId)
      const po = res.data
      setReceiveForm({
        purchase_order_id: poId,
        notes: '',
        items: po.items
          .filter((i: any) => i.quantity > i.received_quantity)
          .map((i: any) => ({
            product_id: i.product_id,
            product_name: i.product_name,
            quantity: i.quantity - i.received_quantity,
            unit_price: i.unit_price,
            ordered_qty: i.quantity,
            received_qty: i.received_quantity,
          })),
      })
    } catch { toast.error('Failed to load PO') }
  }

  const openPoDetail = async (po: any) => {
    setSelectedPo(po)
  }

  const statusColor = (s: string) => {
    const map: Record<string, string> = {
      received: 'bg-green-100 text-green-800',
      approved: 'bg-blue-100 text-blue-800',
      cancelled: 'bg-red-100 text-red-800',
      partially_received: 'bg-yellow-100 text-yellow-800',
      pending: 'bg-purple-100 text-purple-800',
      draft: 'bg-gray-100 text-gray-600',
    }
    return map[s] || 'bg-gray-100 text-gray-600'
  }

  const tabs = [
    { id: 'dashboard' as Tab, label: 'Dashboard', icon: BarChart3 },
    { id: 'orders' as Tab, label: 'Purchase Orders', icon: Truck },
    { id: 'create' as Tab, label: 'New PO', icon: Plus },
    { id: 'receive' as Tab, label: 'Receive Goods', icon: CheckCircle },
    { id: 'performance' as Tab, label: 'Vendor Performance', icon: TrendingUp },
    { id: 'comparison' as Tab, label: 'Supplier Comparison', icon: DollarSign },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Purchase Management</h1>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {tabs.map((t) => {
          const Icon = t.icon
          return (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition ${
                tab === t.id ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100 border'
              }`}>
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          )
        })}
      </div>

      {/* ─── Dashboard ─────────────────────────────── */}
      {tab === 'dashboard' && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-100 rounded-lg"><Truck className="w-5 h-5 text-blue-600" /></div>
              <div>
                <p className="text-2xl font-bold">{dashboard?.total_pos || 0}</p>
                <p className="text-xs text-gray-500">Total POs</p>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-purple-100 rounded-lg"><Clock className="w-5 h-5 text-purple-600" /></div>
              <div>
                <p className="text-2xl font-bold">{dashboard?.pending_approval || 0}</p>
                <p className="text-xs text-gray-500">Pending Approval</p>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-red-100 rounded-lg"><AlertTriangle className="w-5 h-5 text-red-600" /></div>
              <div>
                <p className="text-2xl font-bold">{dashboard?.overdue_deliveries || 0}</p>
                <p className="text-xs text-gray-500">Overdue Deliveries</p>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-green-100 rounded-lg"><CheckCircle className="w-5 h-5 text-green-600" /></div>
              <div>
                <p className="text-2xl font-bold">{formatCurrency(dashboard?.received_this_month || 0)}</p>
                <p className="text-xs text-gray-500">Received This Month</p>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-orange-100 rounded-lg"><Package className="w-5 h-5 text-orange-600" /></div>
              <div>
                <p className="text-2xl font-bold">{formatCurrency(dashboard?.pending_receipt_total || 0)}</p>
                <p className="text-xs text-gray-500">Pending Receipt Total</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ─── Purchase Orders List ──────────────────── */}
      {tab === 'orders' && (
        <Card>
          <div className="p-4 border-b flex items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="text" value={searchPo} onChange={(e) => setSearchPo(e.target.value)}
                placeholder="Search POs..." className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
              className="px-3 py-2 border rounded-lg text-sm outline-none">
              <option value="">All Status</option>
              {['draft','pending','approved','partially_received','received','cancelled'].map(s => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">PO #</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Vendor</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Warehouse</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Total</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Delivery</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Actions</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600"></th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={8} className="text-center py-8 text-gray-400">Loading...</td></tr>
                ) : purchaseOrders?.items?.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-8 text-gray-400">No purchase orders</td></tr>
                ) : (
                  purchaseOrders?.items?.map((po: any) => (
                    <tr key={po.id} className="border-b hover:bg-gray-50 cursor-pointer" onClick={() => openPoDetail(po)}>
                      <td className="px-4 py-3 font-mono text-xs font-medium">{po.po_number}</td>
                      <td className="px-4 py-3">{po.vendor_name}</td>
                      <td className="px-4 py-3 text-xs">{po.warehouse_name}</td>
                      <td className="px-4 py-3"><span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(po.status)}`}>{po.status.replace('_', ' ')}</span></td>
                      <td className="px-4 py-3 text-right font-medium">{formatCurrency(po.total_amount)}</td>
                      <td className="px-4 py-3 text-xs">{po.expected_delivery_date || '-'}</td>
                      <td className="px-4 py-3 text-center" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          {po.status === 'draft' && (
                            <>
                              <button onClick={() => submitMutation.mutate(po.id)} className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs hover:bg-blue-200">Submit</button>
                              <button onClick={() => cancelMutation.mutate(po.id)} className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs hover:bg-red-200">Cancel</button>
                            </>
                          )}
                          {po.status === 'pending' && (
                            <>
                              <button onClick={() => approveMutation.mutate(po.id)} className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs hover:bg-green-200">Approve</button>
                              <button onClick={() => cancelMutation.mutate(po.id)} className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs hover:bg-red-200">Cancel</button>
                            </>
                          )}
                          {['approved','partially_received'].includes(po.status) && (
                            <button onClick={() => { loadPoForReceive(po.id); setTab('receive') }} className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs hover:bg-blue-200">Receive</button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center" onClick={e => e.stopPropagation()}>
                        <button onClick={() => openPoDetail(po)} className="p-1 text-gray-400 hover:text-blue-600"><Eye className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {purchaseOrders && (
            <div className="flex items-center justify-between px-4 py-3 border-t">
              <span className="text-sm text-gray-500">Total: {purchaseOrders.total}</span>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 border rounded text-sm disabled:opacity-50">Previous</button>
                <span className="px-3 py-1 text-sm">Page {page}</span>
                <button onClick={() => setPage(p => p + 1)} disabled={!purchaseOrders || page * 20 >= purchaseOrders.total} className="px-3 py-1 border rounded text-sm disabled:opacity-50">Next</button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* ─── PO Detail Modal ────────────────────────── */}
      {selectedPo && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedPo(null)}>
          <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white z-10">
              <div>
                <h3 className="font-semibold text-gray-900">{selectedPo.po_number}</h3>
                <p className="text-sm text-gray-500">{selectedPo.vendor_name} → {selectedPo.warehouse_name}</p>
              </div>
              <button onClick={() => setSelectedPo(null)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-4 space-y-6">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Status</p>
                  <span className={`inline-flex mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(selectedPo.status)}`}>{selectedPo.status.replace('_', ' ')}</span>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Order Date</p>
                  <p className="font-medium mt-1">{selectedPo.order_date}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Expected Delivery</p>
                  <p className="font-medium mt-1">{selectedPo.expected_delivery_date || 'Not set'}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Subtotal</p>
                  <p className="font-medium mt-1">{formatCurrency(selectedPo.subtotal)}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Total</p>
                  <p className="font-bold mt-1 text-lg">{formatCurrency(selectedPo.total_amount)}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Notes</p>
                  <p className="font-medium mt-1 truncate">{selectedPo.notes || '-'}</p>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-sm text-gray-700 mb-2 flex items-center gap-1"><Package className="w-4 h-4" /> Items</h4>
                <table className="w-full text-sm border rounded-lg">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium">Product</th>
                      <th className="text-right px-3 py-2 font-medium">Ordered</th>
                      <th className="text-right px-3 py-2 font-medium">Received</th>
                      <th className="text-right px-3 py-2 font-medium">Pending</th>
                      <th className="text-right px-3 py-2 font-medium">Unit Price</th>
                      <th className="text-right px-3 py-2 font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedPo.items?.map((item: any) => (
                      <tr key={item.id} className="border-t">
                        <td className="px-3 py-2">
                          <div className="font-medium">{item.product_name}</div>
                          <div className="text-xs text-gray-400">{item.product_sku}</div>
                        </td>
                        <td className="px-3 py-2 text-right">{item.quantity}</td>
                        <td className="px-3 py-2 text-right">{item.received_quantity}</td>
                        <td className="px-3 py-2 text-right font-medium">{item.quantity - item.received_quantity}</td>
                        <td className="px-3 py-2 text-right">{formatCurrency(item.unit_price)}</td>
                        <td className="px-3 py-2 text-right font-medium">{formatCurrency(item.total_price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <h4 className="font-medium text-sm text-gray-700 mb-2 flex items-center gap-1"><History className="w-4 h-4" /> Receipt History</h4>
                {poReceipts?.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-4">No receipts yet</p>
                ) : (
                  <table className="w-full text-sm border rounded-lg">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left px-3 py-2 font-medium">Receipt #</th>
                        <th className="text-left px-3 py-2 font-medium">Date</th>
                        <th className="text-left px-3 py-2 font-medium">Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {poReceipts?.map((r: any) => (
                        <tr key={r.id} className="border-t">
                          <td className="px-3 py-2 font-mono text-xs font-medium">{r.receipt_number}</td>
                          <td className="px-3 py-2 text-xs">{new Date(r.received_date).toLocaleString()}</td>
                          <td className="px-3 py-2 text-xs text-gray-500">{r.notes || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Create PO ──────────────────────────────── */}
      {tab === 'create' && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Create Purchase Order</h3>
          <form onSubmit={handleCreatePO}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Vendor *</label>
                <select value={poForm.vendor_id} onChange={(e) => setPoForm({ ...poForm, vendor_id: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" required>
                  <option value="">Select vendor</option>
                  {vendors?.items?.map((v: any) => (<option key={v.id} value={v.id}>{v.company_name}</option>))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Warehouse *</label>
                <select value={poForm.warehouse_id} onChange={(e) => setPoForm({ ...poForm, warehouse_id: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" required>
                  <option value="">Select warehouse</option>
                  {warehouses?.items?.map((w: any) => (<option key={w.id} value={w.id}>{w.name}</option>))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Expected Delivery</label>
                <input type="date" value={poForm.expected_delivery_date} onChange={(e) => setPoForm({ ...poForm, expected_delivery_date: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <input type="text" value={poForm.notes} onChange={(e) => setPoForm({ ...poForm, notes: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>

            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-gray-700">Order Items</h4>
                <button type="button" onClick={addItem} className="text-sm text-blue-600 hover:text-blue-800">+ Add Item</button>
              </div>
              <input type="text" value={prodSearch} onChange={(e) => setProdSearch(e.target.value)}
                placeholder="Search products by name or SKU..." className="w-full mb-3 px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
              <table className="w-full text-sm border rounded-lg">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-3 py-2 font-medium">Product</th>
                    <th className="text-right px-3 py-2 font-medium w-24">Quantity</th>
                    <th className="text-right px-3 py-2 font-medium w-28">Unit Price (৳)</th>
                    <th className="text-right px-3 py-2 font-medium w-28">Total</th>
                    <th className="w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {poForm.items.map((item, i) => (
                    <tr key={i} className="border-t">
                      <td className="px-3 py-2">
                        <select value={item.product_id} onChange={(e) => updateItem(i, 'product_id', e.target.value)}
                          className="w-full px-2 py-1.5 border rounded text-sm outline-none" required={i === 0}>
                          <option value="">Select product</option>
                          {(searchedProducts?.items ?? products?.items ?? []).map((p: any) => (<option key={p.id} value={p.id}>{p.name} ({p.sku})</option>))}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <input type="number" min="0.01" step="0.01" value={item.quantity || ''} onChange={(e) => updateItem(i, 'quantity', +e.target.value)}
                          className="w-full px-2 py-1.5 border rounded text-sm text-right outline-none" required />
                      </td>
                      <td className="px-3 py-2">
                        <input type="number" min="0" step="0.01" value={item.unit_price || ''} onChange={(e) => updateItem(i, 'unit_price', +e.target.value)}
                          className="w-full px-2 py-1.5 border rounded text-sm text-right outline-none" required />
                      </td>
                      <td className="px-3 py-2 text-right font-medium">{formatCurrency(item.quantity * item.unit_price)}</td>
                      <td className="px-3 py-2">{poForm.items.length > 1 && <button type="button" onClick={() => removeItem(i)} className="text-red-500 text-xs">✕</button>}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-50">
                  <tr>
                    <td colSpan={3} className="px-3 py-2 text-right font-medium">Grand Total</td>
                    <td className="px-3 py-2 text-right font-bold">{formatCurrency(poForm.items.reduce((s, i) => s + i.quantity * i.unit_price, 0))}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <button type="submit" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium">Create Purchase Order</button>
          </form>
        </Card>
      )}

      {/* ─── Receive Goods (Enhanced) ──────────────── */}
      {tab === 'receive' && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Receive Goods</h3>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Purchase Order</label>
            <select value={receiveForm.purchase_order_id} onChange={(e) => loadPoForReceive(e.target.value)}
              className="w-full max-w-md px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Select PO to receive</option>
              {purchaseOrders?.items?.filter((po: any) => po.status === 'approved' || po.status === 'partially_received')
                .map((po: any) => (
                  <option key={po.id} value={po.id}>{po.po_number} - {po.vendor_name} ({formatCurrency(po.total_amount)})</option>
                ))}
            </select>
          </div>

          {receiveForm.items.length > 0 && (
            <form onSubmit={(e) => {
              e.preventDefault()
              receiveMutation.mutate({
                id: receiveForm.purchase_order_id,
                data: {
                  purchase_order_id: receiveForm.purchase_order_id,
                  notes: receiveForm.notes,
                  items: receiveForm.items.map(i => ({ product_id: i.product_id, quantity: i.quantity, unit_price: i.unit_price })),
                },
              })
            }}>
              <table className="w-full text-sm border rounded-lg mb-4">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-3 py-2 font-medium">Product</th>
                    <th className="text-right px-3 py-2 font-medium">Ordered</th>
                    <th className="text-right px-3 py-2 font-medium">Received</th>
                    <th className="text-right px-3 py-2 font-medium">Pending</th>
                    <th className="text-right px-3 py-2 font-medium w-28">Qty to Receive</th>
                  </tr>
                </thead>
                <tbody>
                  {receiveForm.items.map((item, i) => (
                    <tr key={i} className="border-t">
                      <td className="px-3 py-2 font-medium">{item.product_name || item.product_id}</td>
                      <td className="px-3 py-2 text-right text-gray-500">{item.ordered_qty}</td>
                      <td className="px-3 py-2 text-right text-gray-500">{item.received_qty || 0}</td>
                      <td className="px-3 py-2 text-right font-medium">{item.quantity}</td>
                      <td className="px-3 py-2">
                        <input type="number" min="0.01" step="0.01" value={item.quantity || ''}
                          onChange={(e) => {
                            const items = [...receiveForm.items]
                            items[i] = { ...items[i], quantity: +e.target.value }
                            setReceiveForm({ ...receiveForm, items })
                          }}
                          className="w-full px-2 py-1.5 border rounded text-sm text-right outline-none" required />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <input type="text" value={receiveForm.notes} onChange={(e) => setReceiveForm({ ...receiveForm, notes: e.target.value })}
                  className="w-full max-w-md px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <button type="submit" className="px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium">
                Receive Goods & Update Stock
              </button>
            </form>
          )}
        </Card>
      )}

      {/* ─── Vendor Performance ────────────────────── */}
      {tab === 'performance' && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><BarChart3 className="w-5 h-5 text-blue-600" /> Vendor Performance Dashboard</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Vendor</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Orders</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Total Spent</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Quality</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Delivery</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Price</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Score</th>
                </tr>
              </thead>
              <tbody>
                {performance?.map((v: any) => (
                  <tr key={v.vendor_id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{v.vendor_name}</td>
                    <td className="px-4 py-3 text-right">{v.total_orders}</td>
                    <td className="px-4 py-3 text-right">{formatCurrency(v.total_spent)}</td>
                    <td className="px-4 py-3 text-center">{v.quality_rating.toFixed(1)}</td>
                    <td className="px-4 py-3 text-center">{v.delivery_rating.toFixed(1)}</td>
                    <td className="px-4 py-3 text-center">{v.price_rating.toFixed(1)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold ${
                        v.overall_score >= 4 ? 'bg-green-100 text-green-800' : v.overall_score >= 3 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                      }`}>{v.overall_score}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ─── Supplier Comparison ───────────────────── */}
      {tab === 'comparison' && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-blue-600" /> Supplier Comparison</h3>
          <div className="mb-6 max-w-md">
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Product</label>
            <select value={comparisonProduct} onChange={(e) => setComparisonProduct(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Choose a product...</option>
              {products?.items?.map((p: any) => (<option key={p.id} value={p.id}>{p.name} ({p.sku})</option>))}
            </select>
          </div>
          {comparison?.suppliers?.length > 0 ? (
            <>
              {comparison.cheapest && comparison.highest_quality && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                    <div className="flex items-center gap-2 text-green-700 mb-1"><DollarSign className="w-4 h-4" /><span className="font-medium">Cheapest Supplier</span></div>
                    <p className="text-lg font-bold">{comparison.cheapest.vendor_name}</p>
                    <p className="text-sm text-green-600">Price: {formatCurrency(comparison.cheapest.price)}</p>
                  </div>
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center gap-2 text-blue-700 mb-1"><TrendingUp className="w-4 h-4" /><span className="font-medium">Highest Quality</span></div>
                    <p className="text-lg font-bold">{comparison.highest_quality.vendor_name}</p>
                    <p className="text-sm text-blue-600">Rating: {comparison.highest_quality.quality_rating}/5</p>
                  </div>
                </div>
              )}
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Vendor</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Price</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">Quality</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">Delivery</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">Lead Time</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">Score</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">Preferred</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.suppliers.map((s: any) => (
                    <tr key={s.vendor_id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{s.vendor_name}</td>
                      <td className="px-4 py-3 text-right">{formatCurrency(s.price)}</td>
                      <td className="px-4 py-3 text-center">{s.quality_rating.toFixed(1)}</td>
                      <td className="px-4 py-3 text-center">{s.delivery_rating.toFixed(1)}</td>
                      <td className="px-4 py-3 text-center">{s.lead_time_days || '-'}d</td>
                      <td className="px-4 py-3 text-center"><span className={`font-bold ${s.score >= 4 ? 'text-green-600' : s.score >= 3 ? 'text-yellow-600' : 'text-red-600'}`}>{s.score}</span></td>
                      <td className="px-4 py-3 text-center">{s.is_preferred ? <CheckCircle className="w-4 h-4 text-green-600 mx-auto" /> : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : comparisonProduct && comparison?.message ? (
            <p className="text-gray-400 text-center py-8">{comparison.message}</p>
          ) : (
            <p className="text-gray-400 text-center py-8">Select a product to compare suppliers</p>
          )}
        </Card>
      )}
    </div>
  )
}
