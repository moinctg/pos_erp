'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SEOHead from '@/components/SEOHead'
import { storeAPI } from '@/lib/api'
import { formatCurrency, getCart, saveCart, getMemberToken, getMemberData } from '@/lib/utils'
import { ShoppingCart, Heart, Search, Filter, Grid, List, Star } from 'lucide-react'
import { toast } from 'sonner'

export default function ProductsPage() {
  const [products, setProducts] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [sort, setSort] = useState('name')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  useEffect(() => {
    storeAPI.products.categories().then(r => {
      setCategories(Array.isArray(r.data) ? r.data : r.data?.items || [])
    }).catch(() => {})
    loadProducts()
  }, [selectedCategory, sort, page])

  const loadProducts = async () => {
    setLoading(true)
    try {
      const params: any = { page, size: 24, sort }
      if (search.trim()) params.search = search.trim()
      if (selectedCategory) params.category_id = selectedCategory
      const res = await storeAPI.products.list(params)
      const data = res.data
      setProducts(data?.items || [])
      setTotalPages(Math.ceil((data?.total || 0) / 24))
    } catch { setProducts([]) }
    setLoading(false)
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    loadProducts()
  }

  const addToCart = (product: any) => {
    const cart = getCart()
    const existing = cart.find((i: any) => i.product.id === product.id)
    if (existing) existing.quantity += 1
    else cart.push({ product, quantity: 1 })
    saveCart(cart)
    window.dispatchEvent(new Event('cart-update'))
    toast.success(`${product.name} added to cart`)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <SEOHead
        title="সব প্রোডাক্ট"
        description="বারাকাহ ক্লাউড মার্টে সব প্রোডাক্ট ব্রাউজ করুন। গ্রোসারি, সবজি, মাছ, মাংস, দুগ্ধ ও প্রয়োজনীয় সামগ্রী।"
        type="website"
      />
      <Header />
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row gap-6">
          <div className="md:w-56 shrink-0">
            <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Filter className="w-4 h-4" /> Categories
            </h2>
            <div className="space-y-1">
              <button onClick={() => { setSelectedCategory(''); setPage(1) }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition ${!selectedCategory ? 'bg-green-100 text-green-700 font-medium' : 'hover:bg-gray-100 text-gray-600'}`}>
                All Products
              </button>
              {categories.map((cat: any) => (
                <button key={cat.id} onClick={() => { setSelectedCategory(cat.id); setPage(1) }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition ${selectedCategory === cat.id ? 'bg-green-100 text-green-700 font-medium' : 'hover:bg-gray-100 text-gray-600'}`}>
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-6">
              <form onSubmit={handleSearch} className="flex-1 flex">
                <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Search products..." className="flex-1 px-4 py-2 border rounded-l-lg text-sm outline-none focus:ring-2 focus:ring-green-500" />
                <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-r-lg text-sm hover:bg-green-700">
                  <Search className="w-4 h-4" />
                </button>
              </form>
              <div className="flex items-center gap-2">
                <select value={sort} onChange={e => setSort(e.target.value)}
                  className="px-3 py-2 border rounded-lg text-sm outline-none">
                  <option value="name">Name</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="newest">Newest</option>
                </select>
                <div className="flex border rounded-lg overflow-hidden">
                  <button onClick={() => setViewMode('grid')}
                    className={`p-2 ${viewMode === 'grid' ? 'bg-green-50 text-green-600' : 'text-gray-400 hover:bg-gray-50'}`}>
                    <Grid className="w-4 h-4" />
                  </button>
                  <button onClick={() => setViewMode('list')}
                    className={`p-2 ${viewMode === 'list' ? 'bg-green-50 text-green-600' : 'text-gray-400 hover:bg-gray-50'}`}>
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-xl border p-4 animate-pulse">
                    <div className="aspect-square bg-gray-100 rounded-lg mb-3" />
                    <div className="h-3 bg-gray-100 rounded w-3/4 mb-2" />
                    <div className="h-4 bg-gray-100 rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <ShoppingCart className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p className="text-lg font-medium">No products found</p>
                <p className="text-sm mt-1">Try adjusting your search or filters</p>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {products.map((product: any) => (
                  <div key={product.id} className="bg-white rounded-xl border hover:shadow-lg transition group">
                    <Link href={`/products/${product.id}`} className="block">
                      <div className="aspect-square bg-gray-50 rounded-t-xl flex items-center justify-center p-4">
                        {product.image_url ? (
                          <img src={product.image_url} alt={product.name} className="w-full h-full object-contain" />
                        ) : (
                          <div className="text-4xl text-gray-300">{product.name?.[0]}</div>
                        )}
                      </div>
                    </Link>
                    <div className="p-3">
                      <Link href={`/products/${product.id}`}>
                        <p className="text-xs text-gray-500 mb-1">{product.category_name}</p>
                        <p className="text-sm font-medium text-gray-900 line-clamp-2 min-h-[2.5rem]">{product.name}</p>
                        {(product.average_rating ?? 0) > 0 && (
                          <div className="flex items-center gap-1 mt-1">
                            <div className="flex">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star key={star} className={`w-3 h-3 ${star <= Math.round(product.average_rating || 0) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'}`} />
                              ))}
                            </div>
                            <span className="text-[10px] text-gray-400">({product.review_count || 0})</span>
                          </div>
                        )}
                      </Link>
                      <div className="mt-2 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold text-green-700">{formatCurrency(product.member_price || product.selling_price)}</p>
                          {product.member_price && <p className="text-xs text-gray-400 line-through">{formatCurrency(product.selling_price)}</p>}
                        </div>
                        <button onClick={() => addToCart(product)}
                          className="p-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition">
                          <ShoppingCart className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {products.map((product: any) => (
                  <div key={product.id} className="bg-white rounded-xl border p-4 flex gap-4 hover:shadow-md transition">
                    <Link href={`/products/${product.id}`} className="w-24 h-24 bg-gray-50 rounded-lg flex items-center justify-center shrink-0">
                      {product.image_url ? (
                        <img src={product.image_url} alt={product.name} className="w-full h-full object-contain" />
                      ) : (
                        <div className="text-2xl text-gray-300">{product.name?.[0]}</div>
                      )}
                    </Link>
                    <div className="flex-1 min-w-0">
                      <Link href={`/products/${product.id}`}>
                        <p className="text-xs text-gray-500">{product.category_name}</p>
                        <p className="font-medium text-gray-900">{product.name}</p>
                      </Link>
                      <p className="text-xs text-gray-400 mt-1 line-clamp-1">{product.description}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <div>
                          <p className="text-lg font-bold text-green-700">{formatCurrency(product.member_price || product.selling_price)}</p>
                          {product.member_price && <p className="text-xs text-gray-400 line-through">{formatCurrency(product.selling_price)}</p>}
                        </div>
                        <button onClick={() => addToCart(product)}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">
                          Add to Cart
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  className="px-3 py-2 border rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50">Previous</button>
                <span className="px-3 py-2 text-sm text-gray-500">Page {page} of {totalPages}</span>
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                  className="px-3 py-2 border rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50">Next</button>
              </div>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}
