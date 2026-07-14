'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { formatCurrency, getCart, saveCart, getMemberToken, getCustomerToken } from '@/lib/utils'
import { storeAPI } from '@/lib/api'
import { ShoppingCart, Minus, Plus, Trash2, Tag, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'

export default function CartPage() {
  const router = useRouter()
  const [items, setItems] = useState<any[]>([])
  const [isClient, setIsClient] = useState(false)
  const [couponCode, setCouponCode] = useState('')
  const [couponDiscount, setCouponDiscount] = useState(0)
  const [validating, setValidating] = useState(false)

  useEffect(() => {
    setIsClient(true)
    setItems(getCart())
  }, [])

  const subtotal = items.reduce((s, i) => s + i.quantity * (i.product.member_price || i.product.selling_price), 0)
  const total = Math.max(0, subtotal - couponDiscount)
  const token = getMemberToken() || getCustomerToken()

  const updateQuantity = (productId: string, delta: number) => {
    const updated = items.map(item => {
      if (item.product.id === productId) {
        const qty = Math.max(1, (item.quantity || 1) + delta)
        return { ...item, quantity: qty }
      }
      return item
    })
    setItems(updated)
    saveCart(updated)
    window.dispatchEvent(new Event('cart-update'))
  }

  const removeItem = (productId: string) => {
    const updated = items.filter(item => item.product.id !== productId)
    setItems(updated)
    saveCart(updated)
    window.dispatchEvent(new Event('cart-update'))
    toast.success('Item removed')
  }

  const applyCoupon = async () => {
    if (!couponCode.trim()) return
    setValidating(true)
    try {
      const res = await storeAPI.cart.validateCoupon(couponCode.trim(), subtotal)
      const data = res.data
      if (data.valid) {
        const discount = data.discount_type === 'percentage'
          ? Math.min(subtotal * data.discount_value / 100, data.max_discount || Infinity)
          : data.discount_value
        setCouponDiscount(discount)
        toast.success(`Coupon applied! Save ${formatCurrency(discount)}`)
      } else {
        toast.error(data.message || 'Invalid coupon')
        setCouponDiscount(0)
      }
    } catch {
      toast.error('Invalid coupon code')
      setCouponDiscount(0)
    }
    setValidating(false)
  }

  if (!isClient) return null

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ShoppingCart className="w-6 h-6" /> Cart
          </h1>
          <Link href="/" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Continue Shopping
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="text-center py-16">
            <ShoppingCart className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 mb-4">Your cart is empty</p>
            <Link href="/" className="btn-primary inline-flex items-center gap-2">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map(item => {
              const price = item.product.member_price || item.product.selling_price
              const regularPrice = item.product.selling_price
              return (
                <div key={item.product.id} className="bg-white rounded-xl border p-4 flex items-center gap-4">
                  <Link href={`/products/${item.product.id}`} className="shrink-0">
                    <div className="w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">
                      {item.product.image_url ? (
                        <img src={item.product.image_url} alt={item.product.name} className="w-full h-full object-cover rounded-lg" />
                      ) : (
                        <ShoppingCart className="w-8 h-8" />
                      )}
                    </div>
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link href={`/products/${item.product.id}`} className="font-medium text-gray-900 hover:text-blue-600 line-clamp-1">
                      {item.product.name}
                    </Link>
                    <div className="text-sm mt-1">
                      {item.product.member_price && item.product.member_price < item.product.selling_price ? (
                        <span className="flex items-center gap-2">
                          <span className="text-blue-600 font-semibold">{formatCurrency(item.product.member_price)}</span>
                          <span className="line-through text-gray-400 text-xs">{formatCurrency(item.product.selling_price)}</span>
                        </span>
                      ) : (
                        formatCurrency(price)
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center border rounded-lg">
                        <button onClick={() => updateQuantity(item.product.id, -1)} className="p-1.5 hover:bg-gray-100">
                          <Minus className="w-3 h-3" /></button>
                        <span className="px-3 text-sm font-medium">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.product.id, 1)} className="p-1.5 hover:bg-gray-100">
                          <Plus className="w-3 h-3" /></button>
                      </div>
                      <button onClick={() => removeItem(item.product.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition">
                        <Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                </div>
              )
            })}

            <div className="bg-white rounded-xl border p-4">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-gray-400" />
                <input type="text" value={couponCode} onChange={e => setCouponCode(e.target.value)}
                  placeholder="Coupon code" className="flex-1 text-sm px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
                <button onClick={applyCoupon} disabled={validating || !couponCode.trim()}
                  className="px-4 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200 disabled:opacity-50">
                  {validating ? '...' : 'Apply'}
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border p-6">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-green-600"><span>Discount</span><span>-{formatCurrency(couponDiscount)}</span></div>
                )}
                <div className="border-t pt-2 flex justify-between font-bold text-lg">
                  <span>Total</span><span>{formatCurrency(total)}</span>
                </div>
              </div>
              <button onClick={() => router.push(token ? '/checkout' : '/customer/login')}
                className="w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition mt-4">
                {token ? 'Proceed to Checkout' : 'Login to Checkout'}
              </button>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  )
}
