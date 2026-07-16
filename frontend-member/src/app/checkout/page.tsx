'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { storeAPI } from '@/lib/api'
import { formatCurrency, getCart, saveCart, getMemberToken, getCustomerToken, getMemberData, clearMemberSession } from '@/lib/utils'
import { CreditCard, MapPin, Truck, Store, CheckCircle, Smartphone, Landmark, Tag, Plus } from 'lucide-react'
import { toast } from 'sonner'

type DeliveryMethod = 'pickup' | 'delivery'
type PaymentOption = 'credit' | 'bkash' | 'nagad' | 'rocket' | 'ssl'

const PAYMENT_OPTIONS: { id: PaymentOption; name: string; icon: any }[] = [
  { id: 'credit', name: 'Member Credit', icon: CreditCard },
  { id: 'bkash', name: 'bKash', icon: Smartphone },
  { id: 'nagad', name: 'Nagad', icon: Smartphone },
  { id: 'rocket', name: 'Rocket', icon: Smartphone },
  { id: 'ssl', name: 'SSL Commerz', icon: Landmark },
]

export default function CheckoutPage() {
  const router = useRouter()
  const [items, setItems] = useState<any[]>([])
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('pickup')
  const [selectedAddressId, setSelectedAddressId] = useState<string>('')
  const [manualAddress, setManualAddress] = useState('')
  const [addresses, setAddresses] = useState<any[]>([])
  const [notes, setNotes] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentOption>('credit')
  const [loading, setLoading] = useState(false)
  const [ordered, setOrdered] = useState(false)
  const [couponCode, setCouponCode] = useState('')
  const [couponDiscount, setCouponDiscount] = useState(0)
  const [validatingCoupon, setValidatingCoupon] = useState(false)

  const token = getMemberToken() || getCustomerToken()

  useEffect(() => {
    if (!token) { router.push('/customer/login'); return }
    const cart = getCart()
    if (cart.length === 0) router.push('/cart')
    setItems(cart)
    storeAPI.addresses.list().then(r => {
      setAddresses(r.data || [])
      const def = r.data?.find((a: any) => a.is_default)
      if (def) setSelectedAddressId(def.id)
    }).catch(() => {})
  }, [])

  const subtotal = items.reduce((s, i) => s + i.quantity * (i.product.member_price || i.product.selling_price), 0)
  const deliveryCharge = deliveryMethod === 'delivery' && subtotal < 1000 ? (subtotal >= 500 ? subtotal * 0.05 : 50) : 0
  const total = Math.max(0, subtotal + deliveryCharge - couponDiscount)

  const selectedAddress = addresses.find(a => a.id === selectedAddressId)
  const deliveryAddress = selectedAddress
    ? `${selectedAddress.address_line1}, ${selectedAddress.city}${selectedAddress.state ? `, ${selectedAddress.state}` : ''} - ${selectedAddress.recipient_name} (${selectedAddress.recipient_phone})`
    : manualAddress

  const validateCoupon = async () => {
    if (!couponCode.trim()) return
    setValidatingCoupon(true)
    try {
      const res = await storeAPI.cart.validateCoupon(couponCode.trim(), subtotal + deliveryCharge)
      const data = res.data
      if (data.valid) {
        const discount = data.discount_type === 'percentage'
          ? Math.min(subtotal * data.discount_value / 100, data.max_discount || Infinity)
          : data.discount_value
        setCouponDiscount(discount)
        toast.success(`Coupon applied! You saved ${formatCurrency(discount)}`)
      } else {
        toast.error(data.message || 'Invalid coupon')
        setCouponDiscount(0)
      }
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Invalid coupon code')
      setCouponDiscount(0)
    }
    setValidatingCoupon(false)
  }

  const placeOrder = async () => {
    if (!token) { toast.error('Please login first'); return }
    if (deliveryMethod === 'delivery' && !deliveryAddress) {
      toast.error('Please select or enter a delivery address'); return
    }
    setLoading(true)
    try {
      const memberData = getMemberData()
      const payload: any = {
        items: items.map(i => ({
          product_id: i.product.id,
          quantity: i.quantity,
          unit_price: i.product.member_price || i.product.selling_price,
        })),
        customer_name: customerName || memberData?.full_name || undefined,
        customer_phone: customerPhone || memberData?.phone || undefined,
        payment_method: paymentMethod,
        delivery_method: deliveryMethod,
        delivery_address: deliveryMethod === 'delivery' ? deliveryAddress : undefined,
        notes: notes || undefined,
      }
      const res = await storeAPI.cart.checkout(payload)
      saveCart([])
      window.dispatchEvent(new Event('cart-update'))
      setOrdered(true)
      toast.success('Order placed successfully!')
    } catch (err: any) {
      if (err.response?.status === 401) { clearMemberSession(); localStorage.removeItem('customer_token'); router.push('/customer/login'); return }
      toast.error(err.response?.data?.detail || 'Checkout failed')
    }
    setLoading(false)
  }

  if (!token) return null

  if (ordered) {
    return (
      <div>
        <Header />
        <div className="max-w-lg mx-auto px-4 py-20 text-center">
          <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-6" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Order Placed!</h1>
          <p className="text-gray-500 mb-8">Your order has been submitted successfully.</p>
          <button onClick={() => router.push('/orders')}
            className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700">
            View Orders
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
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
                    deliveryMethod === 'pickup' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'hover:bg-gray-50'
                  }`}>
                  <Store className="w-6 h-6 mx-auto mb-1" />
                  <p className="text-sm font-medium">Store Pickup</p>
                  <p className="text-xs text-gray-400">Free</p>
                </button>
                <button onClick={() => setDeliveryMethod('delivery')}
                  className={`p-3 rounded-xl border text-center transition ${
                    deliveryMethod === 'delivery' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'hover:bg-gray-50'
                  }`}>
                  <Truck className="w-6 h-6 mx-auto mb-1" />
                  <p className="text-sm font-medium">Home Delivery</p>
                  <p className="text-xs text-gray-400">{deliveryCharge > 0 ? formatCurrency(deliveryCharge) : 'Free'}</p>
                </button>
              </div>
            </div>

            {deliveryMethod === 'delivery' && (
              <div className="bg-white rounded-xl border p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                    <MapPin className="w-5 h-5" /> Delivery Address
                  </h3>
                  <Link href="/addresses" className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                    <Plus className="w-3 h-3" /> Manage Addresses
                  </Link>
                </div>

                {addresses.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {addresses.map(addr => (
                      <label key={addr.id} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition ${
                        selectedAddressId === addr.id ? 'border-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                      }`}>
                        <input type="radio" name="address" checked={selectedAddressId === addr.id}
                          onChange={() => setSelectedAddressId(addr.id)} className="mt-1" />
                        <div className="text-sm">
                          <span className="font-medium">{addr.recipient_name}</span>
                          {addr.label && <span className="text-xs text-gray-400 ml-2">({addr.label})</span>}
                          <p className="text-gray-500">{addr.address_line1}, {addr.city}</p>
                          <p className="text-gray-400">{addr.recipient_phone}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                )}

                <div>
                  <p className="text-xs text-gray-500 mb-1">Or enter address manually:</p>
                  <textarea value={manualAddress} onChange={e => { setManualAddress(e.target.value); setSelectedAddressId('') }}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    rows={2} placeholder="Full address with area, city, phone" />
                </div>
              </div>
            )}

            <div className="bg-white rounded-xl border p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Contact Info</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Your Name</label>
                  <input type="text" value={customerName} onChange={e => setCustomerName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Phone Number</label>
                  <input type="tel" value={customerPhone} onChange={e => setCustomerPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Payment Method</h3>
              <div className="grid grid-cols-3 gap-2">
                {PAYMENT_OPTIONS.map(opt => (
                  <button key={opt.id} onClick={() => setPaymentMethod(opt.id)}
                    className={`p-2 rounded-lg border text-center text-xs transition ${
                      paymentMethod === opt.id ? 'border-blue-500 bg-blue-50 text-blue-700' : 'hover:bg-gray-50'
                    }`}>
                    <opt.icon className="w-5 h-5 mx-auto mb-1" />
                    {opt.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl border p-4">
              <h3 className="font-semibold text-gray-900 mb-2">Order Notes</h3>
              <textarea value={notes} onChange={e => setNotes(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" rows={2}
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

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-gray-400" />
                  <input type="text" value={couponCode} onChange={e => setCouponCode(e.target.value)}
                    placeholder="Coupon code" className="flex-1 text-sm px-2 py-1.5 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
                  <button onClick={validateCoupon} disabled={validatingCoupon || !couponCode.trim()}
                    className="text-xs px-3 py-1.5 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50">
                    {validatingCoupon ? '...' : 'Apply'}
                  </button>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount</span>
                    <span>-{formatCurrency(couponDiscount)}</span>
                  </div>
                )}
              </div>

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
                  <span>Free delivery eligible</span>
                </div>
              )}
              <div className="border-t pt-3 flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
              <button onClick={placeOrder} disabled={loading || (deliveryMethod === 'delivery' && !deliveryAddress)}
                className="w-full flex items-center justify-center gap-2 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition disabled:opacity-50 mt-4">
                <CreditCard className="w-5 h-5" /> {loading ? 'Placing...' : `Pay ${formatCurrency(total)}`}
              </button>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}
