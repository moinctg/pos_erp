'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ChevronDown, ChevronRight, Flame, TrendingUp, Star } from 'lucide-react'
import { storeAPI } from '@/lib/api'

const ICON_MAP: Record<string, string> = {
  grocery: '🛒', vegetables: '🥦', fish: '🐟', meat: '🍗', fruits: '🍎',
  dairy: '🥛', beverages: '🧃', household: '🧴', electronics: '📱',
  bakery: '🍞', snacks: '🍪', spices: '🌶️', rice: '🍚', oil: '🫒',
  baby: '🍼', frozen: '❄️', confectionery: '🍬', personal: '🧴',
  stationery: '📝', pharmacy: '💊', fashion: '👕', default: '📦',
}

const FEATURED_ITEMS = [
  { label: 'ফ্ল্যাশ সেল', icon: Flame, color: 'text-red-500', bg: 'bg-red-50' },
  { label: 'ট্রেন্ডিং', icon: TrendingUp, color: 'text-orange-500', bg: 'bg-orange-50' },
  { label: 'টপ রেটেড', icon: Star, color: 'text-yellow-500', bg: 'bg-yellow-50' },
]

export default function MegaMenu() {
  const [active, setActive] = useState<number | null>(null)
  const [categories, setCategories] = useState<any[]>([])
  const [mobileOpen, setMobileOpen] = useState(false)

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

  return (
    <>
      {/* Desktop Mega Menu */}
      <div className="hidden md:block bg-white border-b shadow-sm relative z-40">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center">
            {/* Categories Sidebar Trigger */}
            <div
              className="relative"
              onMouseEnter={() => setActive(-1)}
              onMouseLeave={() => setActive(null)}
            >
              <button className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white text-xs font-semibold">
                <span className="flex flex-col gap-0.5">
                  <span className="w-4 h-0.5 bg-white rounded" />
                  <span className="w-4 h-0.5 bg-white rounded" />
                  <span className="w-4 h-0.5 bg-white rounded" />
                </span>
                সব ক্যাটাগরি
              </button>

              {/* Full Categories Dropdown */}
              {active === -1 && (
                <div className="absolute left-0 top-full w-72 bg-white border rounded-b-xl shadow-2xl z-50 py-2 animate-fade-in-down">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/?cat=${cat.id}`}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition group"
                      onMouseEnter={() => setActive(cat.id)}
                      onMouseLeave={() => setActive(-1)}
                    >
                      <span className="text-lg">{getIcon(cat.name)}</span>
                      <span className="flex-1">{cat.name}</span>
                      <ChevronRight className="w-3 h-3 text-gray-400 group-hover:text-primary-500 transition" />
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Horizontal Category Bar */}
            <div className="flex items-center overflow-x-auto scrollbar-hide gap-0 flex-1">
              {categories.slice(0, 12).map((cat, i) => (
                <div
                  key={cat.id}
                  className="relative"
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                >
                  <Link
                    href={`/?cat=${cat.id}`}
                    className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-all duration-200 ${
                      active === i ? 'text-primary-600 bg-primary-50' : 'text-gray-600 hover:text-primary-600 hover:bg-gray-50'
                    }`}
                  >
                    {cat.image_url ? (
                      <img src={cat.image_url} alt="" className="w-5 h-5 object-cover rounded-full" />
                    ) : (
                      <span className="text-base">{getIcon(cat.name)}</span>
                    )}
                    {cat.name}
                    <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${active === i ? 'rotate-180' : ''}`} />
                  </Link>

                  {/* Mega Dropdown Panel */}
                  {active === i && (
                    <div className="absolute left-0 top-full w-80 bg-white border rounded-b-xl shadow-2xl z-50 p-4 animate-fade-in-down">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-bold text-gray-900">{cat.name}</h4>
                        <Link href={`/?cat=${cat.id}`} className="text-xs text-primary-600 hover:underline">
                          সব দেখুন →
                        </Link>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {cat.subcategories?.slice(0, 6).map((sub: any) => (
                          <Link
                            key={sub.id || sub.name}
                            href={`/?cat=${sub.id || cat.id}`}
                            className="text-center p-2 rounded-lg hover:bg-primary-50 transition"
                          >
                            <span className="text-2xl block mb-1">{getIcon(sub.name)}</span>
                            <span className="text-[10px] text-gray-600 leading-tight block">{sub.name}</span>
                          </Link>
                        ))}
                      </div>
                      {/* Featured Items */}
                      <div className="mt-3 pt-3 border-t flex gap-2">
                        {FEATURED_ITEMS.map((item) => (
                          <Link
                            key={item.label}
                            href="/"
                            className={`flex-1 flex items-center gap-1.5 px-2 py-1.5 rounded-lg ${item.bg} transition hover:shadow-sm`}
                          >
                            <item.icon className={`w-3 h-3 ${item.color}`} />
                            <span className="text-[10px] font-medium text-gray-700">{item.label}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Category Toggle */}
      <div className="md:hidden bg-white border-b">
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium text-gray-700"
        >
          <span className="flex items-center gap-2">
            <span className="flex flex-col gap-0.5">
              <span className="w-3 h-0.5 bg-gray-600 rounded" />
              <span className="w-3 h-0.5 bg-gray-600 rounded" />
              <span className="w-3 h-0.5 bg-gray-600 rounded" />
            </span>
            ক্যাটাগরি
          </span>
          <ChevronDown className={`w-4 h-4 transition-transform ${mobileOpen ? 'rotate-180' : ''}`} />
        </button>
        {mobileOpen && (
          <div className="border-t bg-white max-h-60 overflow-y-auto animate-fade-in-down">
            <div className="grid grid-cols-4 gap-1 p-2">
              {categories.slice(0, 12).map(cat => (
                <Link
                  key={cat.id}
                  href={`/?cat=${cat.id}`}
                  onClick={() => setMobileOpen(false)}
                  className="flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-primary-50 transition"
                >
                  <span className="text-2xl">{getIcon(cat.name)}</span>
                  <span className="text-[9px] text-gray-600 text-center leading-tight">{cat.name}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
