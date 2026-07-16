'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { storeAPI } from '@/lib/api'
import { Package, ChevronRight } from 'lucide-react'

const CATEGORY_ICONS: Record<string, string> = {
  'Rice & Flour': '🌾', 'Pulses': '🫘', 'Spices': '🌶️', 'Edible Oil': '🫒',
  'Salt & Sugar': '🧂', 'Snacks & Biscuits': '🍪', 'Tea/Coffee': '☕',
  'Vegetables': '🥬', 'Fruits': '🍎', 'Fish': '🐟', 'Meat & Poultry': '🍗',
  'Dairy & Eggs': '🥛', 'Beverages': '🧃', 'Soap & Detergent': '🧼',
  'Personal Care': '🧴', 'Household': '🏠', 'Baby Care': '👶',
  'Stationery': '📚', 'Bakery & Bread': '🍞', 'Frozen Food': '❄️',
  'Confectionery & Sweets': '🍬', 'Packaged Food': '📦',
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    storeAPI.products.categories().then(r => {
      setCategories(Array.isArray(r.data) ? r.data : r.data?.categories || r.data?.items || [])
    }).catch(() => setCategories([])).finally(() => setLoading(false))
  }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">All Categories</h1>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl border p-6 animate-pulse">
                <div className="w-12 h-12 bg-gray-100 rounded-full mx-auto mb-3" />
                <div className="h-3 bg-gray-100 rounded w-2/3 mx-auto" />
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Package className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <p className="text-lg font-medium">No categories yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {categories.map((cat: any) => (
              <Link key={cat.id} href={`/products?cat=${cat.id}`}
                className="bg-white rounded-xl border p-6 hover:shadow-lg hover:border-green-200 transition group text-center">
                <div className="text-4xl mb-3">{CATEGORY_ICONS[cat.name] || '📁'}</div>
                <p className="font-medium text-gray-900 group-hover:text-green-700 transition">{cat.name}</p>
                {cat.subcategories?.length > 0 && (
                  <p className="text-xs text-gray-400 mt-1">{cat.subcategories.length} subcategories</p>
                )}
              </Link>
            ))}
          </div>
        )}

        {categories.length > 0 && (
          <div className="mt-8">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Browse by Category</h2>
            <div className="space-y-2">
              {categories.map((cat: any) => (
                <div key={cat.id}>
                  <Link href={`/products?cat=${cat.id}`}
                    className="flex items-center justify-between p-3 bg-white rounded-lg border hover:border-green-200 hover:shadow-sm transition">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{CATEGORY_ICONS[cat.name] || '📁'}</span>
                      <div>
                        <p className="font-medium text-gray-900 text-sm">{cat.name}</p>
                        {cat.subcategories?.length > 0 && (
                          <p className="text-xs text-gray-400">{cat.subcategories.length} subcategories</p>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </Link>
                  {cat.subcategories?.length > 0 && (
                    <div className="ml-12 mt-1 space-y-1">
                      {cat.subcategories.map((sub: any) => (
                        <Link key={sub.id} href={`/products?cat=${sub.id}`}
                          className="block px-3 py-1.5 text-xs text-gray-500 hover:text-green-700 hover:bg-green-50 rounded">
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  )
}
