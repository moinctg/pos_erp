'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { storeAPI } from '@/lib/api'
import { formatCurrency, getCart, saveCart, getMemberToken, getCustomerToken, getMemberData, clearMemberSession } from '@/lib/utils'
import { CreditCard, MapPin, Truck, Store, CheckCircle, Smartphone, Landmark, Tag, Plus, QrCode, Shield, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import BanglaQRPayment from '@/components/BanglaQRPayment'

type DeliveryMethod = 'pickup' | 'delivery'
type PaymentOption = 'credit' | 'bkash' | 'nagad' | 'rocket' | 'ssl' | 'bangla_qr' | 'cod'

const PAYMENT_OPTIONS: { id: PaymentOption; name: string; icon: any; description?: string; color: string }[] = [
  { id: 'credit', name: 'মেম্বার ক্রেডিট', icon: CreditCard, color: 'primary' },
  { id: 'cod', name: 'ক্যাশ অন ডেলিভারি', icon: Truck, description: 'পণ্য হাতে পেয়ে পেমেন্ট করুন', color: 'green' },
  { id: 'bkash', name: 'bKash', icon: Smartphone, color: 'pink' },
  { id: 'nagad', name: 'Nagad', icon: Smartphone, color: 'orange' },
  { id: 'rocket', name: 'Rocket', icon: Smartphone, color: 'red' },
  { id: 'ssl', name: 'SSL Commerz', icon: Landmark, color: 'blue' },
  { id: 'bangla_qr', name: 'Bangla QR', icon: QrCode, description: 'bKash, Nagad, Rocket, Upay দিয়ে পেমেন্ট করুন', color: 'green' },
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
  const [processingPayment, setProcessingPayment] = useState(false)
  const [placedOrderId, setPlacedOrderId] = useState<string>('')
  const [couponCode, setCouponCode] = useState('')
  const [couponDiscount, setCouponDiscount] = useState(0)
  const [validatingCoupon, setValidatingCoupon] = useState(false)
  const [showBanglaQR, setShowBanglaQR] = useState(false)
  const [banglaQRAmount, setBanglaQRAmount] = useState(0)
  const [banglaQROrderId, setBanglaQROrderId] = useState('')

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
        toast.success(`কুপন প্রয়োগ হয়েছে! ${formatCurrency(discount)} সাশ্রয় হয়েছে`)
      } else {
        toast.error(data.message || 'অবৈধ কুপন')
        setCouponDiscount(0)
      }
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'কুপন কোড অবৈধ')
      setCouponDiscount(0)
    }
    setValidatingCoupon(false)
  }

  const placeOrder = async () => {
    if (!token) { toast.error('প্রথমে লগইন করুন'); return }
    if (deliveryMethod === 'delivery' && !deliveryAddress) {
      toast.error('ডেলিভারি ঠিকানা নির্বাচন করুন'); return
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
      const orderId = res.data.id
      saveCart([])
      window.dispatchEvent(new Event('cart-update'))

      if (paymentMethod === 'credit') {
        setOrdered(true)
        setPlacedOrderId(orderId)
        toast.success('অর্ডার সফলভাবে দেওয়া হয়েছে!')
      } else if (paymentMethod === 'bangla_qr') {
        setBanglaQROrderId(orderId)
        setBanglaQRAmount(total)
        setShowBanglaQR(true)
        setProcessingPayment(false)
      } else {
        setProcessingPayment(true)
        setPlacedOrderId(orderId)
        try {
          const gwMap: Record<string, string> = { bkash: 'bkash', nagad: 'nagad', rocket: 'rocket', ssl: 'ssl_commerz' }
          const gateway = gwMap[paymentMethod] || paymentMethod
          const payRes = await storeAPI.payments.fakeSimulate(orderId, gateway)
          if (payRes.data.status === 'SUCCESS') {
            toast.success('পেমেন্ট সফল!')
            router.push(`/payment/success?order_id=${orderId}&gateway=${gateway}`)
          } else {
            toast.error('পেমেন্ট ব্যর্থ। আবার চেষ্টা করুন।')
            setProcessingPayment(false)
          }
        } catch (payErr: any) {
          toast.error(payErr.response?.data?.detail || 'পেমেন্ট প্রক্রিয়া ব্যর্থ')
          setProcessingPayment(false)
        }
      }
    } catch (err: any) {
      if (err.response?.status === 401) { clearMemberSession(); localStorage.removeItem('customer_token'); router.push('/customer/login'); return }
      toast.error(err.response?.data?.detail || 'চেকআউট ব্যর্থ')
    }
    setLoading(false)
  }

  if (!token) return null

  if (processingPayment) {
    return (
      <div>
        <Header />
        <div className="max-w-lg mx-auto px-4 py-20 text-center">
          <div className="relative inline-flex items-center justify-center mb-6">
            <div className="animate-spin w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full" />
            <CreditCard className="w-6 h-6 text-primary-600 absolute" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">পেমেন্ট প্রক্রিয়া হচ্ছে...</h1>
          <p className="text-gray-500">অনুগ্রহ করে অপেক্ষা করুন।</p>
        </div>
      </div>
    )
  }

  if (showBanglaQR) {
    return (
      <div>
        <Header />
        <div className="max-w-lg mx-auto px-4 py-6">
          <BanglaQRPayment
            orderId={banglaQROrderId}
            amount={banglaQRAmount}
            onSuccess={(trxId) => {
              setShowBanglaQR(false)
              setOrdered(true)
              setPlacedOrderId(banglaQROrderId)
              toast.success('Bangla QR পেমেন্ট সফল!')
            }}
            onFailed={() => {
              setShowBanglaQR(false)
              toast.error('পেমেন্ট ব্যর্থ। আবার চেষ্টা করুন।')
            }}
            onCancel={() => {
              setShowBanglaQR(false)
              toast.info('পেমেন্ট বাতিল করা হয়েছে')
            }}
          />
        </div>
        <Footer />
      </div>
    )
  }

  if (ordered) {
    return (
      <div>
        <Header />
        <div className="max-w-lg mx-auto px-4 py-20 text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce-in">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">অর্ডার দেওয়া হয়েছে!</h1>
          <p className="text-gray-500 mb-8">আপনার অর্ডার সফলভাবে জমা দেওয়া হয়েছে।</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button onClick={() => router.push(`/orders/${placedOrderId}/invoice`)}
              className="btn-primary">
              ইনভয়েস দেখুন
            </button>
            <button onClick={() => router.push('/orders')}
              className="px-6 py-2.5 border-2 border-primary-600 text-primary-600 rounded-xl font-medium hover:bg-primary-50 transition">
              অর্ডার দেখুন
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <CreditCard className="w-6 h-6 text-primary-600" /> চেকআউট
        </h1>

        <div className="grid md:grid-cols-5 gap-6">
          <div className="md:col-span-3 space-y-4">
            {/* Delivery Method */}
            <div className="bg-white rounded-xl border p-4">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Truck className="w-5 h-5 text-primary-600" /> ডেলিভারি পদ্ধতি
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setDeliveryMethod('pickup')}
                  className={`p-3 rounded-xl border text-center transition-all duration-200 ${
                    deliveryMethod === 'pickup'
                      ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-sm'
                      : 'hover:bg-gray-50 border-gray-200'
                  }`}>
                  <Store className="w-6 h-6 mx-auto mb-1" />
                  <p className="text-sm font-medium">দোকান থেকে নেন</p>
                  <p className="text-xs text-gray-400">বিনামূল্যে</p>
                </button>
                <button onClick={() => setDeliveryMethod('delivery')}
                  className={`p-3 rounded-xl border text-center transition-all duration-200 ${
                    deliveryMethod === 'delivery'
                      ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-sm'
                      : 'hover:bg-gray-50 border-gray-200'
                  }`}>
                  <Truck className="w-6 h-6 mx-auto mb-1" />
                  <p className="text-sm font-medium">হোম ডেলিভারি</p>
                  <p className="text-xs text-gray-400">{deliveryCharge > 0 ? formatCurrency(deliveryCharge) : 'বিনামূল্যে'}</p>
                </button>
              </div>
            </div>

            {/* Delivery Area Checker + EDD */}
            {deliveryMethod === 'delivery' && (
              <div className="bg-white rounded-xl border p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-primary-600" /> ডেলিভারি এলাকা
                </h3>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="আপনার এলাকার নাম লিখুন (যেমন: চকবাজার)"
                      className="input-field flex-1"
                      id="deliveryArea"
                      onBlur={(e) => {
                        const val = e.target.value.trim().toLowerCase()
                        const availableAreas = ['চকবাজার', 'চট্টগ্রাম', 'কোতোয়ালী', 'জালালাবাদ', 'বায়েজিদ', 'পাহাড়তলী', 'হালিশহর', 'আগ্রাবাদ', 'পান্থপথ', 'নিউমার্কেট', 'মুক্তিযোদ্ধা']
                        const found = availableAreas.some(a => a.toLowerCase().includes(val))
                        const indicator = document.getElementById('deliveryAreaIndicator')
                        if (indicator && val.length > 1) {
                          indicator.className = found ? 'text-xs text-green-600 mt-1' : 'text-xs text-red-500 mt-1'
                          indicator.textContent = found ? '✓ আপনার এলাকায় ডেলিভারি সম্ভব' : '✗ এই এলাকায় ডেলিভারি সীমিত'
                        }
                      }}
                    />
                  </div>
                  <p id="deliveryAreaIndicator" className="text-xs text-gray-400 mt-1">আপনার এলাকায় ডেলিভারি সম্ভব কিনা চেক করুন</p>
                  <p className="text-xs text-gray-400 flex items-center gap-1.5">
                    <Truck className="w-3 h-3" /> আনুমানিক ডেলিভারি: ১-২ কার্যদিবস (চট্টগ্রাম শহরে একই দিনে)
                  </p>
                </div>
              </div>
            )}

            {/* Delivery Address */}
            {deliveryMethod === 'delivery' && (
              <div className="bg-white rounded-xl border p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-primary-600" /> ডেলিভারি ঠিকানা
                  </h3>
                  <Link href="/addresses" className="text-xs text-primary-600 hover:underline flex items-center gap-1">
                    <Plus className="w-3 h-3" /> ঠিকানা পরিচালনা
                  </Link>
                </div>

                {addresses.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {addresses.map(addr => (
                      <label key={addr.id} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all duration-200 ${
                        selectedAddressId === addr.id ? 'border-primary-500 bg-primary-50 shadow-sm' : 'hover:bg-gray-50 border-gray-200'
                      }`}>
                        <input type="radio" name="address" checked={selectedAddressId === addr.id}
                          onChange={() => setSelectedAddressId(addr.id)} className="mt-1 accent-primary-600" />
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
                  <p className="text-xs text-gray-500 mb-1">অথবা ম্যানুয়ালি ঠিকানা লিখুন:</p>
                  <textarea value={manualAddress} onChange={e => { setManualAddress(e.target.value); setSelectedAddressId('') }}
                    className="input-field" rows={2} placeholder="পূর্ণ ঠিকানা, এলাকা, শহর, ফোন" />
                </div>
              </div>
            )}

            {/* Contact Info */}
            <div className="bg-white rounded-xl border p-4">
              <h3 className="font-semibold text-gray-900 mb-3">যোগাযোগের তথ্য</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">আপনার নাম</label>
                  <input type="text" value={customerName} onChange={e => setCustomerName(e.target.value)}
                    placeholder="নাম লিখুন"
                    className="input-field" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">ফোন নম্বর</label>
                  <input type="tel" value={customerPhone} onChange={e => setCustomerPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="input-field" />
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-white rounded-xl border p-4">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-primary-600" /> পেমেন্ট পদ্ধতি
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {PAYMENT_OPTIONS.map(opt => (
                  <button key={opt.id} onClick={() => setPaymentMethod(opt.id)}
                    className={`p-3 rounded-xl border text-center transition-all duration-200 ${
                      paymentMethod === opt.id
                        ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-sm'
                        : 'hover:bg-gray-50 border-gray-200'
                    }`}>
                    <opt.icon className="w-5 h-5 mx-auto mb-1" />
                    <p className="text-xs font-medium">{opt.name}</p>
                    {opt.description && (
                      <p className="text-[9px] text-gray-400 mt-0.5 leading-tight">{opt.description}</p>
                    )}
                  </button>
                ))}
              </div>

              {/* Bangla QR Info */}
              {paymentMethod === 'bangla_qr' && (
                <div className="mt-3 p-3 bg-green-50 rounded-xl border border-green-100 animate-fade-in-down">
                  <div className="flex items-start gap-2">
                    <QrCode className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-green-800">Bangla QR পেমেন্ট</p>
                      <p className="text-xs text-green-600 mt-0.5">
                        অর্ডার দেওয়ার পর QR কোড তৈরি হবে। bKash, Nagad, Rocket, Upay সহ যেকোনো মোবাইল ব্যাংকিং অ্যাপ দিয়ে স্ক্যান করে পেমেন্ট করুন।
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* SSLCommerz Info */}
              {paymentMethod === 'ssl' && (
                <div className="mt-3 p-3 bg-blue-50 rounded-xl border border-blue-100 animate-fade-in-down">
                  <div className="flex items-start gap-2">
                    <Shield className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-blue-800">SSLCommerz সিকিউর পেমেন্ট</p>
                      <p className="text-xs text-blue-600 mt-0.5">
                        ভিসা, মাস্টারকার্ড, বিকাশ, নগদ, রকেট সহ সকল পেমেন্ট মেথড সমর্থিত।
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Order Notes */}
            <div className="bg-white rounded-xl border p-4">
              <h3 className="font-semibold text-gray-900 mb-2">অর্ডার নোট</h3>
              <textarea value={notes} onChange={e => setNotes(e.target.value)}
                className="input-field" rows={2}
                placeholder="কোনো বিশেষ নির্দেশনা আছে?" />
            </div>

            {/* Order Summary */}
            <div className="bg-white rounded-xl border p-4 space-y-2">
              <h3 className="font-semibold text-gray-900 mb-3">অর্ডার সারসংক্ষেপ</h3>
              {items.map(i => (
                <div key={i.product.id} className="flex justify-between text-sm">
                  <span className="text-gray-600">{i.quantity}× {i.product.name}</span>
                  <span className="font-medium">{formatCurrency(i.quantity * (i.product.member_price || i.product.selling_price))}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Summary Sidebar */}
          <div className="md:col-span-2">
            <div className="bg-white rounded-xl border p-6 space-y-3 sticky top-24">
              <h3 className="font-semibold text-gray-900">পেমেন্ট সারসংক্ষেপ</h3>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-gray-400" />
                  <input type="text" value={couponCode} onChange={e => setCouponCode(e.target.value)}
                    placeholder="কুপন কোড" className="flex-1 text-sm px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500" />
                  <button onClick={validateCoupon} disabled={validatingCoupon || !couponCode.trim()}
                    className="text-xs px-3 py-2 bg-primary-100 text-primary-700 rounded-lg hover:bg-primary-200 disabled:opacity-50 font-medium transition">
                    {validatingCoupon ? '...' : 'প্রয়োগ'}
                  </button>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>ছাড়</span>
                    <span className="font-medium">-{formatCurrency(couponDiscount)}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-gray-500">উপমোট ({items.length} আইটেম)</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {deliveryCharge > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">ডেলিভারি</span>
                  <span>{formatCurrency(deliveryCharge)}</span>
                </div>
              )}
              {subtotal >= 1000 && deliveryMethod === 'delivery' && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>ফ্রি ডেলিভারি</span>
                  <span className="text-xs">✓</span>
                </div>
              )}
              <div className="border-t pt-3 flex justify-between font-bold text-lg">
                <span>মোট</span>
                <span className="text-primary-600">{formatCurrency(total)}</span>
              </div>

              <button onClick={placeOrder} disabled={loading || (deliveryMethod === 'delivery' && !deliveryAddress)}
                className="w-full btn-primary disabled:opacity-50 mt-4">
                {loading ? 'অর্ডার হচ্ছে...' : `${formatCurrency(total)} পেমেন্ট করুন`}
              </button>

              {/* Security Badge */}
              <div className="flex items-center justify-center gap-2 text-xs text-gray-400 pt-2">
                <Shield className="w-3.5 h-3.5 text-green-500" />
                <span>নিরাপদ ও এনক্রিপ্টেড পেমেন্ট</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}
