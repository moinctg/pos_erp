'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Grid3X3, ShoppingCart, User, List } from 'lucide-react'
import { getCart } from '@/lib/utils'
import { useState, useEffect } from 'react'

const NAV_ITEMS = [
  { href: '/', icon: Home, label: 'হোম' },
  { href: '/categories', icon: Grid3X3, label: 'ক্যাটাগরি' },
  { href: '/cart', icon: ShoppingCart, label: 'কার্ট', badge: true },
  { href: '/orders', icon: List, label: 'অর্ডার' },
  { href: '/account', icon: User, label: 'অ্যাকাউন্ট' },
]

export default function MobileBottomNav() {
  const pathname = usePathname()
  const [cartCount, setCartCount] = useState(0)

  useEffect(() => {
    const update = () => {
      const items = getCart()
      setCartCount(items.reduce((s: number, i: any) => s + i.quantity, 0))
    }
    update()
    window.addEventListener('cart-update', update)
    window.addEventListener('storage', update)
    return () => { window.removeEventListener('cart-update', update); window.removeEventListener('storage', update) }
  }, [])

  return (
    <nav className="mobile-bottom-nav md:hidden">
      <div className="flex items-center justify-around py-1.5">
        {NAV_ITEMS.map(item => {
          const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 min-w-[56px] transition-colors ${
                isActive ? 'text-primary-600' : 'text-gray-500'
              }`}
            >
              <div className="relative tap-target">
                <item.icon className={`w-5 h-5 ${isActive ? 'text-primary-600' : ''}`} />
                {item.badge && cartCount > 0 && (
                  <span className="absolute -top-1 -right-2 bg-red-500 text-white text-[8px] rounded-full w-4 h-4 flex items-center justify-center font-bold animate-bounce-in">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </div>
              <span className={`text-[10px] font-medium ${isActive ? 'text-primary-600' : ''}`}>
                {item.label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
