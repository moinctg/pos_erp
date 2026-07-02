'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils'
import { ShoppingCart, Zap } from 'lucide-react'
import { toast } from 'sonner'

function Countdown({ target }: { target: number }) {
  const [time, setTime] = useState(target - Date.now())

  useEffect(() => {
    const timer = setInterval(() => setTime(Math.max(0, target - Date.now())), 1000)
    return () => clearInterval(timer)
  }, [target])

  const h = Math.floor(time / 3600000)
  const m = Math.floor((time % 3600000) / 60000)
  const s = Math.floor((time % 60000) / 1000)

  return (
    <div className="flex items-center gap-1.5 text-sm font-bold">
      <span className="bg-gray-900 text-white px-2 py-1 rounded text-xs w-7 text-center">{String(h).padStart(2, '0')}</span>
      <span className="text-gray-900">:</span>
      <span className="bg-gray-900 text-white px-2 py-1 rounded text-xs w-7 text-center">{String(m).padStart(2, '0')}</span>
      <span className="text-gray-900">:</span>
      <span className="bg-gray-900 text-white px-2 py-1 rounded text-xs w-7 text-center">{String(s).padStart(2, '0')}</span>
    </div>
  )
}

const FLASH_ITEMS = [
  { id: '1', name: 'Premium Basmati Rice 5kg', price: 650, member_price: 585, stock: 42, total: 100, image: '🍚' },
  { id: '2', name: 'Soybean Oil 5L', price: 950, member_price: 855, stock: 28, total: 80, image: '🫒' },
  { id: '3', name: 'Fresh Chicken (Skinless) 1kg', price: 320, member_price: 275, stock: 15, total: 60, image: '🍗' },
  { id: '4', name: 'Sugar 1kg', price: 145, member_price: 130, stock: 55, total: 120, image: '🧂' },
  { id: '5', name: 'Noodles Packet 400g', price: 70, member_price: 60, stock: 33, total: 90, image: '🍜' },
  { id: '6', name: 'Toilet Cleaner 1L', price: 180, member_price: 159, stock: 22, total: 70, image: '🧴' },
]

export default function FlashSale() {
  const targetTime = Date.now() + 8 * 3600000

  const addToCart = (item: any) => {
    const cart = JSON.parse(localStorage.getItem('member_cart') || '[]')
    const existing = cart.find((c: any) => c.product.id === item.id)
    if (existing) { existing.quantity += 1 }
    else { cart.push({ product: { id: item.id, name: item.name, selling_price: item.price, member_price: item.member_price }, quantity: 1 }) }
    localStorage.setItem('member_cart', JSON.stringify(cart))
    window.dispatchEvent(new Event('cart-update'))
    toast.success(`${item.name} added to cart`)
  }

  return (
    <div className="bg-gradient-to-r from-red-50 to-orange-50 rounded-2xl border border-red-200 p-4 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-red-600 text-white px-3 py-1.5 rounded-lg">
            <Zap className="w-4 h-4" /> <span className="font-bold text-sm">Flash Sale</span>
          </div>
          <Countdown target={targetTime} />
        </div>
        <Link href="/?cat=member-offers" className="text-sm text-blue-600 hover:underline">View All →</Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {FLASH_ITEMS.map(item => {
          const pct = Math.round((item.stock / item.total) * 100)
          return (
            <div key={item.id} className="bg-white rounded-xl border p-3 hover:shadow-md transition">
              <div className="text-3xl text-center mb-2">{item.image}</div>
              <p className="text-xs font-medium text-gray-900 line-clamp-2 min-h-[2rem]">{item.name}</p>
              <div className="mt-1">
                <span className="text-sm font-bold text-blue-600">{formatCurrency(item.member_price)}</span>
                <span className="text-[10px] text-gray-400 line-through ml-1">{formatCurrency(item.price)}</span>
              </div>
              <div className="mt-2">
                <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-red-500 rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <div className="flex justify-between text-[10px] text-gray-400 mt-0.5">
                  <span>Sold: {item.total - item.stock}</span>
                  <span>{item.stock} left</span>
                </div>
              </div>
              <button onClick={() => addToCart(item)}
                className="w-full mt-2 flex items-center justify-center gap-1 px-2 py-1.5 bg-blue-600 text-white rounded-lg text-xs hover:bg-blue-700 transition">
                <ShoppingCart className="w-3 h-3" /> Add
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
