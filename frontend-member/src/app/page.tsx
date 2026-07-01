'use client'

import { useState, useEffect } from 'react'
import { storeAPI } from '@/lib/api'
import type { Product, Category } from '@/lib/api'
import Header from '@/components/Header'
import Hero from '@/components/Hero'
import Features from '@/components/Features'
import Stats from '@/components/Stats'
import Testimonials from '@/components/Testimonials'
import CTA from '@/components/CTA'
import Footer from '@/components/Footer'
import ProductCard from '@/components/ProductCard'
import { Search, ShoppingBag } from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [loading, setLoading] = useState(true)
  const [showProducts, setShowProducts] = useState(false)

  useEffect(() => {
    storeAPI.products.categories().then(r => setCategories(r.data)).catch(() => toast.error("Failed to load categories"))
    loadProducts()
    setTimeout(() => setShowProducts(true), 500)
  }, [])

  const loadProducts = async (cat?: string) => {
    setLoading(true)
    try {
      const params: any = { limit: 50 }
      if (cat) params.category_id = cat
      const res = await storeAPI.products.list(params)
      setProducts(res.data)
    } catch { setProducts([]) }
    setLoading(false)
  }

  const handleCategoryClick = (catId: string) => {
    const next = catId === selectedCategory ? '' : catId
    setSelectedCategory(next)
    loadProducts(next)
  }

  const filtered = products.filter(p =>
    !search || p.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="min-h-screen">
      <Header />
      <Hero />
      <Features />
      <Stats />
      <Testimonials />
      <CTA />

      {/* Shop Section */}
      <div className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-4">
          <div className={`text-center mb-12 transition-all duration-700 ${showProducts ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-50 text-primary-700 text-sm font-medium mb-4">
              <ShoppingBag className="w-4 h-4" />
              Start Shopping
            </span>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
              Browse Our{' '}
              <span className="text-gradient">Products</span>
            </h2>
            <p className="mt-4 text-gray-500 max-w-2xl mx-auto">
              From daily essentials to specialty items — everything your family needs, at member-exclusive prices.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pb-20 -mt-10">
        <div className={`space-y-6 transition-all duration-700 delay-300 ${showProducts ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          {/* Search & Filter */}
          <div className="flex items-center gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search products..." className="w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all" />
            </div>
          </div>

          {/* Categories */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <button onClick={() => { setSelectedCategory(''); loadProducts() }}
              className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap font-medium transition-all ${
                !selectedCategory ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/25' : 'bg-white border text-gray-600 hover:bg-gray-50'
              }`}>
              All Products
            </button>
            {categories.map(c => (
              <button key={c.id} onClick={() => handleCategoryClick(c.id)}
                className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap font-medium transition-all ${
                  selectedCategory === c.id ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/25' : 'bg-white border text-gray-600 hover:bg-gray-50'
                }`}>
                {c.name}
              </button>
            ))}
          </div>

          {/* Products Grid */}
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {[1,2,3,4,5,6,7,8].map(i => (
                <div key={i} className="bg-white rounded-xl border p-4 space-y-3 animate-pulse">
                  <div className="aspect-square bg-gray-100 rounded-lg" />
                  <div className="h-3 bg-gray-100 rounded w-1/3" />
                  <div className="h-4 bg-gray-100 rounded w-2/3" />
                  <div className="h-6 bg-gray-100 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-20">
              <ShoppingBag className="w-16 h-16 text-gray-200 mx-auto mb-4" />
              <p className="text-gray-400 text-lg">No products found</p>
              <p className="text-gray-300 text-sm mt-1">Try a different search or category</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filtered.map((p, i) => (
                <div key={p.id} className="animate-fade-in-up" style={{ animationDelay: `${i * 50}ms` }}>
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  )
}
