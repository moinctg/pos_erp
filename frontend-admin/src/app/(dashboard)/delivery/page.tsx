'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { deliveryAPI, posAPI } from '@/lib/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import {
  Navigation, Package, Bike, CheckCircle,
  Clock, MapPin, Phone, User,
} from 'lucide-react'

type Tab = 'dashboard' | 'assign' | 'tracking'

export default function DeliveryPage() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<Tab>('dashboard')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedOrder, setSelectedOrder] = useState<any>(null)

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

  const assignMutation = useMutation({
    mutationFn: ({ order_id, delivery_boy_id }: any) => deliveryAPI.assign({ order_id, delivery_boy_id }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['delivery'] }); toast.success('Assigned') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const statusMutation = useMutation({
    mutationFn: (data: any) => deliveryAPI.updateStatus(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['delivery'] }); toast.success('Status updated') },
  })

  const tabs = [
    { id: 'dashboard' as Tab, label: 'Dashboard', icon: Navigation },
    { id: 'assign' as Tab, label: 'Assign Orders', icon: Bike },
    { id: 'tracking' as Tab, label: 'Tracking', icon: MapPin },
  ]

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

      {tab === 'dashboard' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <Card className="p-5">
              <div className="text-center">
                <p className="text-3xl font-bold text-yellow-600">{dashboard?.pending || 0}</p>
                <p className="text-xs text-gray-500 mt-1">Pending</p>
              </div>
            </Card>
            <Card className="p-5">
              <div className="text-center">
                <p className="text-3xl font-bold text-blue-600">{dashboard?.packing || 0}</p>
                <p className="text-xs text-gray-500 mt-1">Packing</p>
              </div>
            </Card>
            <Card className="p-5">
              <div className="text-center">
                <p className="text-3xl font-bold text-orange-600">{dashboard?.delivering || 0}</p>
                <p className="text-xs text-gray-500 mt-1">On Delivery</p>
              </div>
            </Card>
            <Card className="p-5">
              <div className="text-center">
                <p className="text-3xl font-bold text-green-600">{dashboard?.delivered_today || 0}</p>
                <p className="text-xs text-gray-500 mt-1">Delivered Today</p>
              </div>
            </Card>
            <Card className="p-5">
              <div className="text-center">
                <p className="text-3xl font-bold text-indigo-600">{dashboard?.total_delivery_boys || 0}</p>
                <p className="text-xs text-gray-500 mt-1">Delivery Boys</p>
              </div>
            </Card>
          </div>

          <Card className="p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Delivery Charge Calculator</h3>
            <DeliveryChargeCalculator />
          </Card>
        </>
      )}

      {tab === 'assign' && (
        <Card>
          <div className="p-4 border-b flex items-center gap-4">
            <h3 className="font-semibold text-gray-900">Pending Delivery Orders</h3>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 border rounded text-sm">
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="packing">Packing</option>
              <option value="delivering">Delivering</option>
              <option value="delivered">Delivered</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Order #</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Customer</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Address</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Total</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Delivery Boy</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders?.map((order: any) => (
                  <tr key={order.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs">{order.order_number}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{order.customer_name}</p>
                      <p className="text-xs text-gray-400">{order.customer_phone}</p>
                    </td>
                    <td className="px-4 py-3 text-xs max-w-[200px] truncate">{order.customer_address}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatCurrency(order.total_amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                        order.status === 'delivering' ? 'bg-orange-100 text-orange-800' :
                        order.status === 'packing' ? 'bg-blue-100 text-blue-800' :
                        'bg-gray-100 text-gray-600'
                      }`}>{order.status}</span>
                    </td>
                    <td className="px-4 py-3 text-xs">{order.delivery_boy_name || 'Unassigned'}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {(!order.delivery_boy_id && order.status === 'pending') && (
                          <select
                            onChange={(e) => {
                              if (e.target.value) assignMutation.mutate({ order_id: order.id, delivery_boy_id: e.target.value })
                            }}
                            className="px-2 py-1 border rounded text-xs"
                            defaultValue=""
                          >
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
                          <button onClick={() => statusMutation.mutate({ order_id: order.id, status: 'delivered' })}
                            className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs">
                            <CheckCircle className="w-3 h-3 inline" /> Confirm
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {(!orders || orders.length === 0) && (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-400">No delivery orders</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'tracking' && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Delivery Tracking</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {orders?.filter((o: any) => o.status === 'delivering' || o.status === 'packing').map((order: any) => (
              <div key={order.id} className="border rounded-lg p-4 hover:shadow-md transition">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-bold text-gray-600">{order.order_number}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    order.status === 'delivering' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'
                  }`}>{order.status}</span>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-gray-400" />
                    <span className="font-medium">{order.customer_name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span>{order.customer_phone}</span>
                  </div>
                  {order.customer_address && (
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                      <span className="text-xs text-gray-600">{order.customer_address}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-gray-400" />
                    <span>{formatCurrency(order.total_amount)}</span>
                  </div>
                  {order.delivery_boy_name && (
                    <div className="flex items-center gap-2 pt-2 border-t">
                      <Bike className="w-4 h-4 text-blue-500" />
                      <span className="text-blue-600 font-medium">{order.delivery_boy_name}</span>
                    </div>
                  )}
                </div>
                {order.status === 'delivering' && (
                  <button onClick={() => statusMutation.mutate({ order_id: order.id, status: 'delivered' })}
                    className="w-full mt-3 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">
                    Mark as Delivered
                  </button>
                )}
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
    </div>
  )
}

function DeliveryChargeCalculator() {
  const [distance, setDistance] = useState(5)
  const [orderAmount, setOrderAmount] = useState(500)
  const [charge, setCharge] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const calculate = async () => {
    setLoading(true)
    try {
      const res = await deliveryAPI.calculateCharge({ distance_km: distance, order_amount: orderAmount })
      setCharge(res.data)
    } catch { toast.error('Failed to calculate') }
    finally { setLoading(false) }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Distance (km)</label>
          <input type="number" value={distance} onChange={(e) => setDistance(+e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm" min="0.5" step="0.5" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Order Amount (৳)</label>
          <input type="number" value={orderAmount} onChange={(e) => setOrderAmount(+e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm" min="0" />
        </div>
        <button onClick={calculate} disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
          Calculate
        </button>
      </div>
      <div>
        {charge && (
          <div className="space-y-3 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium text-gray-700">Charge Breakdown</h4>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Base Charge</span>
              <span>৳{charge.base_charge.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Distance Charge ({distance}km × ৳10)</span>
              <span>৳{charge.distance_charge.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold border-t pt-2">
              <span>Total</span>
              <span className="text-blue-600">৳{charge.total_charge.toFixed(2)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
