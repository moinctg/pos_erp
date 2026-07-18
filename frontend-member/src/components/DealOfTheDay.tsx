'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils'
import { ShoppingCart, Clock, Zap, Star, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'

const DEAL = {
  id: 'deal-1',
  name: 'Premium Basmati Rice 10kg',
  description: 'উচ্চ মানের বাসমতি চাল, ঘরে ঘরে পছন্দের। ১০০% খাঁটি, কোনো মিশ্রণ নেই।',
  price: 1350,
  member_price: 1100,
  stock: 25,
  total: 50,
  image: '🍚',
  rating: 4.8,
  reviews: 234,
  features: ['১০০% খাঁটি', 'ফ্রি ডেলিভারি', 'সদস্য মূল্য'],
}

export default function DealOfTheDay() {
  const targetTime = Date.now() + 18 * 3600000
  const [time, setTime] = useState(targetTime - Date.now())
  const [added, setAdded] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => setTime(Math.max(0, targetTime - Date.now())), 1000)
    return () => clearInterval(timer)
  }, [targetTime])

  const h = Math.floor(time / 3600000)
  const m = Math.floor((time % 3600000) / 60000)
  const s = Math.floor((time % 60000) / 1000)
  const pct = Math.round((DEAL.stock / DEAL.total) * 100)

  const addToCart = () => {
    const cart = JSON.parse(localStorage.getItem('member_cart') || '[]')
    const existing = cart.find((c: any) => c.product.id === DEAL.id)
    if (existing) existing.quantity += 1
    else cart.push({ product: { id: DEAL.id, name: DEAL.name, selling_price: DEAL.price, member_price: DEAL.member_price }, quantity: 1 })
    localStorage.setItem('member_cart', JSON.stringify(cart))
    window.dispatchEvent(new Event('cart-update'))
    setAdded(true)
    toast.success('কার্টে যোগ হয়েছে!')
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <div className="bg-gradient-to-br from-secondary-50 via-white to-primary-50 rounded-2xl border border-secondary-100 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-secondary-500 to-secondary-600 px-4 md:px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-white">
            <Zap className="w-5 h-5 animate-pulse" />
            <span className="font-bold text-sm">আজকের ডিল</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-white/80">
          <Clock className="w-4 h-4" />
          <div className="flex items-center gap-1 font-mono text-sm font-bold">
            <span className="bg-white/20 px-1.5 py-0.5 rounded">{String(h).padStart(2, '0')}</span>
            <span>:</span>
            <span className="bg-white/20 px-1.5 py-0.5 rounded">{String(m).padStart(2, '0')}</span>
            <span>:</span>
            <span className="bg-white/20 px-1.5 py-0.5 rounded">{String(s).padStart(2, '0')}</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 md:p-6 flex flex-col md:flex-row gap-6">
        {/* Image */}
        <div className="flex-shrink-0 flex items-center justify-center">
          <div className="relative">
            <div className="w-40 h-40 md:w-56 md:h-56 bg-gradient-to-br from-secondary-100 to-primary-100 rounded-3xl flex items-center justify-center text-7xl md:text-8xl group-hover:scale-105 transition-transform duration-500">
              {DEAL.image}
            </div>
            {/* Discount Tag */}
            <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg animate-bounce-in">
              -{Math.round((1 - DEAL.member_price / DEAL.price) * 100)}%
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className={`w-3.5 h-3.5 ${i < Math.floor(DEAL.rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
              ))}
            </div>
            <span className="text-xs text-gray-500">{DEAL.rating} ({DEAL.reviews} রিভিউ)</span>
          </div>

          <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">{DEAL.name}</h3>
          <p className="text-sm text-gray-500 mb-4 leading-relaxed">{DEAL.description}</p>

          {/* Features */}
          <div className="flex flex-wrap gap-2 mb-4">
            {DEAL.features.map(f => (
              <span key={f} className="px-3 py-1 bg-primary-50 text-primary-700 text-xs font-medium rounded-full">
                ✓ {f}
              </span>
            ))}
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-3 mb-4">
            <span className="text-3xl font-bold text-primary-600">{formatCurrency(DEAL.member_price)}</span>
            <span className="text-lg text-gray-400 line-through">{formatCurrency(DEAL.price)}</span>
            <span className="text-sm text-red-500 font-bold">
              সাশ্রয় {formatCurrency(DEAL.price - DEAL.member_price)}
            </span>
          </div>

          {/* Stock */}
          <div className="mb-4">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-500">স্টক বাকি</span>
              <span className="font-bold text-secondary-600">{DEAL.stock}টি</span>
            </div>
            <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-secondary-500 to-red-500 rounded-full transition-all duration-1000"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={addToCart}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all duration-300 ripple-container ${
                added
                  ? 'bg-green-500 text-white'
                  : 'bg-primary-600 text-white hover:bg-primary-700 hover:shadow-lg'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              {added ? 'যোগ হয়েছে!' : 'এখনই কিনুন'}
            </button>
            <Link
              href={`/products/${DEAL.id}`}
              className="px-4 py-3 border-2 border-primary-600 text-primary-600 rounded-xl font-semibold text-sm hover:bg-primary-50 transition flex items-center gap-1"
            >
              বিস্তারিত <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
