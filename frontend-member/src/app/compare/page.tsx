'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { storeAPI } from '@/lib/api'
import { Package, ArrowRight, X, Truck, Shield, Star } from 'lucide-react'
import { toast } from 'sonner'

export default function ComparePage() {
  const [items, setItems] = useState<any[]>([])

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('compare_items') : null
    if (saved) setItems(JSON.parse(saved))
  }, [])

  const remove = (id: string) => {
    const next = items.filter(i => i.id !== id)
    setItems(next)
    if (typeof window !== 'undefined') localStorage.setItem('compare_items', JSON.stringify(next))
  }

  const clear = () => {
    setItems([])
    if (typeof window !== 'undefined') localStorage.setItem('compare_items', JSON.stringify([]))
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Header />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Compare Products ({items.length})</h1>
          {items.length > 0 && (
            <button onClick={clear} className="text-sm text-red-600 hover:text-red-700">Clear All</button>
          )}
        </div>
        {items.length === 0 ? (
          <div className="bg-white rounded-2xl border p-16 text-center">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">No products to compare</p>
            <Link href="/" className="btn-primary inline-flex items-center gap-2">Start Shopping</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map(item => (
              <div key={item.id} className="bg-white rounded-xl border p-4 relative">
                <button onClick={() => remove(item.id)} className="absolute top-3 right-3 p-1.5 bg-gray-100 rounded-full hover:bg-gray-200">
                  <X className="w-4 h-4 text-gray-500" />
                </button>
                {item.image_url ? (
                  <img src={item.image_url} alt={item.name} className="w-full h-40 object-contain rounded-lg mb-3" />
                ) : (
                  <div className="w-full h-40 bg-gray-100 rounded-lg flex items-center justify-center mb-3"><Package className="w-10 h-10 text-gray-300" /></div>
                )}
                <h3 className="text-sm font-medium text-gray-900 line-clamp-2">{item.name}</h3>
                <p className="text-sm text-gray-500 mt-1">{item.brand_name || 'General'}</p>
                <div className="mt-2">
                  <p className="text-sm text-gray-500">Price</p>
                  <p className="text-lg font-bold text-green-600">৳{item.member_price || item.selling_price}</p>
                </div>
                <div className="mt-2">
                  <p className="text-sm text-gray-500">Unit Price</p>
                  <p className="text-sm text-gray-900">৳{item.selling_price}</p>
                </div>
                <Link href={`/products/${item.id}`} className="mt-4 w-full btn-primary inline-flex items-center justify-center gap-2">View <ArrowRight className="w-4 h-4" /></Link>
              </div>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  )
}
