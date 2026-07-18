'use client'

import { useState, useEffect } from 'react'
import { storeAPI } from '@/lib/api'

const ICON_MAP: Record<string, string> = {
  grocery: '🛒', vegetables: '🥦', fish: '🐟', meat: '🍗', fruits: '🍎',
  dairy: '🥛', beverages: '🧃', household: '🧴', electronics: '📱',
  bakery: '🍞', snacks: '🍪', spices: '🌶️', rice: '🍚', oil: '🫒',
  baby: '🍼', frozen: '❄️', confectionery: '🍬', personal: '🧴',
  stationery: '📝', default: '📦',
}

const COLOR_PALETTE = [
  'bg-green-50 hover:bg-green-100', 'bg-emerald-50 hover:bg-emerald-100', 'bg-red-50 hover:bg-red-100',
  'bg-orange-50 hover:bg-orange-100', 'bg-blue-50 hover:bg-blue-100', 'bg-cyan-50 hover:bg-cyan-100',
  'bg-yellow-50 hover:bg-yellow-100', 'bg-purple-50 hover:bg-purple-100', 'bg-indigo-50 hover:bg-indigo-100',
  'bg-pink-50 hover:bg-pink-100', 'bg-sky-50 hover:bg-sky-100', 'bg-amber-50 hover:bg-amber-100',
]

export default function CategoryGrid() {
  const [categories, setCategories] = useState<any[]>([])

  useEffect(() => {
    storeAPI.products.categories().then(r => {
      const cats = Array.isArray(r.data) ? r.data : r.data?.items || []
      setCategories(cats.slice(0, 12))
    }).catch(() => {})
  }, [])

  const getIcon = (name: string) => {
    const key = name.toLowerCase().replace(/[^a-z]/g, '')
    for (const [k, v] of Object.entries(ICON_MAP)) {
      if (key.includes(k)) return v
    }
    return ICON_MAP.default
  }

  return (
    <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-2 md:gap-3">
      {categories.map((cat, i) => (
        <a
          key={cat.id}
          href={`/?cat=${cat.id}`}
          className={`${COLOR_PALETTE[i % COLOR_PALETTE.length]} rounded-xl p-2 md:p-3 flex flex-col items-center text-center hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 group`}
        >
          {cat.image_url ? (
            <img src={cat.image_url} alt={cat.name} className="w-8 h-8 md:w-10 md:h-10 object-cover rounded-full mb-1 group-hover:scale-110 transition-transform" />
          ) : (
            <span className="text-2xl md:text-3xl mb-1 group-hover:scale-110 transition-transform">{getIcon(cat.name)}</span>
          )}
          <span className="text-[9px] md:text-xs font-medium text-gray-700 leading-tight">{cat.name}</span>
        </a>
      ))}
    </div>
  )
}
