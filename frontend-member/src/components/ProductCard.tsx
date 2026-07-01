'use client'

import Link from 'next/link'
import { Plus, Package } from 'lucide-react'
import { formatCurrency, getCart, saveCart } from '@/lib/utils'
import type { Product } from '@/lib/api'
import { toast } from 'sonner'

export default function ProductCard({ product }: { product: Product }) {
  const price = product.member_price || product.selling_price
  const inStock = (product.current_stock ?? 0) > 0

  const addToCart = () => {
    const cart = getCart()
    const existing = cart.find((i: any) => i.product.id === product.id)
    if (existing) {
      existing.quantity += 1
    } else {
      cart.push({ product, quantity: 1 })
    }
    saveCart(cart)
    window.dispatchEvent(new Event('cart-update'))
    toast.success(`${product.name} added to cart`)
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border hover:shadow-md transition group">
      <Link href={`/products/${product.id}`} className="block p-4 pb-0">
        <div className="aspect-square bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg flex items-center justify-center mb-3">
          <Package className="w-12 h-12 text-gray-300 group-hover:text-primary-400 transition" />
        </div>
        <p className="text-xs text-gray-400 uppercase tracking-wide truncate">{product.brand_name || product.category_name || 'General'}</p>
        <h3 className="font-medium text-gray-900 truncate mt-0.5">{product.name}</h3>
        <p className="text-xs text-gray-400 truncate mb-2">{product.unit_name || 'Piece'}</p>
      </Link>
      <div className="px-4 pb-4 flex items-center justify-between">
        <div>
          <p className="text-lg font-bold text-primary-600">{formatCurrency(price)}</p>
          {product.member_price && product.member_price < product.selling_price && (
            <p className="text-xs text-gray-400 line-through">{formatCurrency(product.selling_price)}</p>
          )}
        </div>
        <button onClick={addToCart} disabled={!inStock}
          className="p-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:bg-gray-200 disabled:text-gray-400 transition">
          <Plus className="w-5 h-5" />
        </button>
      </div>
      {!inStock && <p className="text-xs text-red-500 text-center pb-2">Out of stock</p>}
    </div>
  )
}
