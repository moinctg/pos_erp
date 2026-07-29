'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { storeAPI } from '@/lib/api'
import { formatCurrency, getMemberToken } from '@/lib/utils'
import { Package, MapPin, CreditCard, Clock, CheckCircle, XCircle, Truck, ArrowLeft, Download, Ban, RotateCw } from 'lucide-react'
import { toast } from 'sonner'

const STATUS_CONFIG: Record<string, { label: string; icon: any; color: string }> = {
  pending: { label: 'Pending', icon: Clock, color: 'text-yellow-600 bg-yellow-100' },
  confirmed: { label: 'Confirmed', icon: CheckCircle, color: 'text-blue-600 bg-blue-100' },
  packing: { label: 'Packing', icon: Package, color: 'text-purple-600 bg-purple-100' },
  delivering: { label: 'Delivering', icon: Truck, color: 'text-orange-600 bg-orange-100' },
  delivered: { label: 'Delivered', icon: CheckCircle, color: 'text-green-600 bg-green-100' },
  completed: { label: 'Completed', icon: CheckCircle, color: 'text-green-600 bg-green-100' },
  cancelled: { label: 'Cancelled', icon: XCircle, color: 'text-red-600 bg-red-100' },
}

const STATUS_FLOW = ['pending', 'confirmed', 'packing', 'delivering', 'delivered', 'completed']

export default function OrderDetailPage() {
  const { id } = useParams()
  const router = useRouter()
  const [order, setOrder] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = getMemberToken()
    if (!token) { router.push('/login'); return }
    loadOrder()
  }, [id])

  const loadOrder = async () => {
    try {
      const res = await storeAPI.orders.get(id as string)
      setOrder(res.data)
    } catch {
      toast.error('Order not found')
      router.push('/orders')
    }
    setLoading(false)
  }

  const currentIdx = order ? STATUS_FLOW.indexOf(order.status) : -1

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        <Header />
        <div className="max-w-3xl mx-auto px-4 py-12 text-center text-gray-400">Loading...</div>
        <Footer />
      </div>
    )
  }

  if (!order) return null

  const statusCfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending
  const StatusIcon = statusCfg.icon

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/orders" className="text-sm text-blue-600 hover:underline flex items-center gap-1 mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Orders
        </Link>

        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
          <div className="p-6 border-b">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-lg font-bold text-gray-900">Order #{order.order_number}</h1>
                <p className="text-sm text-gray-500">{new Date(order.created_at).toLocaleDateString('en-BD', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
              </div>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${statusCfg.color}`}>
                <StatusIcon className="w-4 h-4" /> {statusCfg.label}
              </span>
            </div>
          </div>

          <div className="p-6 border-b">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Order Timeline</h2>
            <div className="relative">
              <div className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-gray-200" />
              <div className="space-y-4">
                {STATUS_FLOW.map((s, i) => {
                  const cfg = STATUS_CONFIG[s]
                  const Icon = cfg.icon
                  const done = i <= currentIdx
                  return (
                    <div key={s} className="flex items-center gap-3">
                      <div className={`w-4 h-4 rounded-full border-2 shrink-0 z-10 ${
                        done ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-300'
                      }`}>
                        {done && <CheckCircle className="w-4 h-4 text-white" />}
                      </div>
                      <span className={`text-sm ${done ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>{cfg.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="p-6 border-b">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Items</h2>
            <div className="space-y-3">
              {order.items?.map((item: any) => (
                <div key={item.id} className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">
                    <Package className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link href={`/products/${item.product_id}`} className="text-sm font-medium text-gray-900 hover:text-blue-600 line-clamp-1">
                      {item.product_name}
                    </Link>
                    <p className="text-xs text-gray-500">Qty: {item.quantity} x {formatCurrency(item.member_price || item.unit_price)}</p>
                  </div>
                  <p className="text-sm font-semibold">{formatCurrency(item.total_price)}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 border-b">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Delivery Details</h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Method:</span>
                <p className="font-medium capitalize">{order.order_type}</p>
              </div>
              {order.customer_address && (
                <div className="col-span-2">
                  <span className="text-gray-500">Address:</span>
                  <p className="font-medium">{order.customer_address}</p>
                </div>
              )}
              {order.delivery_charge > 0 && (
                <div>
                  <span className="text-gray-500">Delivery Charge:</span>
                  <p className="font-medium">{formatCurrency(order.delivery_charge)}</p>
                </div>
              )}
            </div>
          </div>

          <div className="p-6">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Payment Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span>{formatCurrency(order.subtotal)}</span></div>
              {order.delivery_charge > 0 && <div className="flex justify-between"><span className="text-gray-500">Delivery</span><span>{formatCurrency(order.delivery_charge)}</span></div>}
              {order.discount_amount > 0 && <div className="flex justify-between"><span className="text-gray-500">Discount</span><span className="text-green-600">-{formatCurrency(order.discount_amount)}</span></div>}
              <div className="flex justify-between font-bold text-base border-t pt-2">
                <span>Total</span><span>{formatCurrency(order.total_amount)}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>Payment: <span className="capitalize">{order.payment_method?.replace(/_/g, ' ')}</span></span>
                <span className={`font-medium ${order.payment_status === 'paid' ? 'text-green-600' : 'text-yellow-600'}`}>
                  {order.payment_status}
                </span>
              </div>
              {order.loyalty_points_earned > 0 && (
                <div className="text-xs text-blue-600">+{order.loyalty_points_earned} loyalty points earned</div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            {['pending', 'confirmed'].includes(order.status) && (
              <button
                onClick={async () => {
                  try {
                    await storeAPI.orders.cancel(order.id)
                    toast.success('অর্ডার বাতিল করা হয়েছে')
                    loadOrder()
                  } catch (err: any) {
                    toast.error(err.response?.data?.detail || 'বাতিল করতে ব্যর্থ')
                  }
                }}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-50 text-red-600 rounded-xl font-medium text-sm hover:bg-red-100 transition"
              >
                <Ban className="w-4 h-4" /> অর্ডার বাতিল করুন
              </button>
            )}
            {order.status === 'completed' && (
              <button
                onClick={async () => {
                  try {
                    const res = await storeAPI.orders.reorder(order.id)
                    toast.success('নতুন অর্ডার তৈরি হয়েছে!')
                    router.push(`/orders/${res.data.order_id}`)
                  } catch (err: any) {
                    toast.error(err.response?.data?.detail || 'পুনরায় অর্ডার করতে ব্যর্থ')
                  }
                }}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-primary-50 text-primary-600 rounded-xl font-medium text-sm hover:bg-primary-100 transition"
              >
                <RotateCw className="w-4 h-4" /> পুনরায় অর্ডার করুন
              </button>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}
