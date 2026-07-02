'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronDown, ChevronRight } from 'lucide-react'

const CATEGORIES = [
  { name: 'Grocery', icon: '🛒', href: '/?cat=grocery', sub: ['Rice & Pulao', 'Daal & Legumes', 'Oil & Ghee', 'Spices', 'Sauces & Pickles', 'Noodles & Pasta', 'Biscuits & Snacks'] },
  { name: 'Vegetables', icon: '🥦', href: '/?cat=vegetables', sub: ['Green Veggies', 'Root Vegetables', 'Tomato & Cucumber', 'Mushroom', 'Herbs', 'Salad & Leafy'] },
  { name: 'Fish & Meat', icon: '🍗', href: '/?cat=meat-fish', sub: ['Chicken', 'Beef', 'Mutton', 'Fish Fresh', 'Prawns', 'Eggs', 'Frozen Fish'] },
  { name: 'Fruits', icon: '🍎', href: '/?cat=fruits', sub: ['Mango', 'Banana', 'Apple', 'Orange', 'Grapes', 'Seasonal', 'Imported'] },
  { name: 'Dairy', icon: '🥛', href: '/?cat=dairy', sub: ['Milk', 'Curd & Yogurt', 'Butter & Ghee', 'Cheese', 'Cream', 'Ice Cream'] },
  { name: 'Beverages', icon: '🧃', href: '/?cat=beverages', sub: ['Soft Drinks', 'Juice', 'Tea & Coffee', 'Energy Drinks', 'Water', 'Milk Drinks'] },
  { name: 'Household', icon: '🧴', href: '/?cat=household', sub: ['Cleaning', 'Dishwash', 'Detergent', 'Air Freshener', 'Tissue', 'Pest Control'] },
  { name: 'Pharmacy', icon: '💊', href: '/?cat=pharmacy', sub: ['First Aid', 'Vitamins', 'Pain Relief', 'Cough & Cold', 'Baby Care', 'Personal Care'] },
  { name: 'Electronics', icon: '📱', href: '/?cat=electronics', sub: ['Mobile', 'Charger', 'Headphone', 'Cable', 'Power Bank', 'Smart Watch'] },
  { name: 'Fashion', icon: '👕', href: '/?cat=fashion', sub: ['Men', 'Women', 'Kids', 'Footwear', 'Accessories', 'Traditional Wear'] },
  { name: 'Baby Care', icon: '🍼', href: '/?cat=baby', sub: ['Diapers', 'Baby Food', 'Baby Bath', 'Baby Gear', 'Toys', 'Maternity'] },
  { name: 'Member Offers', icon: '⭐', href: '/?cat=member-offers', sub: ['Member Price', 'Bulk Discount', 'Cashback Deals', 'Reward Items', 'Limited Time'] },
]

export default function MegaMenu() {
  const [active, setActive] = useState<number | null>(null)

  return (
    <div className="bg-white border-b shadow-sm">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center overflow-x-auto scrollbar-hide gap-0">
          {CATEGORIES.map((cat, i) => (
            <div key={cat.name}
              className="relative group"
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}>
              <Link href={cat.href}
                className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium whitespace-nowrap transition ${
                  active === i ? 'text-blue-600 bg-blue-50' : 'text-gray-700 hover:text-blue-600 hover:bg-gray-50'
                }`}>
                <span className="text-base">{cat.icon}</span>
                {cat.name}
                {cat.sub?.length > 0 && <ChevronDown className="w-3 h-3" />}
              </Link>
              {cat.sub?.length > 0 && active === i && (
                <div className="absolute left-0 top-full bg-white border rounded-lg shadow-xl z-50 w-56 py-2 animate-fade-in">
                  {cat.sub.map(s => (
                    <Link key={s} href={`/products?search=${s}`}
                      className="flex items-center justify-between px-4 py-2 text-sm text-gray-600 hover:bg-blue-50 hover:text-blue-700">
                      {s} <ChevronRight className="w-3 h-3 text-gray-300" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
