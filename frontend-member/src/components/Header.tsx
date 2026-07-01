'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ShoppingCart, User, Package, LogOut, Menu, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { getCart, getMemberToken, clearMemberSession, formatCurrency } from '@/lib/utils'

export default function Header() {
  const router = useRouter()
  const [cartCount, setCartCount] = useState(0)
  const [cartTotal, setCartTotal] = useState(0)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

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

  const handleLogout = () => {
    clearMemberSession()
    setIsLoggedIn(false)
    router.push('/')
  }

  return (
    <header className="bg-white shadow-sm sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-primary-600">
            <ShoppingCart className="w-6 h-6" />
            POS Store
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-600">
            <Link href="/" className="hover:text-primary-600">Home</Link>
            <Link href="/orders" className="hover:text-primary-600">Orders</Link>
            {isLoggedIn && <Link href="/account" className="hover:text-primary-600">Account</Link>}
          </nav>

          <div className="flex items-center gap-4">
            <Link href="/cart" className="relative flex items-center gap-1 text-gray-600 hover:text-primary-600">
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-primary-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
                  {cartCount}
                </span>
              )}
              <span className="hidden sm:block text-sm font-medium">{formatCurrency(cartTotal)}</span>
            </Link>

            {isLoggedIn ? (
              <button onClick={handleLogout} className="flex items-center gap-1 text-gray-500 hover:text-red-600 text-sm">
                <LogOut className="w-4 h-4" /> <span className="hidden sm:block">Logout</span>
              </button>
            ) : (
              <Link href="/login" className="flex items-center gap-1 text-gray-500 hover:text-primary-600 text-sm">
                <User className="w-4 h-4" /> <span className="hidden sm:block">Login</span>
              </Link>
            )}

            <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden text-gray-600">
              {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="md:hidden pb-4 space-y-2">
            <Link href="/" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-lg hover:bg-gray-100 text-sm">Home</Link>
            <Link href="/orders" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-lg hover:bg-gray-100 text-sm">Orders</Link>
            {isLoggedIn && <Link href="/account" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-lg hover:bg-gray-100 text-sm">Account</Link>}
          </div>
        )}
      </div>
    </header>
  )
}
