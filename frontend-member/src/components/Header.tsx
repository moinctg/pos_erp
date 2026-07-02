'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ShoppingCart, User, Heart, MapPin, Search, Menu, X, LogOut, Package, ChevronDown } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { getCart, getMemberToken, clearMemberSession, formatCurrency } from '@/lib/utils'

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
    setIsLoggedIn(!!getMemberToken())
    window.addEventListener('storage', update)
    window.addEventListener('cart-update', update)
    return () => { window.removeEventListener('storage', update); window.removeEventListener('cart-update', update) }
  }, [])

  const handleLogout = () => { clearMemberSession(); setIsLoggedIn(false); router.push('/') }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) router.push(`/?search=${encodeURIComponent(searchQuery.trim())}`)
    setSearchOpen(false)
  }

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      {/* Top Notice Bar */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white text-[10px] md:text-xs text-center py-1.5 px-4">
        🎉 Member Price Available! | Free Delivery over ৳1,000 | 🚚 Same Day Delivery in Dhaka
      </div>

      {/* Main Header */}
      <div className="border-b">
        <div className="max-w-7xl mx-auto px-3">
          <div className="flex items-center justify-between h-14 md:h-16 gap-3">
            {/* Mobile Menu Toggle */}
            <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden p-2 -ml-2 text-gray-600 hover:text-blue-600">
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">P</div>
              <span className="hidden sm:block font-bold text-lg text-gray-900">POS Store</span>
            </Link>

            {/* Search Bar - Desktop */}
            <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-2xl">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search in English / বাংলা / Banglish (e.g. rice / চাল / chal)"
                  className="w-full pl-10 pr-4 py-2 border-2 border-blue-500 rounded-l-lg text-sm outline-none focus:ring-2 focus:ring-blue-200" />
              </div>
              <button type="submit" className="px-5 bg-blue-600 text-white text-sm font-medium rounded-r-lg hover:bg-blue-700">
                Search
              </button>
            </form>

            {/* Right Icons */}
            <div className="flex items-center gap-2 md:gap-3">
              {/* Location */}
              <button className="hidden md:flex items-center gap-1 text-xs text-gray-500 hover:text-blue-600">
                <MapPin className="w-4 h-4" /> <span className="hidden lg:inline">Dhaka</span>
              </button>

              {/* Search mobile */}
              <button onClick={() => setSearchOpen(!searchOpen)} className="md:hidden p-1.5 text-gray-600 hover:text-blue-600">
                <Search className="w-5 h-5" />
              </button>

              {/* Wishlist */}
              <Link href="/wishlist" className="relative p-1.5 text-gray-600 hover:text-red-500 hidden sm:block">
                <Heart className="w-5 h-5" />
              </Link>

              {/* Cart */}
              <Link href="/cart" className="relative p-1.5 text-gray-600 hover:text-blue-600">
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
                  <button className="flex items-center gap-1 p-1.5 text-gray-600 hover:text-blue-600">
                    <User className="w-5 h-5" /> <ChevronDown className="w-3 h-3 hidden md:block" />
                  </button>
                  <div className="absolute right-0 top-full mt-1 bg-white border rounded-lg shadow-xl w-48 py-1 hidden group-hover:block z-50">
                    <Link href="/account" className="block px-4 py-2 text-sm text-gray-600 hover:bg-blue-50 hover:text-blue-700">My Account</Link>
                    <Link href="/orders" className="block px-4 py-2 text-sm text-gray-600 hover:bg-blue-50 hover:text-blue-700">My Orders</Link>
                    <Link href="/wishlist" className="block px-4 py-2 text-sm text-gray-600 hover:bg-blue-50 hover:text-blue-700 md:hidden">Wishlist</Link>
                    <Link href="/addresses" className="block px-4 py-2 text-sm text-gray-600 hover:bg-blue-50 hover:text-blue-700">Addresses</Link>
                    <hr className="my-1" />
                    <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                      <LogOut className="w-4 h-4" /> Logout
                    </button>
                  </div>
                </div>
              ) : (
                <Link href="/login" className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-700">
                  <User className="w-4 h-4" /> <span className="hidden sm:inline">Login</span>
                </Link>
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
              placeholder="Search products..."
              className="flex-1 px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" autoFocus />
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">Go</button>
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
