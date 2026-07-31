'use client'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ShoppingCart, User, Heart, MapPin, Search, Menu, X, LogOut, Package, ChevronDown, Bell, Phone, Minus, Trash2, Star } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { getCart, getMemberToken, clearMemberSession, getCustomerToken, saveCart, formatCurrency } from '@/lib/utils'
import { storeAPI } from '@/lib/api'

const PROMOS = [
  '🔥 ফ্রি ডেলিভারি ৳1,000+ অর্ডারে!',
  '🎉 সদস্যদের জন্য বিশেষ ৩০% পর্যন্ত ছাড়',
  '⚡ ফ্ল্যাশ সেল - সীমিত সময়ের জন্য!',
  '🛡️ ১০০% টেস্টেড প্রোডাক্ট, নিরাপদ পেমেন্ট',
  '💰 প্রতিটি অর্ডারে ক্যাশব্যাক পান!',
]

const RECENT_SEARCHES = ['চাল', 'তেল', 'চিনি', 'ডিম', 'পেঁয়াজ']

const POPULAR_SEARCHES = ['Basmati Rice', 'Soybean Oil', 'Chicken', 'Sugar', 'Noodles']

export default function Header() {
  const router = useRouter()
  const [cartCount, setCartCount] = useState(0)
  const [cartTotal, setCartTotal] = useState(0)
  const [cartItems, setCartItems] = useState<any[]>([])
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [cartPreviewOpen, setCartPreviewOpen] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [promoIndex, setPromoIndex] = useState(0)
  const [suggestions, setSuggestions] = useState<any[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [wishlistCount, setWishlistCount] = useState(0)
  const suggestTimer = useRef<any>(null)
  const searchRef = useRef<HTMLDivElement>(null)
  const cartRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const update = () => {
      const items = getCart()
      setCartItems(items)
      setCartCount(items.reduce((s: number, i: any) => s + i.quantity, 0))
      setCartTotal(items.reduce((s: number, i: any) => s + i.quantity * (i.product.member_price || i.product.selling_price), 0))
    }
    update()
    setIsLoggedIn(!!getMemberToken() || !!getCustomerToken())
    if (getMemberToken()) {
      storeAPI.wishlist.list().then(r => setWishlistCount(r.data?.length || 0)).catch(() => {})
    }
    window.addEventListener('storage', update)
    window.addEventListener('cart-update', update)
    return () => { window.removeEventListener('storage', update); window.removeEventListener('cart-update', update) }
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const timer = setInterval(() => setPromoIndex(i => (i + 1) % PROMOS.length), 4000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchFocused(false)
      if (cartRef.current && !cartRef.current.contains(e.target as Node)) setCartPreviewOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleLogout = () => {
    clearMemberSession()
    if (typeof window !== 'undefined') localStorage.removeItem('customer_token')
    setIsLoggedIn(false)
    setAccountMenuOpen(false)
    router.push('/')
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/?search=${encodeURIComponent(searchQuery.trim())}`)
      setSearchFocused(false)
      setSearchOpen(false)
    }
  }

  const updateCartItemQty = (productId: string, delta: number) => {
    const items = getCart()
    const item = items.find((i: any) => i.product.id === productId)
    if (item) {
      item.quantity += delta
      if (item.quantity <= 0) {
        const idx = items.indexOf(item)
        items.splice(idx, 1)
      }
    }
    saveCart(items)
    window.dispatchEvent(new Event('cart-update'))
  }

  const removeFromCart = (productId: string) => {
    const items = getCart().filter((i: any) => i.product.id !== productId)
    saveCart(items)
    window.dispatchEvent(new Event('cart-update'))
  }

  return (
    <header className={`sticky top-0 z-50 bg-white transition-shadow duration-300 ${scrolled ? 'shadow-lg' : 'shadow-sm'}`}>
      {/* Animated Promo Bar */}
      <div className="bg-gradient-to-r from-primary-600 via-primary-500 to-secondary-500 text-white text-[10px] md:text-xs text-center py-1.5 px-4 overflow-hidden">
        <div className="max-w-7xl mx-auto relative h-4">
          {PROMOS.map((promo, i) => (
            <span
              key={i}
              className={`absolute inset-0 flex items-center justify-center transition-all duration-500 ${
                i === promoIndex ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
              }`}
            >
              {promo}
            </span>
          ))}
        </div>
      </div>

      {/* Main Header */}
      <div className="border-b">
        <div className="max-w-7xl mx-auto px-3">
          <div className="flex items-center justify-between h-14 md:h-16 gap-3">
            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="md:hidden p-2 -ml-2 text-gray-600 hover:text-primary-600 tap-target"
            >
              {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

            {/* Logo */}
            <Link href="/" className="flex items-center shrink-0 animate-fade-in">
              <Image src="/logo.png" alt="Barakah Logo" width={639} height={306} className="h-10 md:h-12 w-auto" priority />
            </Link>

            {/* Search Bar - Desktop */}
              <div ref={searchRef} className="hidden md:flex flex-1 max-w-2xl relative">
                <form onSubmit={handleSearch} className="flex w-full">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => {
                        setSearchQuery(e.target.value)
                        if (suggestTimer.current) clearTimeout(suggestTimer.current)
                        if (e.target.value.trim().length >= 2) {
                          suggestTimer.current = setTimeout(async () => {
                            try {
                              const res = await storeAPI.products.suggest(e.target.value.trim())
                              setSuggestions(res.data || [])
                              setShowSuggestions(true)
                            } catch { setSuggestions([]) }
                          }, 300)
                        } else {
                          setSuggestions([])
                          setShowSuggestions(false)
                        }
                      }}
                      onFocus={() => { setSearchFocused(true); if (suggestions.length) setShowSuggestions(true) }}
                      placeholder="বাংলা বা ইংরেজিতে পণ্য খুঁজুন..."
                      className="w-full pl-10 pr-4 py-2.5 border-2 border-primary-500 rounded-l-lg text-sm outline-none focus:ring-2 focus:ring-primary-200 transition-all"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 bg-primary-600 text-white text-sm font-medium rounded-r-lg hover:bg-primary-700 transition-colors ripple-container"
                  >
                    অনুসন্ধান
                  </button>
                </form>

                {/* Search Suggestions Dropdown */}
                {(searchFocused && (showSuggestions || !searchQuery)) && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-xl shadow-2xl z-50 py-3 animate-fade-in-down">
                    {searchQuery && showSuggestions && suggestions.length > 0 ? (
                      <>
                        <div className="px-4 mb-2">
                          <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">সাজেশন</p>
                        </div>
                        <div className="space-y-0.5">
                          {suggestions.slice(0, 6).map((s: any) => (
                            <button
                              key={s.id}
                              onClick={() => { setSearchQuery(''); setShowSuggestions(false); setSearchFocused(false); router.push(`/products/${s.id}`) }}
                              className="w-full px-4 py-2 text-left text-sm text-gray-600 hover:bg-primary-50 hover:text-primary-600 flex items-center gap-3 transition"
                            >
                              {s.image_url ? (
                                <img src={s.image_url} alt="" className="w-8 h-8 object-cover rounded" />
                              ) : (
                                <Package className="w-5 h-5 text-gray-400" />
                              )}
                              <div className="flex-1 min-w-0">
                                <span className="block truncate font-medium">{s.name}</span>
                                <span className="text-xs text-primary-600">{formatCurrency(s.member_price || s.selling_price)}</span>
                              </div>
                              {(s.average_rating ?? 0) > 0 && (
                                <div className="flex items-center gap-1 text-xs text-yellow-500">
                                  <Star className="w-3 h-3 fill-yellow-400" /> {s.average_rating}
                                </div>
                              )}
                            </button>
                          ))}
                        </div>
                        <div className="px-4 mt-2 pt-2 border-t">
                          <button
                            onClick={() => { setSearchFocused(false); router.push(`/products?search=${encodeURIComponent(searchQuery)}`) }}
                            className="w-full text-center text-xs text-primary-600 hover:underline py-1"
                          >
                            "{searchQuery}" এর জন্য সব ফলাফল দেখুন
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        {!searchQuery && (
                          <>
                            <div className="px-4 mb-2">
                              <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">সাম্প্রতিক অনুসন্ধান</p>
                            </div>
                            <div className="flex flex-wrap gap-1.5 px-4 mb-3">
                              {RECENT_SEARCHES.map(s => (
                                <button
                                  key={s}
                                  onClick={() => { setSearchQuery(s); setSearchFocused(false); router.push(`/?search=${s}`) }}
                                  className="px-3 py-1 bg-gray-100 rounded-full text-xs text-gray-600 hover:bg-primary-50 hover:text-primary-600 transition"
                                >
                                  {s}
                                </button>
                              ))}
                            </div>
                            <div className="px-4 mb-2">
                              <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">জনপ্রিয় অনুসন্ধান</p>
                            </div>
                            <div className="space-y-0.5">
                              {POPULAR_SEARCHES.map(s => (
                                <button
                                  key={s}
                                  onClick={() => { setSearchQuery(s); setSearchFocused(false); router.push(`/?search=${s}`) }}
                                  className="w-full px-4 py-2 text-left text-sm text-gray-600 hover:bg-primary-50 hover:text-primary-600 flex items-center gap-2 transition"
                                >
                                  <Search className="w-3 h-3 text-gray-400" />
                                  {s}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>

            {/* Right Icons */}
            <div className="flex items-center gap-1 md:gap-2">
              {/* Location */}
              <button className="hidden lg:flex items-center gap-1 text-xs text-gray-500 hover:text-primary-600 px-2 py-1 rounded-lg hover:bg-gray-50 transition">
                <MapPin className="w-4 h-4" />
                <span>চট্টগ্রাম</span>
              </button>

              {/* Notifications */}
              <Link href="/notifications" className="hidden sm:flex p-2 text-gray-500 hover:text-primary-600 hover:bg-gray-50 rounded-lg transition tap-target">
                <Bell className="w-5 h-5" />
              </Link>

              {/* Search mobile */}
              <button
                onClick={() => setSearchOpen(!searchOpen)}
                className="md:hidden p-2 text-gray-600 hover:text-primary-600 tap-target"
              >
                <Search className="w-5 h-5" />
              </button>

              {/* Wishlist */}
              <Link href="/wishlist" className="hidden sm:flex relative p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-lg transition tap-target">
                <Heart className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[9px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                    {wishlistCount > 9 ? '9+' : wishlistCount}
                  </span>
                )}
              </Link>

              {/* Cart with Preview */}
              <div ref={cartRef} className="relative">
                <button
                  onClick={() => setCartPreviewOpen(!cartPreviewOpen)}
                  className="relative p-2 text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-lg transition tap-target"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[9px] rounded-full w-5 h-5 flex items-center justify-center font-bold animate-bounce-in">
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </button>

                {/* Cart Preview Dropdown */}
                {cartPreviewOpen && cartItems.length > 0 && (
                  <div className="absolute right-0 top-full mt-2 w-80 bg-white border rounded-2xl shadow-2xl z-50 animate-fade-in-down">
                    <div className="p-3 border-b bg-gray-50 rounded-t-2xl">
                      <p className="text-sm font-semibold text-gray-900">কার্ট ({cartCount} আইটেম)</p>
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y">
                      {cartItems.slice(0, 4).map((item: any) => (
                        <div key={item.product.id} className="flex gap-3 p-3 hover:bg-gray-50 transition">
                          <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center shrink-0">
                            <Package className="w-6 h-6 text-gray-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-gray-900 truncate">{item.product.name}</p>
                            <p className="text-xs text-primary-600 font-semibold">{formatCurrency(item.product.member_price || item.product.selling_price)}</p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button onClick={() => updateCartItemQty(item.product.id, -1)} className="w-6 h-6 rounded bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition">
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-medium w-5 text-center">{item.quantity}</span>
                            <button onClick={() => updateCartItemQty(item.product.id, 1)} className="w-6 h-6 rounded bg-primary-100 flex items-center justify-center hover:bg-primary-200 transition text-primary-700">
                              +
                            </button>
                          </div>
                        </div>
                      ))}
                      {cartItems.length > 4 && (
                        <p className="text-xs text-gray-400 text-center py-2">+{cartItems.length - 4} আরও আইটেম</p>
                      )}
                    </div>
                    <div className="p-3 border-t bg-gray-50 rounded-b-2xl space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">মোট</span>
                        <span className="font-bold text-primary-600">{formatCurrency(cartTotal)}</span>
                      </div>
                      <Link
                        href="/cart"
                        onClick={() => setCartPreviewOpen(false)}
                        className="block w-full text-center btn-primary text-sm py-2"
                      >
                        কার্ট দেখুন
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* User Account */}
              <div className="relative">
                {isLoggedIn ? (
                  <>
                    <button
                      onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                      className="flex items-center gap-1 p-2 text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-lg transition tap-target"
                    >
                      <User className="w-5 h-5" />
                      <ChevronDown className={`w-3 h-3 hidden md:block transition-transform ${accountMenuOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {accountMenuOpen && (
                      <div className="absolute right-0 top-full mt-1 bg-white border rounded-xl shadow-2xl w-48 py-1 z-50 animate-fade-in-down">
                        {getMemberToken() ? (
                          <>
                            <Link href="/member/dashboard" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary-700 transition">📊 ড্যাশবোর্ড</Link>
                            <Link href="/account" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary-700 transition">সদস্য অ্যাকাউন্ট</Link>
                            <Link href="/orders" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary-700 transition">অর্ডার</Link>
                            <Link href="/member/referrals" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary-700 transition">👥 রেফারেল</Link>
                            <Link href="/wishlist" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary-700 transition md:hidden">ইচ্ছে তালিকা</Link>
                            <Link href="/addresses" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary-700 transition">ঠিকানা</Link>
                            <Link href="/vouchers" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary-700 transition">ভাউচার</Link>
                          </>
                        ) : (
                          <>
                            <Link href="/account" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary-700 transition">অ্যাকাউন্ট</Link>
                            <Link href="/orders" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary-700 transition">আমার অর্ডার</Link>
                            <Link href="/wishlist" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary-700 transition">ইচ্ছে তালিকা</Link>
                            <Link href="/addresses" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary-700 transition">ঠিকানা</Link>
                            <Link href="/compare" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary-700 transition">তুলনা</Link>
                          </>
                        )}
                        <hr className="my-1" />
                        <button
                          onClick={handleLogout}
                          className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition"
                        >
                          <LogOut className="w-4 h-4" /> লগ আউট
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-medium hover:bg-primary-700 transition shadow-sm"
                    >
                      <User className="w-4 h-4" />
                      <span className="hidden sm:inline">লগইন</span>
                    </button>
                    {accountMenuOpen && (
                      <div className="absolute right-0 top-full mt-1 w-52 bg-white border rounded-xl shadow-2xl overflow-hidden z-50 animate-fade-in-down">
                        <div className="p-3 bg-primary-50 border-b">
                          <p className="text-xs font-semibold text-primary-800">আপনার অ্যাকাউন্ট</p>
                        </div>
                        <div className="py-1">
                          <Link href="/login" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition">
                            🏪 সদস্য লগইন
                          </Link>
                          <Link href="/customer/login" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition">
                            👤 কাস্টমার লগইন
                          </Link>
                          <hr className="my-1" />
                          <Link href="/customer/register" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm text-gray-500 hover:bg-gray-50 transition">
                            📝 নতুন অ্যাকাউন্ট তৈরি করুন
                          </Link>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Search */}
      {searchOpen && (
        <div className="md:hidden border-b p-3 bg-white animate-fade-in-down">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="পণ্য খুঁজুন..."
              className="flex-1 px-4 py-2.5 border-2 border-primary-500 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-200"
              autoFocus
            />
            <button type="submit" className="px-5 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium">খুঁজুন</button>
          </form>
        </div>
      )}

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden border-b bg-white max-h-[70vh] overflow-y-auto animate-fade-in-down">
          <div className="p-3 space-y-1">
            <div className="px-3 py-2 text-xs text-gray-400 uppercase tracking-wider">মেনু</div>
            {[
              { href: '/', label: '🏠 হোম' },
              { href: '/products', label: '📦 সব প্রোডাক্ট' },
              { href: '/categories', label: '📂 ক্যাটাগরি' },
              { href: '/orders', label: '📋 অর্ডার' },
              { href: '/wishlist', label: '❤️ ইচ্ছে তালিকা' },
              { href: '/addresses', label: '📍 ঠিকানা' },
              { href: '/compare', label: '⚖️ তুলনা' },
              { href: '/vouchers', label: '🎫 ভাউচার' },
              { href: '/track-order', label: '🔍 অর্ডার ট্র্যাক' },
            ].map(item => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition"
              >
                {item.label}
              </Link>
            ))}
            <hr className="my-2" />
            <div className="px-3 py-2 text-xs text-gray-400 uppercase tracking-wider">ক্যাটাগরি</div>
            {['🛒 গ্রোসারি', '🥦 সবজি', '🐟 মাছ', '🍗 মাংস', '🍎 ফল', '🥛 দুগ্ধ', '🧴 হাউসহোল্ড', '💊 ফার্মেসি', '📱 ইলেকট্রনিক্স', '👕 ফ্যাশন'].map(cat => (
              <Link
                key={cat}
                href={`/?cat=${cat.slice(2).toLowerCase().replace(/\s+/g, '-')}`}
                onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-xs text-gray-600 hover:bg-gray-100 transition"
              >
                {cat}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}
