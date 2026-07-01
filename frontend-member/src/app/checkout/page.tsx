'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'
import { storeAPI } from '@/lib/api'
import { formatCurrency, getCart, saveCart, getMemberToken, clearMemberSession } from '@/lib/utils'
import { CreditCard, MapPin, Truck, Store, CheckCircle } from 'lucide-react'
import { toast } from 'sonner'

type DeliveryMethod = 'pickup' | 'delivery'

export default function CheckoutPage() {
  const router = useRouter()
  const [items, setItems] = useState<any[]>([])
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('pickup')
  const [address, setAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [ordered, setOrdered] = useState(false)

  useEffect(() => {
    const cart = getCart()
    if (cart.length === 0) router.push('/cart')
    setItems(cart)
  }, [])

  const subtotal = items.reduce((s, i) => s + i.quantity * (i.product.member_price || i.product.selling_price), 0)
  const deliveryCharge = deliveryMethod === 'delivery' && subtotal < 1000 ? (subtotal >= 500 ? subtotal * 0.05 : 50) : 0
  const total = subtotal + deliveryCharge

  if (!getMemberToken()) {
    router.push('/login')
    return null
  }

  const placeOrder = async () => {
    if (!getMemberToken()) { toast.error('Please login first'); return }
    setLoading(true)
    try {
      const payload = {
        items: items.map(i => ({
          product_id: i.product.id,
          quantity: i.quantity,
          unit_price: i.product.member_price || i.product.selling_price,
        })),
        delivery_method: deliveryMethod,
        delivery_address: deliveryMethod === 'delivery' ? address : undefined,
        notes: notes || undefined,
      }
      const res = await storeAPI.cart.checkout(payload)
      saveCart([])
      window.dispatchEvent(new Event('cart-update'))
      setOrdered(true)
      toast.success('Order placed successfully')
    } catch (err: any) {
      if (err.response?.status === 401) {
        clearMemberSession()
        router.push('/login')
        return
      }
      toast.error(err.response?.data?.detail || 'Checkout failed')
    }
    setLoading(false)
  }

  if (ordered) {
    return (
      <div>
        <Header />
        <div className="max-w-lg mx-auto px-4 py-20 text-center">
          <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-6" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Order Placed!</h1>
          <p className="text-gray-500 mb-8">Your order has been submitted successfully.</p>
          <button onClick={() => router.push('/orders')}
            className="px-6 py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700">
            View Orders
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold mb-6">Checkout</h1>

        <div className="grid md:grid-cols-5 gap-6">
          <div className="md:col-span-3 space-y-4">
            <div className="bg-white rounded-xl border p-4">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Truck className="w-5 h-5" /> Delivery Method
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setDeliveryMethod('pickup')}
                  className={`p-3 rounded-xl border text-center transition ${
                    deliveryMethod === 'pickup' ? 'border-primary-500 bg-primary-50 text-primary-700' : 'hover:bg-gray-50'
                  }`}>
                  <Store className="w-6 h-6 mx-auto mb-1" />
                  <p className="text-sm font-medium">Store Pickup</p>
                  <p className="text-xs text-gray-400">Free</p>
                </button>
                <button onClick={() => setDeliveryMethod('delivery')}
                  className={`p-3 rounded-xl border text-center transition ${
                    deliveryMethod === 'delivery' ? 'border-primary-500 bg-primary-50 text-primary-700' : 'hover:bg-gray-50'
                  }`}>
                  <Truck className="w-6 h-6 mx-auto mb-1" />
                  <p className="text-sm font-medium">Home Delivery</p>
                  <p className="text-xs text-gray-400">{deliveryCharge > 0 ? formatCurrency(deliveryCharge) : 'Free'}</p>
                </button>
              </div>
            </div>

            {deliveryMethod === 'delivery' && (
              <div className="bg-white rounded-xl border p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <MapPin className="w-5 h-5" /> Delivery Address
                </h3>
                <textarea value={address} onChange={e => setAddress(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none"
                  rows={3} placeholder="Enter your delivery address" required />
              </div>
            )}

            <div className="bg-white rounded-xl border p-4">
              <h3 className="font-semibold text-gray-900 mb-2">Order Notes</h3>
              <textarea value={notes} onChange={e => setNotes(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" rows={2}
                placeholder="Any special instructions?" />
            </div>

            <div className="bg-white rounded-xl border p-4 space-y-2">
              <h3 className="font-semibold text-gray-900 mb-3">Order Summary</h3>
              {items.map(i => (
                <div key={i.product.id} className="flex justify-between text-sm">
                  <span className="text-gray-600">{i.quantity}× {i.product.name}</span>
                  <span>{formatCurrency(i.quantity * (i.product.member_price || i.product.selling_price))}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="md:col-span-2">
            <div className="bg-white rounded-xl border p-6 space-y-3 sticky top-24">
              <h3 className="font-semibold text-gray-900">Payment Summary</h3>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Subtotal ({items.length} items)</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {deliveryCharge > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Delivery</span>
                  <span>{formatCurrency(deliveryCharge)}</span>
                </div>
              )}
              {subtotal >= 1000 && deliveryMethod === 'delivery' && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Free delivery</span>
                  <span>-{formatCurrency(deliveryCharge)}</span>
                </div>
              )}
              <div className="border-t pt-3 flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
              <button onClick={placeOrder} disabled={loading || (deliveryMethod === 'delivery' && !address)}
                className="w-full flex items-center justify-center gap-2 py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition disabled:opacity-50 mt-4">
                <CreditCard className="w-5 h-5" /> {loading ? 'Placing...' : `Pay ${formatCurrency(total)}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
