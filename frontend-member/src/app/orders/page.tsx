'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { storeAPI } from '@/lib/api'
import { formatCurrency, getMemberToken, getCustomerToken, clearMemberSession } from '@/lib/utils'
import { Package, Clock, CheckCircle, XCircle, Truck, ShoppingBag, ChevronRight, RotateCw, Ban } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'

const statusIcons: Record<string, any> = {
  pending: Clock, confirmed: Package, packing: Package,
  delivering: Truck, delivered: CheckCircle, completed: CheckCircle,
  cancelled: XCircle,
}

const statusColors: Record<string, string> = {
  pending: 'text-yellow-600 bg-yellow-100',
  confirmed: 'text-blue-600 bg-blue-100',
  packing: 'text-indigo-600 bg-indigo-100',
  delivering: 'text-purple-600 bg-purple-100',
  delivered: 'text-green-600 bg-green-100',
  completed: 'text-green-600 bg-green-100',
  cancelled: 'text-red-600 bg-red-100',
}

export default function OrdersPage() {
  const router = useRouter()
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const [cancelling, setCancelling] = useState<string | null>(null)
  const [reordering, setReordering] = useState<string | null>(null)

  useEffect(() => {
    const token = getMemberToken() || getCustomerToken()
    if (!token) { router.push('/customer/login'); return }
    storeAPI.orders.list({ limit: 20 }).then(r => {
      setOrders(r.data?.items || r.data || [])
    }).catch(() => {
      clearMemberSession()
      localStorage.removeItem('customer_token')
      router.push('/customer/login')
    }).finally(() => setLoading(false))
  }, [])

  const handleCancel = async (orderId: string) => {
    setCancelling(orderId)
    try {
      await storeAPI.orders.cancel(orderId)
      toast.success('অর্ডার বাতিল করা হয়েছে')
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'cancelled' } : o))
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'বাতিল করতে ব্যর্থ')
    }
    setCancelling(null)
  }

  const handleReorder = async (orderId: string) => {
    setReordering(orderId)
    try {
      const res = await storeAPI.orders.reorder(orderId)
      toast.success('নতুন অর্ডার তৈরি হয়েছে!')
      router.push(`/orders/${res.data.order_id}`)
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'পুনরায় অর্ডার করতে ব্যর্থ')
    }
    setReordering(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <ShoppingBag className="w-6 h-6" /> My Orders
        </h1>

        {loading ? (
          <div className="space-y-4">
            {[1,2,3].map(i => <div key={i} className="bg-white rounded-xl border p-6 animate-pulse space-y-3">
              <div className="h-4 bg-gray-100 rounded w-1/3" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
            </div>)}
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-16">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">No orders yet</p>
            <Link href="/" className="btn-primary inline-flex items-center gap-2">Start Shopping</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order: any) => {
              const StatusIcon = statusIcons[order.status] || Package
              const statusColor = statusColors[order.status] || 'text-gray-600 bg-gray-100'
              return (
                <Link key={order.id} href={`/orders/${order.id}`}
                  className="block bg-white rounded-xl border p-4 hover:shadow-md transition">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-semibold text-sm">#{order.order_number || order.id.slice(0, 8)}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {order.created_at ? format(new Date(order.created_at), 'MMM d, yyyy h:mm a') : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${statusColor}`}>
                        <StatusIcon className="w-3 h-3" />{order.status}
                      </span>
                      <ChevronRight className="w-4 h-4 text-gray-300" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    {order.items?.slice(0, 3).map((item: any) => (
                      <div key={item.id || item.product_id} className="flex justify-between text-sm">
                        <span className="text-gray-600">{item.quantity}× {item.product_name || 'Item'}</span>
                        <span className="text-gray-800">{formatCurrency(item.total_price || item.unit_price * item.quantity)}</span>
                      </div>
                    ))}
                    {order.items?.length > 3 && (
                      <p className="text-xs text-gray-400">+{order.items.length - 3} more items</p>
                    )}
                  </div>
                  <div className="flex justify-between items-center mt-3 pt-3 border-t text-sm">
                    <span className="text-gray-500 capitalize">{order.order_type === 'delivery' ? 'Home Delivery' : order.order_type === 'online' ? 'Online Order' : 'Store Pickup'}</span>
                    <span className="font-bold text-lg">{formatCurrency(order.total_amount)}</span>
                  </div>
                  <div className="flex gap-2 mt-2 pt-2 border-t">
                    {['pending', 'confirmed'].includes(order.status) && (
                      <button
                        onClick={(e) => { e.preventDefault(); handleCancel(order.id) }}
                        disabled={cancelling === order.id}
                        className="text-xs flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition disabled:opacity-50"
                      >
                        <Ban className="w-3 h-3" /> {cancelling === order.id ? 'বাতিল হচ্ছে...' : 'বাতিল করুন'}
                      </button>
                    )}
                    {order.status === 'completed' && (
                      <button
                        onClick={(e) => { e.preventDefault(); handleReorder(order.id) }}
                        disabled={reordering === order.id}
                        className="text-xs flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-50 text-primary-600 hover:bg-primary-100 transition disabled:opacity-50"
                      >
                        <RotateCw className="w-3 h-3" /> {reordering === order.id ? 'নতুন হচ্ছে...' : 'পুনরায় অর্ডার করুন'}
                      </button>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
      <Footer />
    </div>
  )
}
