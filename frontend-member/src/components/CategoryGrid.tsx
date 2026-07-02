'use client'

import Link from 'next/link'

const CATS = [
  { name: 'Grocery', icon: '🛒', color: 'bg-green-50', href: '/?cat=grocery' },
  { name: 'Vegetables', icon: '🥦', color: 'bg-emerald-50', href: '/?cat=vegetables' },
  { name: 'Fish & Meat', icon: '🍗', color: 'bg-red-50', href: '/?cat=meat-fish' },
  { name: 'Fruits', icon: '🍎', color: 'bg-orange-50', href: '/?cat=fruits' },
  { name: 'Dairy', icon: '🥛', color: 'bg-blue-50', href: '/?cat=dairy' },
  { name: 'Beverages', icon: '🧃', color: 'bg-cyan-50', href: '/?cat=beverages' },
  { name: 'Household', icon: '🧴', color: 'bg-yellow-50', href: '/?cat=household' },
  { name: 'Pharmacy', icon: '💊', color: 'bg-purple-50', href: '/?cat=pharmacy' },
  { name: 'Electronics', icon: '📱', color: 'bg-indigo-50', href: '/?cat=electronics' },
  { name: 'Fashion', icon: '👕', color: 'bg-pink-50', href: '/?cat=fashion' },
  { name: 'Baby Care', icon: '🍼', color: 'bg-sky-50', href: '/?cat=baby' },
  { name: 'Member Offers', icon: '⭐', color: 'bg-amber-50', href: '/?cat=member-offers' },
]

export default function CategoryGrid() {
  return (
    <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-3">
      {CATS.map(cat => (
        <Link key={cat.name} href={cat.href}
          className={`${cat.color} rounded-xl p-3 flex flex-col items-center text-center hover:shadow-md hover:-translate-y-0.5 transition-all`}>
          <span className="text-2xl md:text-3xl mb-1">{cat.icon}</span>
          <span className="text-[10px] md:text-xs font-medium text-gray-700 leading-tight">{cat.name}</span>
        </Link>
      ))}
    </div>
  )
}
