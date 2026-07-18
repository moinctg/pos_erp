'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { storeAPI } from '@/lib/api'

const ICON_MAP: Record<string, string> = {
  grocery: '🛒', vegetables: '🥦', fish: '🐟', meat: '🍗', fruits: '🍎',
  dairy: '🥛', beverages: '🧃', household: '🧴', electronics: '📱',
  bakery: '🍞', snacks: '🍪', spices: '🌶️', rice: '🍚', oil: '🫒',
  baby: '🍼', frozen: '❄️', confectionery: '🍬', personal: '🧴',
  stationery: '📝', pharmacy: '💊', fashion: '👕', default: '📦',
}

const BG_COLORS = [
  'from-green-400 to-emerald-500',
  'from-orange-400 to-red-500',
  'from-blue-400 to-indigo-500',
  'from-purple-400 to-pink-500',
  'from-cyan-400 to-blue-500',
  'from-yellow-400 to-orange-500',
  'from-pink-400 to-rose-500',
  'from-teal-400 to-green-500',
]

export default function CategoryCarousel() {
  const [categories, setCategories] = useState<any[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)

  useEffect(() => {
    storeAPI.products.categories().then(r => {
      const cats = Array.isArray(r.data) ? r.data : r.data?.items || []
      setCategories(cats)
    }).catch(() => {})
  }, [])

  const getIcon = (name: string) => {
    const key = name.toLowerCase().replace(/[^a-z]/g, '')
    for (const [k, v] of Object.entries(ICON_MAP)) {
      if (key.includes(k)) return v
    }
    return ICON_MAP.default
  }

  const checkScroll = () => {
    if (!scrollRef.current) return
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current
    setCanScrollLeft(scrollLeft > 0)
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 10)
  }

  useEffect(() => { checkScroll() }, [categories])

  const scroll = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return
    const amount = 200
    scrollRef.current.scrollBy({ left: dir === 'left' ? -amount : amount, behavior: 'smooth' })
    setTimeout(checkScroll, 400)
  }

  return (
    <div className="relative">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold text-gray-900">ক্যাটাগরি ব্রাউজ করুন</h2>
        <Link href="/categories" className="text-xs text-primary-600 hover:underline font-medium">
          সব দেখুন →
        </Link>
      </div>

      <div className="relative group">
        {/* Left Arrow */}
        {canScrollLeft && (
          <button
            onClick={() => scroll('left')}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-lg hover:bg-white transition-all opacity-0 group-hover:opacity-100 -translate-x-2"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        {/* Scrollable Container */}
        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 snap-x snap-mandatory"
        >
          {categories.map((cat, i) => (
            <Link
              key={cat.id}
              href={`/?cat=${cat.id}`}
              className={`flex-none snap-start w-[100px] md:w-[120px] bg-gradient-to-br ${BG_COLORS[i % BG_COLORS.length]} rounded-2xl p-3 md:p-4 flex flex-col items-center text-center hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group/card`}
            >
              <div className="w-12 h-12 md:w-14 md:h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-2 group-hover/card:scale-110 transition-transform duration-300">
                {cat.image_url ? (
                  <img src={cat.image_url} alt={cat.name} className="w-8 h-8 md:w-10 md:h-10 object-cover rounded-full" />
                ) : (
                  <span className="text-2xl md:text-3xl">{getIcon(cat.name)}</span>
                )}
              </div>
              <span className="text-[10px] md:text-xs font-medium text-white leading-tight drop-shadow-sm">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>

        {/* Right Arrow */}
        {canScrollRight && (
          <button
            onClick={() => scroll('right')}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-lg hover:bg-white transition-all opacity-0 group-hover:opacity-100 translate-x-2"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  )
}
