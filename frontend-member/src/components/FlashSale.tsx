'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils'
import { ShoppingCart, Zap, Flame, Check } from 'lucide-react'
import { toast } from 'sonner'

function FlipDigit({ value }: { value: number }) {
  return (
    <div className="flip-digit w-8 h-10 md:w-10 md:h-12 flex items-center justify-center text-lg md:text-xl font-bold">
      {String(value).padStart(2, '0')}
    </div>
  )
}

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
    <div className="flex items-center gap-1">
      <FlipDigit value={h} />
      <span className="text-gray-900 font-bold text-sm">:</span>
      <FlipDigit value={m} />
      <span className="text-gray-900 font-bold text-sm">:</span>
      <FlipDigit value={s} />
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
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set())
  const [items, setItems] = useState<any[]>(FLASH_ITEMS)
  const [endsAt, setEndsAt] = useState<number>(Date.now() + 8 * 3600000)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const { storeAPI } = await import('@/lib/api')
        const res = await storeAPI.storefront.flashSale()
        const data = res.data
        if (!cancelled && data && data.is_active && Array.isArray(data.items) && data.items.length > 0) {
          setItems(data.items.map((it: any) => ({
            id: it.product_id,
            name: it.name,
            price: it.price,
            member_price: it.member_price,
            stock: it.stock,
            total: it.total || it.stock,
            image: it.image || '🛒',
          })))
          if (data.ends_at) setEndsAt(new Date(data.ends_at).getTime())
        }
      } catch { /* fall back to defaults */ }
      finally { if (!cancelled) setLoaded(true) }
    })()
    return () => { cancelled = true }
  }, [])

  const addToCart = (item: any) => {
    const cart = JSON.parse(localStorage.getItem('member_cart') || '[]')
    const existing = cart.find((c: any) => c.product.id === item.id)
    if (existing) { existing.quantity += 1 }
    else { cart.push({ product: { id: item.id, name: item.name, selling_price: item.price, member_price: item.member_price }, quantity: 1 }) }
    localStorage.setItem('member_cart', JSON.stringify(cart))
    window.dispatchEvent(new Event('cart-update'))
    setAddedIds(prev => new Set(prev).add(item.id))
    toast.success(`${item.name} কার্টে যোগ হয়েছে!`)
    setTimeout(() => setAddedIds(prev => { const next = new Set(prev); next.delete(item.id); return next }), 2000)
  }

  if (!loaded) {
    return (
      <div className="bg-gradient-to-r from-red-50 via-orange-50 to-red-50 rounded-2xl border border-red-100 p-4 md:p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center gap-1.5 bg-gradient-to-r from-red-600 to-red-500 text-white px-4 py-2 rounded-xl">
            <Zap className="w-4 h-4 animate-pulse" />
            <span className="font-bold text-sm">ফ্ল্যাশ সেল</span>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border p-3 animate-pulse">
              <div className="w-10 h-10 bg-gray-200 rounded-lg mx-auto mb-2" />
              <div className="h-3 bg-gray-200 rounded mb-2" />
              <div className="h-3 bg-gray-200 rounded w-2/3" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-gradient-to-r from-red-50 via-orange-50 to-red-50 rounded-2xl border border-red-100 p-4 md:p-6 relative overflow-hidden">
      {/* Animated Background Spark */}
      <div className="absolute top-2 right-4 text-4xl opacity-10 animate-wiggle">⚡</div>
      <div className="absolute bottom-2 left-4 text-3xl opacity-10 animate-float">🔥</div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-gradient-to-r from-red-600 to-red-500 text-white px-4 py-2 rounded-xl shadow-lg shadow-red-200">
            <Zap className="w-4 h-4 animate-pulse" />
            <span className="font-bold text-sm">ফ্ল্যাশ সেল</span>
          </div>
          <Countdown target={endsAt} />
        </div>
        <Link href="/?cat=member-offers" className="text-sm text-primary-600 hover:underline font-medium animated-underline">
          সব দেখুন →
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {items.map((item, index) => {
          const pct = Math.round((item.stock / item.total) * 100)
          const isLowStock = pct < 40
          const isAdded = addedIds.has(item.id)
          return (
            <div
              key={item.id}
              className="bg-white rounded-xl border p-3 hover:shadow-lg transition-all duration-300 card-hover group"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Low Stock Badge */}
              {isLowStock && (
                <div className="flex items-center gap-1 mb-2">
                  <Flame className="w-3 h-3 text-red-500 animate-pulse" />
                  <span className="text-[9px] font-bold text-red-500 uppercase">শীঘ্রই শেষ!</span>
                </div>
              )}

              {/* Image */}
              {item.image && !item.image.startsWith('http') ? (
                <div className="text-3xl text-center mb-2 group-hover:scale-110 transition-transform duration-300">
                  {item.image}
                </div>
              ) : (
                <div className="h-16 mb-2 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt={item.name} className="h-full w-full object-cover rounded-lg" />
                  ) : (
                    <span className="text-3xl">🛒</span>
                  )}
                </div>
              )}

              {/* Name */}
              <p className="text-xs font-medium text-gray-900 line-clamp-2 min-h-[2rem]">{item.name}</p>

              {/* Price */}
              <div className="mt-1.5">
                <span className="text-sm font-bold text-primary-600">{formatCurrency(item.member_price)}</span>
                <span className="text-[10px] text-gray-400 line-through ml-1">{formatCurrency(item.price)}</span>
                <span className="text-[9px] text-red-500 font-bold ml-1">
                  -{Math.round((1 - item.member_price / item.price) * 100)}%
                </span>
              </div>

              {/* Stock Bar */}
              <div className="mt-2">
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ${isLowStock ? 'bg-gradient-to-r from-red-500 to-orange-500' : 'bg-gradient-to-r from-primary-500 to-primary-400'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-gray-400 mt-0.5">
                  <span>বিক্রি: {item.total - item.stock}</span>
                  <span className={isLowStock ? 'text-red-500 font-bold' : ''}>{item.stock} বাকি</span>
                </div>
              </div>

              {/* Add to Cart */}
              <button
                onClick={() => addToCart(item)}
                disabled={isAdded}
                className={`w-full mt-2.5 flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-xs font-medium transition-all duration-300 ripple-container ${
                  isAdded
                    ? 'bg-green-500 text-white'
                    : 'bg-primary-600 text-white hover:bg-primary-700 hover:shadow-md'
                }`}
              >
                {isAdded ? (
                  <>
                    <Check className="w-3.5 h-3.5 animate-bounce-in" />
                    যোগ হয়েছে!
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-3.5 h-3.5" />
                    কার্টে যোগ করুন
                  </>
                )}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
