'use client'

import { useState } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { storeAPI } from '@/lib/api'
import { Package, Search, Phone, ChevronRight, Truck, CheckCircle, Clock, XCircle } from 'lucide-react'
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

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [order, setOrder] = useState<any>(null)

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await storeAPI.orders.track(orderNumber, phone)
      setOrder(res.data)
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Order not found')
      setOrder(null)
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Header />
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border shadow-sm p-6 md:p-8 mb-6">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package className="w-8 h-8 text-blue-600" />
            </div>
            <h1 className="text-xl font-bold text-gray-900">Track Your Order</h1>
            <p className="text-sm text-gray-500 mt-1">Track your order status using order number and phone</p>
          </div>

          <form onSubmit={handleTrack} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Order Number</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="text" value={orderNumber} onChange={e => setOrderNumber(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500" required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500" required />
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition disabled:opacity-50">
              {loading ? 'Tracking...' : 'Track Order'} <Package className="w-4 h-4" />
            </button>
          </form>
        </div>

        {order && (
          <div className="bg-white rounded-2xl border shadow-sm p-6 md:p-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Order #{order.order_number || order.id.slice(0, 8)}</h2>
              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${statusColors[order.status] || 'text-gray-600 bg-gray-100'}`}>
                {(() => {
                  const StatusIcon = statusIcons[order.status]
                  return StatusIcon ? <StatusIcon /> : null
                })()}
                {order.status}
              </span>
            </div>
            <div className="space-y-3">
              {order.items?.map((item: any) => (
                <div key={item.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{item.product_name}</p>
                    <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                  </div>
                  <span className="text-sm font-semibold">৳{(item.total_price || item.unit_price * item.quantity).toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center mt-4 pt-4 border-t">
              <span className="text-gray-500">Total</span>
              <span className="font-bold text-lg">৳{(order.total_amount || 0).toLocaleString()}</span>
            </div>
            <div className="mt-4">
              <Link href="/" className="text-sm text-blue-600 hover:underline">Continue Shopping</Link>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  )
}
