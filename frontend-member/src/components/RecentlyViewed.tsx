'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils'
import { Package, Clock } from 'lucide-react'

interface ViewedProduct {
  id: string
  name: string
  price: number
  image?: string
  viewedAt: number
}

export default function RecentlyViewed() {
  const [products, setProducts] = useState<ViewedProduct[]>([])

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('recently_viewed') || '[]')
      setProducts(stored.slice(0, 8))
    } catch {}
  }, [])

  if (products.length === 0) return null

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <Clock className="w-5 h-5 text-gray-400" />
          সাম্প্রতিক দেখা প্রোডাক্ট
        </h2>
        <button
          onClick={() => { localStorage.removeItem('recently_viewed'); setProducts([]) }}
          className="text-xs text-gray-400 hover:text-red-500 transition"
        >
          মুছুন
        </button>
      </div>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
        {products.map(p => (
          <Link
            key={p.id}
            href={`/products/${p.id}`}
            className="flex-none w-[140px] bg-white rounded-xl border p-3 hover:shadow-md transition-all duration-300 group"
          >
            <div className="w-full aspect-square bg-gray-50 rounded-lg flex items-center justify-center mb-2 overflow-hidden">
              {p.image ? (
                <img src={p.image} alt={p.name} className="w-full h-full object-cover rounded-lg group-hover:scale-105 transition-transform" />
              ) : (
                <Package className="w-8 h-8 text-gray-300" />
              )}
            </div>
            <p className="text-xs text-gray-900 font-medium truncate group-hover:text-primary-600 transition">{p.name}</p>
            <p className="text-sm font-bold text-primary-600 mt-0.5">{formatCurrency(p.price)}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
