'use client'

import { useState, useEffect } from 'react'
import { storeAPI } from '@/lib/api'
import type { Product, Category } from '@/lib/api'
import Header from '@/components/Header'
import MegaMenu from '@/components/MegaMenu'
import HeroBanner from '@/components/HeroBanner'
import FlashSale from '@/components/FlashSale'
import CategoryGrid from '@/components/CategoryGrid'
import Footer from '@/components/Footer'
import ProductCard from '@/components/ProductCard'
import { Search, ShoppingBag, Star, Shield, Truck, Gift, Percent, Users, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const catParam = params.get('cat')
    const searchParam = params.get('search')
    if (catParam) setSelectedCategory(catParam)
    if (searchParam) setSearch(searchParam)

    storeAPI.products.categories().then(r => {
      const cats = Array.isArray(r.data) ? r.data : r.data?.items || []
      setCategories(cats)
    }).catch(() => toast.error("Failed to load categories"))

    loadProducts(catParam || undefined)
  }, [])

  const loadProducts = async (cat?: string) => {
    setLoading(true)
    try {
      const params: any = { page: 1, size: 50 }
      if (cat) params.category_id = cat
      const res = await storeAPI.products.list(params)
      const items = res.data?.items || []
      setProducts(items)
    } catch (error) {
      console.error('Failed to load products:', error)
      setProducts([])
    }
    setLoading(false)
  }

  const handleCategoryClick = (catId: string) => {
    const next = catId === selectedCategory ? '' : catId
    setSelectedCategory(next)
    loadProducts(next)
  }

  const filtered = products.filter(p =>
    !search || p.name?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <MegaMenu />

      <main className="max-w-7xl mx-auto px-3 space-y-6 pb-10">
        {/* Hero Banner */}
        <HeroBanner />

        {/* Feature Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4">
          {[
            { icon: Truck, label: 'Druta Delivery', sub: '৳1,000+ অর্ডারে ফ্রি' },
            { icon: Star, label: 'Sadasyo Mulyo', sub: 'বিশেষ সাশ্রয়ী মূল্য' },
            { icon: Gift, label: 'Cashback', sub: 'প্রতিটি অর্ডারে' },
            { icon: Shield, label: 'Uttar Maner Nischinta', sub: '১০০% টেস্টেড প্রোডাক্ট' },
          ].map(({ icon: Icon, label, sub }) => (
            <div key={label} className="bg-white rounded-xl border p-3 flex items-center gap-3">
              <div className="p-2 bg-green-50 rounded-lg"><Icon className="w-5 h-5 text-green-600" /></div>
              <div><p className="text-sm font-medium text-gray-900">{label}</p><p className="text-[10px] text-gray-400">{sub}</p></div>
            </div>
          ))}
        </div>

        {/* Featured Categories */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-gray-900">Shop by Category</h2>
            <Link href="/" className="text-xs text-blue-600 hover:underline">View All</Link>
          </div>
          <CategoryGrid />
        </section>

        {/* Flash Sale */}
        <FlashSale />

        {/* Member Exclusive Section */}
        <section className="bg-gradient-to-r from-green-600 to-emerald-700 rounded-2xl p-5 md:p-8 text-white">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center text-2xl"><Users className="w-7 h-7" /></div>
              <div>
                <h2 className="text-xl font-bold">সদস্যতা নিন</h2>
                <p className="text-sm text-green-200">{"বিশেষ মূল্য, ক্যাশব্যাক এবং প্রফিট শেয়ারিং Праাপ্ত করুন"}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="text-center px-4"><p className="text-2xl font-bold">30%</p><p className="text-[10px] text-green-200">Avg. Savings</p></div>
              <div className="text-center px-4"><p className="text-2xl font-bold">2%</p><p className="text-[10px] text-green-200">Cashback</p></div>
              <div className="text-center px-4"><p className="text-2xl font-bold">5%</p><p className="text-[10px] text-green-200">Profit Share</p></div>
            </div>
          </div>
        </section>

        {/* Member Products Section */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Percent className="w-5 h-5 text-blue-600" /> Member Exclusive Products
            </h2>
            <Link href="/?cat=member-offers" className="text-xs text-blue-600 hover:underline">View All</Link>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {[1,2,3,4,5,6].map(i => <div key={i} className="bg-white rounded-xl border p-3 space-y-2 animate-pulse"><div className="aspect-square bg-gray-100 rounded-lg" /><div className="h-3 bg-gray-100 rounded w-2/3" /><div className="h-4 bg-gray-100 rounded w-1/2" /></div>)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-10 text-gray-400">
              <ShoppingBag className="w-12 h-12 mx-auto mb-2" />
              <p className="text-sm">No products found</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {filtered.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </section>

        {/* New Arrivals */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-gray-900">New Arrivals</h2>
            <Link href="/" className="text-xs text-blue-600 hover:underline">View All</Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {!loading && filtered.slice(0, 6).map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>

        {/* Category Filter Pills */}
        <section>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <button onClick={() => { setSelectedCategory(''); loadProducts() }}
              className={`px-4 py-1.5 rounded-full text-xs whitespace-nowrap font-medium transition ${
                !selectedCategory ? 'bg-blue-600 text-white' : 'bg-white border text-gray-600 hover:bg-gray-50'
              }`}>All Products</button>
            {categories.map(c => (
              <button key={c.id} onClick={() => handleCategoryClick(c.id)}
                className={`px-4 py-1.5 rounded-full text-xs whitespace-nowrap font-medium transition ${
                  selectedCategory === c.id ? 'bg-blue-600 text-white' : 'bg-white border text-gray-600 hover:bg-gray-50'
                }`}>{c.name}</button>
            ))}
          </div>
        </section>

        {/* All Products Grid */}
        <section>
          <h2 className="text-lg font-bold text-gray-900 mb-3">All Products</h2>
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {[1,2,3,4,5,6,7,8].map(i => <div key={i} className="bg-white rounded-xl border p-3 animate-pulse space-y-2"><div className="aspect-square bg-gray-100 rounded-lg" /><div className="h-3 bg-gray-100 rounded w-1/3" /><div className="h-4 bg-gray-100 rounded w-2/3" /><div className="h-5 bg-gray-100 rounded w-1/2" /></div>)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border">
              <ShoppingBag className="w-16 h-16 text-gray-200 mx-auto mb-4" />
              <p className="text-gray-400 text-lg">No products found</p>
              <p className="text-gray-300 text-sm mt-1">Try a different search or category</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {filtered.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </section>

        {/* Trust Badges */}
        <section className="bg-white rounded-2xl border p-6 md:p-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
            <div>
              <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-3"><Shield className="w-6 h-6 text-green-600" /></div>
              <h3 className="text-sm font-semibold text-gray-900">SSLCommerz Secure</h3>
              <p className="text-xs text-gray-500 mt-1">Safe payments via bKash, Nagad, Cards</p>
            </div>
            <div>
              <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-3"><Truck className="w-6 h-6 text-blue-600" /></div>
              <h3 className="text-sm font-semibold text-gray-900">Home Delivery</h3>
              <p className="text-xs text-gray-500 mt-1">Same-day delivery in Chittagong</p>
            </div>
            <div>
              <div className="w-12 h-12 bg-purple-50 rounded-full flex items-center justify-center mx-auto mb-3"><Star className="w-6 h-6 text-purple-600" /></div>
              <h3 className="text-sm font-semibold text-gray-900">Member Pricing</h3>
              <p className="text-xs text-gray-500 mt-1">Best prices for members + cashback</p>
            </div>
          </div>
        </section>

        {/* Compare / More */}
        <section className="bg-gray-100 rounded-2xl border border-dashed p-6 md:p-10 text-center">
          <h2 className="text-lg font-bold text-gray-900 mb-2">Compare Products</h2>
          <p className="text-sm text-gray-500 mb-4">Browse, add products to compare and find the best deal.</p>
          <Link href="/compare" className="btn-primary inline-flex items-center gap-2">Go to Compare <ChevronRight className="w-4 h-4" /></Link>
        </section>
      </main>

      <Footer />
    </div>
  )
}
