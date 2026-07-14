'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ShoppingCart, User, Heart, MapPin, Search, Menu, X, LogOut, Package, ChevronDown } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { getCart, getMemberToken, clearMemberSession, getCustomerToken } from '@/lib/utils'

export default function Header() {
  const router = useRouter()
  const [cartCount, setCartCount] = useState(0)
  const [cartTotal, setCartTotal] = useState(0)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    const update = () => {
      const items = getCart()
      setCartCount(items.reduce((s: number, i: any) => s + i.quantity, 0))
      setCartTotal(items.reduce((s: number, i: any) => s + i.quantity * (i.product.member_price || i.product.selling_price), 0))
    }
    update()
    setIsLoggedIn(!!getMemberToken() || !!getCustomerToken())
    window.addEventListener('storage', update)
    window.addEventListener('cart-update', update)
    return () => { window.removeEventListener('storage', update); window.removeEventListener('cart-update', update) }
  }, [])

  const [accountMenuOpen, setAccountMenuOpen] = useState(false)

  const handleLogout = () => {
    clearMemberSession()
    if (typeof window !== 'undefined') localStorage.removeItem('customer_token')
    setIsLoggedIn(false)
    router.push('/')
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) router.push(`/?search=${encodeURIComponent(searchQuery.trim())}`)
    setSearchOpen(false)
  }

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      {/* Top Notice Bar */}
      <div className="bg-gradient-to-r from-green-600 to-secondary-500 text-white text-[10px] md:text-xs text-center py-1.5 px-4">
        {"বারাকাহ কনজ্যুমার্স ক্লাউড মার্ট - ন্যায্য মূল্যে উন্নত পণ্য, ক্রয় করে হোন ধন্য। উন্নত মানের নিশ্চয়তা, ন্যায্য মূল্যে সেরা পণ্য, দ্রুত ডেলিভারি"}
      </div>

      {/* Main Header */}
      <div className="border-b">
        <div className="max-w-7xl mx-auto px-3">
          <div className="flex items-center justify-between h-14 md:h-16 gap-3">
            {/* Mobile Menu Toggle */}
            <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden p-2 -ml-2 text-gray-600 hover:text-green-600">
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

             {/* Logo */}
             <Link href="/" className="flex items-center gap-2 shrink-0">
           
                <Image src="/logo.png" alt="Barakah Logo" width={639} height={306} className="h-6" />
              
             
                
              
            </Link>

            {/* Search Bar - Desktop */}
            <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-2xl">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  placeholder="ইংরেজি / বাংলা / অনুসন্ধান করুন"
                  className="w-full pl-10 pr-4 py-2 border-2 border-green-500 rounded-l-lg text-sm outline-none focus:ring-2 focus:ring-green-200" />
              </div>
              <button type="submit" className="px-5 bg-green-600 text-white text-sm font-medium rounded-r-lg hover:bg-green-700">
                অনুসন্ধান
              </button>
            </form>

            {/* Right Icons */}
            <div className="flex items-center gap-2 md:gap-3">
              {/* Location */}
              <button className="hidden md:flex items-center gap-1 text-xs text-gray-500 hover:text-green-600">
                <MapPin className="w-4 h-4" /> <span className="hidden lg:inline">চট্টগ্রাম</span>
              </button>

              {/* Search mobile */}
              <button onClick={() => setSearchOpen(!searchOpen)} className="md:hidden p-1.5 text-gray-600 hover:text-green-600">
                <Search className="w-5 h-5" />
              </button>

              {/* Wishlist */}
              <Link href="/wishlist" className="relative p-1.5 text-gray-600 hover:text-red-500 hidden sm:block">
                <Heart className="w-5 h-5" />
              </Link>

              {/* Cart */}
              <Link href="/cart" className="relative p-1.5 text-gray-600 hover:text-green-600">
                <ShoppingCart className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[9px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </Link>

              {/* User */}
              {isLoggedIn ? (
                <div className="relative group">
                  <button onClick={() => setAccountMenuOpen(!accountMenuOpen)} className="flex items-center gap-1 p-1.5 text-gray-600 hover:text-green-600">
                    <User className="w-5 h-5" /> <ChevronDown className="w-3 h-3 hidden md:block" />
                  </button>
                  <div className={`absolute right-0 top-full mt-1 bg-white border rounded-lg shadow-xl w-40 py-1 z-50 ${accountMenuOpen ? 'block' : 'hidden group-hover:block'}`}>
                    {getMemberToken() ? <>
                      <Link href="/account" className="block px-4 py-2 text-sm text-gray-600 hover:bg-green-50 hover:text-green-700">Member Account</Link>
                      <Link href="/orders" className="block px-4 py-2 text-sm text-gray-600 hover:bg-green-50 hover:text-green-700">Member Orders</Link>
                      <Link href="/wishlist" className="block px-4 py-2 text-sm text-gray-600 hover:bg-green-50 hover:text-green-700 md:hidden">Wishlist</Link>
                      <Link href="/addresses" className="block px-4 py-2 text-sm text-gray-600 hover:bg-green-50 hover:text-green-700">Addresses</Link>
                    </> : <>
                      <Link href="/account" className="block px-4 py-2 text-sm text-gray-600 hover:bg-green-50 hover:text-green-700">Account</Link>
                      <Link href="/orders" className="block px-4 py-2 text-sm text-gray-600 hover:bg-green-50 hover:text-green-700">My Orders</Link>
                      <Link href="/wishlist" className="block px-4 py-2 text-sm text-gray-600 hover:bg-green-50 hover:text-green-700">Wishlist</Link>
                      <Link href="/addresses" className="block px-4 py-2 text-sm text-gray-600 hover:bg-green-50 hover:text-green-700">Addresses</Link>
                    </>}
                    <hr className="my-1" />
                    <button onClick={() => { handleLogout(); setAccountMenuOpen(false) }} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                      <LogOut className="w-4 h-4" /> Logout
                    </button>
                  </div>
                </div>
              ) : (
                <div className="relative">
                  <button onClick={() => setAccountMenuOpen(!accountMenuOpen)} className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700">
                    <User className="w-4 h-4" /> <span className="hidden sm:inline">অ্যাকাউন্ট</span>
                  </button>
                  {accountMenuOpen && (
                    <div className="absolute right-0 top-full mt-1 w-44 bg-white border rounded-lg shadow-xl overflow-hidden z-50">
                      <Link href="/login" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-green-50">Member Login</Link>
                      <Link href="/customer/login" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-green-50">Customer Login</Link>
                      <Link href="/register" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2 text-sm text-gray-500 hover:bg-gray-50">Member Register</Link>
                      <Link href="/customer/register" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2 text-sm text-gray-500 hover:bg-gray-50">Customer Register</Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Search */}
      {searchOpen && (
        <div className="md:hidden border-b p-3 bg-white">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder="পণ্য খুঁজুন..."
              className="flex-1 px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-green-500" autoFocus />
            <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm">যাও</button>
          </form>
        </div>
      )}

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden border-b bg-white max-h-80 overflow-y-auto">
          <div className="p-3 space-y-1">
            <Link href="/" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm hover:bg-gray-100">Home</Link>
            <Link href="/orders" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm hover:bg-gray-100">Orders</Link>
            <Link href="/wishlist" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm hover:bg-gray-100">Wishlist</Link>
            <Link href="/addresses" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm hover:bg-gray-100">Addresses</Link>
            {isLoggedIn && <Link href="/account" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm hover:bg-gray-100">Account</Link>}
            <hr />
            {['Grocery', 'Vegetables', 'Fish & Meat', 'Fruits', 'Dairy', 'Electronics', 'Household', 'Pharmacy', 'Fashion', 'Member Offers'].map(cat => (
              <Link key={cat} href={`/?cat=${cat.toLowerCase().replace(/\s+/g, '-')}`} onClick={() => setMenuOpen(false)}
                className="block px-3 py-1.5 rounded-lg text-xs text-gray-600 hover:bg-gray-100">{cat}</Link>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}
