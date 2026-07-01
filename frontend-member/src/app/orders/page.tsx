'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'
import { storeAPI } from '@/lib/api'
import { formatCurrency, getMemberToken, clearMemberSession } from '@/lib/utils'
import { Package, Clock, CheckCircle, XCircle, Truck } from 'lucide-react'
import { format } from 'date-fns'

const statusIcons: Record<string, any> = {
  pending: Clock, confirmed: Package, processing: Package,
  delivering: Truck, delivered: CheckCircle, cancelled: XCircle,
}

const statusColors: Record<string, string> = {
  pending: 'text-yellow-600 bg-yellow-100',
  confirmed: 'text-blue-600 bg-blue-100',
  processing: 'text-indigo-600 bg-indigo-100',
  delivering: 'text-purple-600 bg-purple-100',
  delivered: 'text-green-600 bg-green-100',
  cancelled: 'text-red-600 bg-red-100',
}

export default function OrdersPage() {
  const router = useRouter()
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!getMemberToken()) { router.push('/login'); return }
    storeAPI.orders.list({ limit: 20 }).then(r => setOrders(r.data)).catch(() => {
      clearMemberSession()
      router.push('/login')
    }).finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <Package className="w-6 h-6" /> My Orders
        </h1>

        {loading ? (
          <div className="space-y-4">
            {[1,2,3].map(i => <div key={i} className="bg-white rounded-xl border p-6 animate-pulse space-y-3">
              <div className="h-4 bg-gray-100 rounded w-1/3" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
            </div>)}
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border">
            <Package className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <p className="text-gray-400 text-lg">No orders yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order: any) => {
              const StatusIcon = statusIcons[order.status] || Package
              const statusColor = statusColors[order.status] || 'text-gray-600 bg-gray-100'
              return (
                <div key={order.id} className="bg-white rounded-xl border p-4 hover:shadow-sm transition">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-semibold text-sm">{order.order_number || `#${order.id.slice(0, 8)}`}</p>
                      <p className="text-xs text-gray-400">{order.created_at ? format(new Date(order.created_at), 'MMM d, yyyy h:mm a') : ''}</p>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${statusColor}`}>
                      <StatusIcon className="w-3 h-3" />
                      {order.status}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {order.items?.slice(0, 3).map((item: any) => (
                      <div key={item.id || item.product_id} className="flex justify-between text-sm">
                        <span className="text-gray-600">{item.quantity}× {item.product_name || item.product?.name || 'Item'}</span>
                        <span className="text-gray-800">{formatCurrency(item.unit_price * item.quantity)}</span>
                      </div>
                    ))}
                    {order.items?.length > 3 && (
                      <p className="text-xs text-gray-400">+{order.items.length - 3} more items</p>
                    )}
                  </div>
                  <div className="flex justify-between items-center mt-3 pt-3 border-t text-sm">
                    <span className="text-gray-500">
                      {order.delivery_method === 'delivery' ? '🚚 Home Delivery' : '🏪 Store Pickup'}
                    </span>
                    <span className="font-bold text-primary-600">{formatCurrency(order.total_amount || order.grand_total)}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
