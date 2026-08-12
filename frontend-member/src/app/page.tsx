'use client'

import { useState, useEffect } from 'react'
import { storeAPI } from '@/lib/api'
import type { Product, Category } from '@/lib/api'
import Header from '@/components/Header'
import MegaMenu from '@/components/MegaMenu'
import HeroBanner from '@/components/HeroBanner'
import FlashSale from '@/components/FlashSale'
import PromoStrip from '@/components/PromoStrip'
import CategoryGrid from '@/components/CategoryGrid'
import CategoryCarousel from '@/components/CategoryCarousel'
import DealOfTheDay from '@/components/DealOfTheDay'
import BrandShowcase from '@/components/BrandShowcase'
import AppBanner from '@/components/AppBanner'
import RecentlyViewed from '@/components/RecentlyViewed'
import Features from '@/components/Features'
import Stats from '@/components/Stats'
import Testimonials from '@/components/Testimonials'
import Footer from '@/components/Footer'
import ProductCard from '@/components/ProductCard'
import AnimatedSection from '@/components/AnimatedSection'
import SEOHead from '@/components/SEOHead'
import BackToTop from '@/components/BackToTop'
import WhatsAppButton from '@/components/WhatsAppButton'
import ScrollProgress from '@/components/ScrollProgress'
import MobileBottomNav from '@/components/MobileBottomNav'
import { ShoppingBag, Star, Shield, Truck, Gift, Percent, Users, ChevronRight, Zap, TrendingUp } from 'lucide-react'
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
    }).catch(() => toast.error("ক্যাটাগরি লোড করতে ব্যর্থ"))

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
      <SEOHead
        title="হোম"
        description="বারাকাহ ক্লাউড মার্ট — ন্যায্য মূল্যে উন্নত পণ্য। গ্রোসারি, সবজি, মাছ, মাংস, দুগ্ধ, হাউসহোল্ড ও প্রয়োজনীয় সামগ্রী অনলাইনে অর্ডার করুন। ফ্রি ডেলিভারি ৳১,০০০+ অর্ডারে।"
        type="website"
      />
      <ScrollProgress />
      <Header />
      <MegaMenu />

      <main className="max-w-7xl mx-auto px-3 space-y-6 md:space-y-8 pb-10">
        {/* Hero Banner */}
        <AnimatedSection direction="scale">
          <HeroBanner />
        </AnimatedSection>

        {/* Feature Strip */}
        <AnimatedSection delay={100}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4">
            {[
              { icon: Truck, label: 'দ্রুত ডেলিভারি', sub: '৳১,০০০+ অর্ডারে ফ্রি', color: 'text-primary-600', bg: 'bg-primary-50' },
              { icon: Star, label: 'সদস্য মূল্য', sub: 'বিশেষ সাশ্রয়ী মূল্য', color: 'text-secondary-600', bg: 'bg-secondary-50' },
              { icon: Gift, label: 'ক্যাশব্যাক', sub: 'প্রতিটি অর্ডারে', color: 'text-purple-600', bg: 'bg-purple-50' },
              { icon: Shield, label: 'মানের নিশ্চয়তা', sub: '১০০% টেস্টেড প্রোডাক্ট', color: 'text-blue-600', bg: 'bg-blue-50' },
            ].map(({ icon: Icon, label, sub, color, bg }) => (
              <div key={label} className="bg-white rounded-xl border p-3 flex items-center gap-3 card-hover cursor-pointer">
                <div className={`p-2 ${bg} rounded-lg`}><Icon className={`w-5 h-5 ${color}`} /></div>
                <div><p className="text-sm font-medium text-gray-900">{label}</p><p className="text-[10px] text-gray-400">{sub}</p></div>
              </div>
            ))}
          </div>
        </AnimatedSection>

        {/* Category Carousel */}
        <AnimatedSection delay={200}>
          <CategoryCarousel />
        </AnimatedSection>

        {/* Featured Categories */}
        <AnimatedSection delay={200}>
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <span className="text-xl">📂</span> ক্যাটাগরি অনুযায়ী কিনুন
              </h2>
              <Link href="/categories" className="text-xs text-primary-600 hover:underline font-medium">সব দেখুন</Link>
            </div>
            <CategoryGrid />
          </section>
        </AnimatedSection>

        {/* Flash Sale */}
        <AnimatedSection delay={200}>
          <FlashSale />
        </AnimatedSection>

        {/* Promo Strip (Hot Sale / Dynamic Info) */}
        <AnimatedSection delay={100}>
          <PromoStrip />
        </AnimatedSection>

        {/* Deal of the Day */}
        <AnimatedSection delay={100}>
          <DealOfTheDay />
        </AnimatedSection>

        {/* Member Exclusive Section */}
        <AnimatedSection delay={100}>
          <section className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-5 md:p-8 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
            <div className="relative flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                  <Users className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">সদস্যতা নিন</h2>
                  <p className="text-sm text-white/70">বিশেষ মূল্য, ক্যাশব্যাক এবং প্রফিট শেয়ারিং প্রাপ্ত করুন</p>
                </div>
              </div>
              <div className="flex gap-4 md:gap-6">
                {[
                  { value: '30%', label: 'গড. সাশ্রয়' },
                  { value: '2%', label: 'ক্যাশব্যাক' },
                  { value: '5%', label: 'প্রফিট শেয়ার' },
                ].map(stat => (
                  <div key={stat.label} className="text-center px-3">
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-[10px] text-white/60">{stat.label}</p>
                  </div>
                ))}
              </div>
              <Link href="/register" className="px-6 py-2.5 bg-white text-primary-700 rounded-xl font-semibold text-sm hover:bg-white/90 transition shadow-lg">
                সদস্য হোন
              </Link>
            </div>
          </section>
        </AnimatedSection>

        {/* Member Products Section */}
        <AnimatedSection delay={100}>
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Percent className="w-5 h-5 text-primary-600" /> সদস্যদের জন্য বিশেষ
              </h2>
              <Link href="/?cat=member-offers" className="text-xs text-primary-600 hover:underline font-medium">সব দেখুন</Link>
            </div>
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {[1,2,3,4,5,6].map(i => (
                  <div key={i} className="bg-white rounded-xl border p-3 space-y-2 skeleton">
                    <div className="aspect-square bg-gray-100 rounded-lg" />
                    <div className="h-3 bg-gray-100 rounded w-2/3" />
                    <div className="h-4 bg-gray-100 rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-10 text-gray-400">
                <ShoppingBag className="w-12 h-12 mx-auto mb-2" />
                <p className="text-sm">কোনো প্রোডাক্ট পাওয়া যায়নি</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {filtered.map(p => <ProductCard key={p.id} product={p} />)}
              </div>
            )}
          </section>
        </AnimatedSection>

        {/* New Arrivals */}
        <AnimatedSection delay={100}>
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-secondary-500" /> নতুন এসেছে
              </h2>
              <Link href="/" className="text-xs text-primary-600 hover:underline font-medium">সব দেখুন</Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {!loading && filtered.slice(0, 6).map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>
        </AnimatedSection>

        {/* App Banner */}
        <AnimatedSection delay={100}>
          <AppBanner />
        </AnimatedSection>

        {/* Brand Showcase */}
        <AnimatedSection delay={100}>
          <BrandShowcase />
        </AnimatedSection>

        {/* Category Filter Pills */}
        <AnimatedSection delay={100}>
          <section>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              <button onClick={() => { setSelectedCategory(''); loadProducts() }}
                className={`px-4 py-1.5 rounded-full text-xs whitespace-nowrap font-medium transition-all duration-300 ${
                  !selectedCategory ? 'bg-primary-600 text-white shadow-md' : 'bg-white border text-gray-600 hover:bg-gray-50'
                }`}>সব প্রোডাক্ট</button>
              {categories.map(c => (
                <button key={c.id} onClick={() => handleCategoryClick(c.id)}
                  className={`px-4 py-1.5 rounded-full text-xs whitespace-nowrap font-medium transition-all duration-300 ${
                    selectedCategory === c.id ? 'bg-primary-600 text-white shadow-md' : 'bg-white border text-gray-600 hover:bg-gray-50'
                  }`}>{c.name}</button>
              ))}
            </div>
          </section>
        </AnimatedSection>

        {/* All Products Grid */}
        <AnimatedSection delay={100}>
          <section>
            <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
              <span className="text-xl">📦</span> সব প্রোডাক্ট
            </h2>
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {[1,2,3,4,5,6,7,8].map(i => (
                  <div key={i} className="bg-white rounded-xl border p-3 skeleton space-y-2">
                    <div className="aspect-square bg-gray-100 rounded-lg" />
                    <div className="h-3 bg-gray-100 rounded w-1/3" />
                    <div className="h-4 bg-gray-100 rounded w-2/3" />
                    <div className="h-5 bg-gray-100 rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border">
                <ShoppingBag className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                <p className="text-gray-400 text-lg">কোনো প্রোডাক্ট পাওয়া যায়নি</p>
                <p className="text-gray-300 text-sm mt-1">ভিন্ন অনুসন্ধান বা ক্যাটাগরি চেষ্টা করুন</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {filtered.map(p => <ProductCard key={p.id} product={p} />)}
              </div>
            )}
          </section>
        </AnimatedSection>

        {/* Recently Viewed */}
        <AnimatedSection delay={100}>
          <RecentlyViewed />
        </AnimatedSection>

        {/* Trust Badges */}
        <AnimatedSection delay={100}>
          <section className="bg-white rounded-2xl border p-6 md:p-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
              {[
                { icon: Shield, title: 'SSLCommerz সিকিউর', desc: 'bKash, Nagad, কার্ড দিয়ে নিরাপদ পেমেন্ট', color: 'text-primary-600', bg: 'bg-primary-50' },
                { icon: Truck, title: 'হোম ডেলিভারি', desc: 'চট্টগ্রামে একই দিনে ডেলিভারি', color: 'text-blue-600', bg: 'bg-blue-50' },
                { icon: Star, title: 'সদস্য মূল্য', desc: 'সদস্যদের জন্য সেরা মূল্য + ক্যাশব্যাক', color: 'text-secondary-600', bg: 'bg-secondary-50' },
              ].map(item => (
                <div key={item.title} className="group">
                  <div className={`w-14 h-14 ${item.bg} rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform`}>
                    <item.icon className={`w-7 h-7 ${item.color}`} />
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900">{item.title}</h3>
                  <p className="text-xs text-gray-500 mt-1">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>
        </AnimatedSection>

        {/* Compare / More */}
        <AnimatedSection delay={100}>
          <section className="bg-gradient-to-r from-primary-50 to-secondary-50 rounded-2xl border border-primary-100 p-6 md:p-10 text-center">
            <h2 className="text-lg font-bold text-gray-900 mb-2">প্রোডাক্ট তুলনা করুন</h2>
            <p className="text-sm text-gray-500 mb-4">ব্রাউজ করুন, প্রোডাক্ট যোগ করুন এবং সেরা ডিল খুঁজে বের করুন।</p>
            <Link href="/compare" className="btn-primary inline-flex items-center gap-2">
              তুলনা পৃষ্ঠায় যান <ChevronRight className="w-4 h-4" />
            </Link>
          </section>
        </AnimatedSection>
      </main>

      <Footer />
      <BackToTop />
      <WhatsAppButton />
      <MobileBottomNav />
    </div>
  )
}
