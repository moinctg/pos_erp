'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'
import { formatCurrency, getCart, saveCart, getMemberToken } from '@/lib/utils'
import { ShoppingCart, Trash2, Minus, Plus, ArrowLeft, CreditCard } from 'lucide-react'

export default function CartPage() {
  const router = useRouter()
  const [items, setItems] = useState<any[]>([])
  const [isClient, setIsClient] = useState(false)

  useEffect(() => { setIsClient(true); setItems(getCart()) }, [])

  const updateQuantity = (productId: string, delta: number) => {
    const updated = items.map(i => {
      if (i.product.id === productId) {
        const q = i.quantity + delta
        return q > 0 ? { ...i, quantity: q } : null
      }
      return i
    }).filter(Boolean)
    setItems(updated)
    saveCart(updated)
    window.dispatchEvent(new Event('cart-update'))
  }

  const removeItem = (productId: string) => {
    const updated = items.filter(i => i.product.id !== productId)
    setItems(updated)
    saveCart(updated)
    window.dispatchEvent(new Event('cart-update'))
  }

  const subtotal = items.reduce((s, i) => s + i.quantity * (i.product.member_price || i.product.selling_price), 0)
  const savings = items.reduce((s, i) => s + i.quantity * (i.product.selling_price - (i.product.member_price || i.product.selling_price)), 0)

  if (!isClient) return <div><Header /><div className="max-w-3xl mx-auto px-4 py-10" /></div>

  return (
    <div>
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShoppingCart className="w-6 h-6" /> Shopping Cart
          </h1>
          <span className="text-sm text-gray-500">{items.length} items</span>
        </div>

        {items.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border">
            <ShoppingCart className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <p className="text-gray-400 text-lg">Your cart is empty</p>
            <Link href="/" className="inline-flex items-center gap-1 mt-4 text-primary-600 hover:underline text-sm">
              <ArrowLeft className="w-4 h-4" /> Continue shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item) => {
              const price = item.product.member_price || item.product.selling_price
              return (
                <div key={item.product.id} className="bg-white rounded-xl border p-4 flex items-center gap-4">
                  <div className="w-16 h-16 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0">
                    <ShoppingCart className="w-6 h-6 text-gray-300" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link href={`/products/${item.product.id}`} className="font-medium text-gray-900 hover:text-primary-600 truncate block">
                      {item.product.name}
                    </Link>
                    <p className="text-sm text-primary-600 font-medium">{formatCurrency(price)}</p>
                  </div>
                  <div className="flex items-center border rounded-lg">
                    <button onClick={() => updateQuantity(item.product.id, -1)} className="p-1.5 hover:bg-gray-50 rounded-l-lg">
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-3 font-medium text-sm min-w-[2rem] text-center">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product.id, 1)} className="p-1.5 hover:bg-gray-50 rounded-r-lg">
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="font-semibold text-gray-900 min-w-[4rem] text-right">{formatCurrency(price * item.quantity)}</p>
                  <button onClick={() => removeItem(item.product.id)} className="text-gray-300 hover:text-red-500 transition">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              )
            })}

            <div className="bg-white rounded-xl border p-6 space-y-3">
              {savings > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Member savings</span>
                  <span>-{formatCurrency(savings)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-bold">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <button onClick={() => router.push(getMemberToken() ? '/checkout' : '/login')}
                className="w-full flex items-center justify-center gap-2 py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition mt-4">
                <CreditCard className="w-5 h-5" /> Proceed to Checkout
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
