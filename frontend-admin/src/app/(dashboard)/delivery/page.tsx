'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { deliveryAPI, posAPI } from '@/lib/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import {
  Navigation, Package, Bike, CheckCircle, XCircle,
  Clock, MapPin, Phone, User, Plus, Search, Trash2, FileText,
} from 'lucide-react'

type Tab = 'dashboard' | 'assign' | 'tracking' | 'zones'

export default function DeliveryPage() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<Tab>('dashboard')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedOrder, setSelectedOrder] = useState<any>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [assignBoy, setAssignBoy] = useState('')

  const { data: dashboard } = useQuery({
    queryKey: ['delivery-dashboard'],
    queryFn: () => deliveryAPI.dashboard().then((r) => r.data),
    refetchInterval: 30000,
  })

  const { data: orders } = useQuery({
    queryKey: ['delivery-orders', statusFilter],
    queryFn: () => deliveryAPI.orders({ status: statusFilter || undefined }).then((r) => r.data),
    refetchInterval: 30000,
  })

  const { data: boys } = useQuery({
    queryKey: ['delivery-boys'],
    queryFn: () => deliveryAPI.boys().then((r) => r.data),
  })

  const { data: tracking } = useQuery({
    queryKey: ['delivery-tracking', selectedOrder?.id],
    queryFn: () => deliveryAPI.tracking(selectedOrder.id).then((r) => r.data),
    enabled: !!selectedOrder,
  })

  const assignMutation = useMutation({
    mutationFn: ({ order_id, delivery_boy_id }: any) => deliveryAPI.assign({ order_id, delivery_boy_id }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['delivery'] }); toast.success('Assigned') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const batchAssignMutation = useMutation({
    mutationFn: (data: any) => deliveryAPI.batchAssign(data),
    onSuccess: (res: any) => { queryClient.invalidateQueries({ queryKey: ['delivery'] }); setSelectedIds(new Set()); toast.success(`Assigned ${res.data.orders?.length || 0} orders`) },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const statusMutation = useMutation({
    mutationFn: (data: any) => deliveryAPI.updateStatus(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['delivery'] }); toast.success('Status updated') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const handleBatchAssign = () => {
    if (selectedIds.size === 0 || !assignBoy) { toast.error('Select orders and a delivery boy'); return }
    batchAssignMutation.mutate({ order_ids: Array.from(selectedIds), delivery_boy_id: assignBoy })
  }

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds)
    if (next.has(id)) next.delete(id); else next.add(id)
    setSelectedIds(next)
  }

  const tabs = [
    { id: 'dashboard' as Tab, label: 'Dashboard', icon: Navigation },
    { id: 'assign' as Tab, label: 'Assign Orders', icon: Bike },
    { id: 'tracking' as Tab, label: 'Tracking', icon: MapPin },
    { id: 'zones' as Tab, label: 'Zones', icon: MapPin },
  ]

  const statusColor = (s: string) => {
    const map: Record<string, string> = {
      delivered: 'bg-green-100 text-green-800',
      delivering: 'bg-orange-100 text-orange-800',
      packing: 'bg-blue-100 text-blue-800',
      pending: 'bg-gray-100 text-gray-600',
    }
    return map[s] || 'bg-gray-100 text-gray-600'
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Home Delivery</h1>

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

      {/* ─── Dashboard ─────────────────────────── */}
      {tab === 'dashboard' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { label: 'Pending', value: dashboard?.pending || 0, color: 'text-yellow-600' },
              { label: 'Packing', value: dashboard?.packing || 0, color: 'text-blue-600' },
              { label: 'On Delivery', value: dashboard?.delivering || 0, color: 'text-orange-600' },
              { label: 'Delivered Today', value: dashboard?.delivered_today || 0, color: 'text-green-600' },
            ].map((s) => (
              <Card key={s.label} className="p-5">
                <div className="text-center">
                  <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-gray-500 mt-1">{s.label}</p>
                </div>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="p-5">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><Bike className="w-4 h-4 text-blue-500" /> Performance</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-green-50 rounded-lg text-center">
                  <p className="text-xl font-bold text-green-700">{dashboard?.success_rate || 0}%</p>
                  <p className="text-xs text-gray-500">Success Rate</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg text-center">
                  <p className="text-xl font-bold text-blue-700">{dashboard?.avg_delivery_time_mins || 0}m</p>
                  <p className="text-xs text-gray-500">Avg Delivery Time</p>
                </div>
                <div className="p-3 bg-purple-50 rounded-lg text-center">
                  <p className="text-xl font-bold text-purple-700">{dashboard?.total_delivered || 0}</p>
                  <p className="text-xs text-gray-500">Total Delivered</p>
                </div>
                <div className="p-3 bg-indigo-50 rounded-lg text-center">
                  <p className="text-xl font-bold text-indigo-700">{dashboard?.total_delivery_boys || 0}</p>
                  <p className="text-xs text-gray-500">Delivery Boys</p>
                </div>
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><FileText className="w-4 h-4 text-gray-500" /> Delivery Charge Calculator</h3>
              <DeliveryChargeCalculator />
            </Card>
          </div>
        </>
      )}

      {/* ─── Assign Orders ─────────────────────── */}
      {tab === 'assign' && (
        <Card>
          <div className="p-4 border-b flex items-center gap-4">
            <h3 className="font-semibold text-gray-900">Delivery Orders</h3>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-1.5 border rounded text-sm">
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="packing">Packing</option>
              <option value="delivering">Delivering</option>
              <option value="delivered">Delivered</option>
            </select>
            <div className="flex-1" />
            {selectedIds.size > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-blue-600 font-medium">{selectedIds.size} selected</span>
                <select value={assignBoy} onChange={(e) => setAssignBoy(e.target.value)} className="px-2 py-1.5 border rounded text-sm">
                  <option value="">Assign to...</option>
                  {boys?.map((b: any) => (
                    <option key={b.id} value={b.id} disabled={!b.is_available}>{b.full_name} {!b.is_available ? '(busy)' : ''}</option>
                  ))}
                </select>
                <button onClick={handleBatchAssign} className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">Batch Assign</button>
                <button onClick={() => setSelectedIds(new Set())} className="px-3 py-1.5 border rounded text-sm">Clear</button>
              </div>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  {orders?.some((o: any) => !o.delivery_boy_id && o.status === 'pending') && (
                    <th className="px-4 py-3 w-10"><input type="checkbox" onChange={(e) => {
                      if (e.target.checked) {
                        const unassigned = orders.filter((o: any) => !o.delivery_boy_id && o.status === 'pending').map((o: any) => o.id)
                        setSelectedIds(new Set(unassigned))
                      } else setSelectedIds(new Set())
                    }} /></th>
                  )}
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Order #</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Customer</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Address</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Total</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Delivery Boy</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Recipient</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders?.map((order: any) => (
                  <tr key={order.id} className={`border-b hover:bg-gray-50 ${selectedIds.has(order.id) ? 'bg-blue-50' : ''}`}>
                    {orders?.some((o: any) => !o.delivery_boy_id && o.status === 'pending') && (
                      <td className="px-4 py-3">
                        {!order.delivery_boy_id && order.status === 'pending' && (
                          <input type="checkbox" checked={selectedIds.has(order.id)} onChange={() => toggleSelect(order.id)} />
                        )}
                      </td>
                    )}
                    <td className="px-4 py-3 font-mono text-xs font-medium">{order.order_number}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{order.customer_name}</p>
                      <p className="text-xs text-gray-400">{order.customer_phone}</p>
                    </td>
                    <td className="px-4 py-3 text-xs max-w-[200px] truncate">{order.customer_address}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatCurrency(order.total_amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(order.status)}`}>{order.status}</span>
                    </td>
                    <td className="px-4 py-3 text-xs">{order.delivery_boy_name || 'Unassigned'}</td>
                    <td className="px-4 py-3 text-xs">{order.recipient_name || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {(!order.delivery_boy_id && order.status === 'pending') && (
                          <select onChange={(e) => { if (e.target.value) assignMutation.mutate({ order_id: order.id, delivery_boy_id: e.target.value }) }}
                            className="px-2 py-1 border rounded text-xs" defaultValue="">
                            <option value="">Assign to...</option>
                            {boys?.map((b: any) => (
                              <option key={b.id} value={b.id} disabled={!b.is_available}>
                                {b.full_name} {!b.is_available ? '(busy)' : ''}
                              </option>
                            ))}
                          </select>
                        )}
                        {order.status === 'packing' && (
                          <button onClick={() => statusMutation.mutate({ order_id: order.id, status: 'delivering' })}
                            className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">Dispatch</button>
                        )}
                        {order.status === 'delivering' && (
                          <button onClick={() => { setSelectedOrder(order); selectedOrder && setSelectedOrder(order) }}
                            className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs whitespace-nowrap">
                            <CheckCircle className="w-3 h-3 inline mr-1" />Delivered
                          </button>
                        )}
                        <button onClick={() => setSelectedOrder(order)} className="p-1 text-gray-400 hover:text-blue-600"><FileText className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {(!orders || orders.length === 0) && (
                  <tr><td colSpan={9} className="text-center py-8 text-gray-400">No delivery orders</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ─── Delivered POD Modal ──────────────── */}
      {selectedOrder && selectedOrder.status === 'delivering' && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedOrder(null)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <h3 className="font-semibold text-gray-900 mb-4">Confirm Delivery — {selectedOrder.order_number}</h3>
            <form onSubmit={(e) => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              statusMutation.mutate({
                order_id: selectedOrder.id,
                status: 'delivered',
                recipient_name: fd.get('recipient_name') as string,
                delivery_notes: fd.get('delivery_notes') as string,
                notes: 'Delivered with POD',
              })
              setSelectedOrder(null)
            }}>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Recipient Name *</label>
                  <input type="text" name="recipient_name" required
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Delivery Notes</label>
                  <textarea name="delivery_notes" rows={2}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">
                    Confirm Delivered
                  </button>
                  <button type="button" onClick={() => setSelectedOrder(null)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Order Detail / Timeline Modal ───── */}
      {selectedOrder && selectedOrder.status !== 'delivering' && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedOrder(null)}>
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white z-10">
              <div>
                <h3 className="font-semibold text-gray-900">{selectedOrder.order_number}</h3>
                <p className="text-sm text-gray-500">{selectedOrder.customer_name} — {selectedOrder.customer_phone}</p>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="text-gray-400 hover:text-gray-600"><XCircle className="w-5 h-5" /></button>
            </div>
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Total</p>
                  <p className="font-bold">{formatCurrency(selectedOrder.total_amount)}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Delivery Charge</p>
                  <p className="font-medium">{formatCurrency(selectedOrder.delivery_charge)}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Status</p>
                  <span className={`inline-flex mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(selectedOrder.status)}`}>{selectedOrder.status}</span>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">Delivery Boy</p>
                  <p className="font-medium mt-1">{selectedOrder.delivery_boy_name || 'Unassigned'}</p>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-sm text-gray-700 mb-2 flex items-center gap-1"><MapPin className="w-4 h-4" /> Address</h4>
                <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">{selectedOrder.customer_address || 'No address'}</p>
              </div>

              <div>
                <h4 className="font-medium text-sm text-gray-700 mb-2 flex items-center gap-1"><Package className="w-4 h-4" /> Items</h4>
                <div className="space-y-1">
                  {selectedOrder.items?.map((item: any, i: number) => (
                    <div key={i} className="flex justify-between text-sm bg-gray-50 rounded-lg px-3 py-2">
                      <span>{item.product_name} × {item.quantity}</span>
                      <span className="font-medium">{formatCurrency(item.total_price)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-medium text-sm text-gray-700 mb-2 flex items-center gap-1"><Clock className="w-4 h-4" /> Timeline</h4>
                {tracking?.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-4">No tracking history</p>
                ) : (
                  <div className="space-y-2">
                    {tracking?.map((t: any) => (
                      <div key={t.id} className="flex gap-3 text-sm items-start">
                        <div className="w-2 h-2 mt-1.5 rounded-full bg-blue-500 shrink-0" />
                        <div className="flex-1">
                          <p className="font-medium capitalize">{t.status}</p>
                          <div className="flex gap-2 text-xs text-gray-500">
                            <span>{new Date(t.created_at).toLocaleString()}</span>
                            {t.notes && <span>— {t.notes}</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {(selectedOrder.recipient_name || selectedOrder.delivery_notes) && (
                <div>
                  <h4 className="font-medium text-sm text-gray-700 mb-2 flex items-center gap-1"><FileText className="w-4 h-4" /> Proof of Delivery</h4>
                  <div className="bg-gray-50 rounded-lg p-3 space-y-1 text-sm">
                    {selectedOrder.recipient_name && <p><span className="text-gray-500">Recipient:</span> {selectedOrder.recipient_name}</p>}
                    {selectedOrder.delivery_notes && <p><span className="text-gray-500">Notes:</span> {selectedOrder.delivery_notes}</p>}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── Tracking ──────────────────────────── */}
      {tab === 'tracking' && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Active Deliveries</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {orders?.filter((o: any) => o.status === 'delivering' || o.status === 'packing').map((order: any) => (
              <div key={order.id} className="border rounded-lg p-4 hover:shadow-md transition">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-bold text-gray-600">{order.order_number}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(order.status)}`}>{order.status}</span>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2"><User className="w-4 h-4 text-gray-400" /><span className="font-medium">{order.customer_name}</span></div>
                  <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-gray-400" /><span>{order.customer_phone}</span></div>
                  {order.customer_address && (
                    <div className="flex items-start gap-2"><MapPin className="w-4 h-4 text-gray-400 mt-0.5" /><span className="text-xs text-gray-600">{order.customer_address}</span></div>
                  )}
                  <div className="flex items-center gap-2"><Package className="w-4 h-4 text-gray-400" /><span>{formatCurrency(order.total_amount)}</span></div>
                  {order.delivery_boy_name && (
                    <div className="flex items-center gap-2 pt-2 border-t"><Bike className="w-4 h-4 text-blue-500" /><span className="text-blue-600 font-medium">{order.delivery_boy_name}</span></div>
                  )}
                </div>
                {order.status === 'delivering' && (
                  <button onClick={() => { setSelectedOrder(order) }}
                    className="w-full mt-3 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">
                    <CheckCircle className="w-4 h-4 inline mr-1" /> Mark Delivered
                  </button>
                )}
                <button onClick={() => { setSelectedOrder(order); (order.status !== 'delivering') && null }}
                  className="w-full mt-2 py-1.5 border rounded-lg text-sm hover:bg-gray-50">View Details</button>
              </div>
            ))}
            {(!orders || orders.filter((o: any) => o.status === 'delivering' || o.status === 'packing').length === 0) && (
              <div className="col-span-full text-center py-12 text-gray-400">
                <Navigation className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No active deliveries</p>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* ─── Delivery Zones ────────────────────── */}
      {tab === 'zones' && <DeliveryZoneManager />}
    </div>
  )
}

function DeliveryChargeCalculator() {
  const [distance, setDistance] = useState(5)
  const [orderAmount, setOrderAmount] = useState(500)
  const [area, setArea] = useState('')
  const [charge, setCharge] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const { data: zones } = useQuery({
    queryKey: ['delivery-zones'],
    queryFn: () => deliveryAPI.zones.list().then(r => r.data),
  })

  const calculate = async () => {
    setLoading(true)
    try {
      const res = await deliveryAPI.calculateCharge({ distance_km: distance, order_amount: orderAmount, area: area || undefined })
      setCharge(res.data)
    } catch { toast.error('Failed to calculate') }
    finally { setLoading(false) }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Distance (km)</label>
          <input type="number" value={distance} onChange={(e) => setDistance(+e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" min="0.5" step="0.5" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Order Amount (৳)</label>
          <input type="number" value={orderAmount} onChange={(e) => setOrderAmount(+e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" min="0" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Zone / Area</label>
          <select value={area} onChange={(e) => setArea(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
            <option value="">Default pricing</option>
            {zones?.map((z: any) => <option key={z.id} value={z.name}>{z.name}</option>)}
          </select>
        </div>
        <button onClick={calculate} disabled={loading} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
          Calculate
        </button>
      </div>
      <div>
        {charge && (
          <div className="space-y-2 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium text-gray-700 text-sm">Charge Breakdown</h4>
            <div className="flex justify-between text-sm"><span className="text-gray-500">Base Charge</span><span>৳{charge.base_charge.toFixed(2)}</span></div>
            <div className="flex justify-between text-sm"><span className="text-gray-500">Distance Charge ({distance}km)</span><span>৳{charge.distance_charge.toFixed(2)}</span></div>
            <div className="flex justify-between text-lg font-bold border-t pt-2"><span>Total</span><span className="text-blue-600">৳{charge.total_charge.toFixed(2)}</span></div>
          </div>
        )}
      </div>
    </div>
  )
}

function DeliveryZoneManager() {
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', city: '', base_charge: 30, per_km_rate: 10, min_order_free_delivery: 1000 })

  const { data: zones } = useQuery({
    queryKey: ['delivery-zones'],
    queryFn: () => deliveryAPI.zones.list().then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => deliveryAPI.zones.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['delivery-zones'] }); setShowForm(false); setForm({ name: '', city: '', base_charge: 30, per_km_rate: 10, min_order_free_delivery: 1000 }); toast.success('Zone created') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deliveryAPI.zones.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['delivery-zones'] }); toast.success('Zone deleted') },
  })

  return (
    <Card>
      <div className="p-4 border-b flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">Delivery Zones</h3>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"><Plus className="w-4 h-4" /> Add Zone</button>
      </div>

      {showForm && (
        <div className="p-4 border-b bg-gray-50">
          <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(form) }} className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Zone Name *</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" required />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">City</label>
              <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Base Charge (৳)</label>
              <input type="number" value={form.base_charge} onChange={(e) => setForm({ ...form, base_charge: +e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Per KM Rate (৳)</label>
              <input type="number" value={form.per_km_rate} onChange={(e) => setForm({ ...form, per_km_rate: +e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Free Delivery Min (৳)</label>
              <input type="number" value={form.min_order_free_delivery} onChange={(e) => setForm({ ...form, min_order_free_delivery: +e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div className="md:col-span-5 flex gap-2">
              <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">Save Zone</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="text-left px-4 py-3 font-medium text-gray-600">Zone Name</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">City</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Base Charge</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Per KM</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Free Delivery Min</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">Active</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600"></th>
            </tr>
          </thead>
          <tbody>
            {zones?.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">No zones defined</td></tr>
            ) : zones?.map((z: any) => (
              <tr key={z.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{z.name}</td>
                <td className="px-4 py-3 text-xs">{z.city || '-'}</td>
                <td className="px-4 py-3 text-right">{formatCurrency(z.base_charge)}</td>
                <td className="px-4 py-3 text-right">{formatCurrency(z.per_km_rate)}</td>
                <td className="px-4 py-3 text-right">{formatCurrency(z.min_order_free_delivery)}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${z.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {z.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <button onClick={() => { if (confirm('Delete this zone?')) deleteMutation.mutate(z.id) }} className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
