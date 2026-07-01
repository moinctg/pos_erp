'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { storeAPI } from '@/lib/api'
import type { Product } from '@/lib/api'
import { formatCurrency, getCart, saveCart } from '@/lib/utils'
import Header from '@/components/Header'
import { Package, ShoppingCart, ChevronLeft, Minus, Plus, Check } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [product, setProduct] = useState<Product | null>(null)
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    if (id) storeAPI.products.get(id).then(r => setProduct(r.data)).catch(() => router.push('/'))
  }, [id])

  if (!product) return (
    <div>
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-10 animate-pulse space-y-6">
        <div className="h-6 bg-gray-100 rounded w-1/4" />
        <div className="aspect-square bg-gray-100 rounded-xl max-w-sm" />
        <div className="h-8 bg-gray-100 rounded w-2/3" />
        <div className="h-4 bg-gray-100 rounded w-1/3" />
      </div>
    </div>
  )

  const price = product.member_price || product.selling_price
  const inStock = (product.current_stock ?? 0) > 0

  const addToCart = () => {
    const cart = getCart()
    const existing = cart.find((i: any) => i.product.id === product.id)
    if (existing) {
      existing.quantity += qty
    } else {
      cart.push({ product, quantity: qty })
    }
    saveCart(cart)
    window.dispatchEvent(new Event('cart-update'))
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
    toast.success(`Added ${qty} × ${product.name}`)
  }

  return (
    <div>
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-6">
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary-600 mb-4">
          <ChevronLeft className="w-4 h-4" /> Back to products
        </Link>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="aspect-square bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl flex items-center justify-center">
            <Package className="w-24 h-24 text-gray-300" />
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">{product.brand_name || product.category_name || 'General'}</p>
              <h1 className="text-2xl font-bold text-gray-900 mt-1">{product.name}</h1>
              {product.description && <p className="text-gray-500 text-sm mt-2">{product.description}</p>}
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-primary-600">{formatCurrency(price)}</span>
              {product.member_price && product.member_price < product.selling_price && (
                <span className="text-lg text-gray-400 line-through">{formatCurrency(product.selling_price)}</span>
              )}
            </div>

            <div className="flex items-center gap-2 text-sm text-gray-500">
              <span className={`inline-block w-2 h-2 rounded-full ${inStock ? 'bg-green-500' : 'bg-red-500'}`} />
              {inStock ? `In stock (${product.current_stock} available)` : 'Out of stock'}
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              {product.category_name && <div><span className="text-gray-400">Category:</span> <span className="font-medium">{product.category_name}</span></div>}
              {product.brand_name && <div><span className="text-gray-400">Brand:</span> <span className="font-medium">{product.brand_name}</span></div>}
              {product.unit_name && <div><span className="text-gray-400">Unit:</span> <span className="font-medium">{product.unit_name}</span></div>}
              {product.barcode && <div><span className="text-gray-400">Barcode:</span> <span className="font-medium">{product.barcode}</span></div>}
            </div>

            {inStock && (
              <div className="flex items-center gap-4 pt-4 border-t">
                <div className="flex items-center border rounded-xl">
                  <button onClick={() => setQty(Math.max(1, qty - 1))} className="p-2.5 hover:bg-gray-50 rounded-l-xl">
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 font-medium min-w-[3rem] text-center">{qty}</span>
                  <button onClick={() => setQty(qty + 1)} className="p-2.5 hover:bg-gray-50 rounded-r-xl">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <button onClick={addToCart}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-medium transition ${
                    added ? 'bg-green-600 text-white' : 'bg-primary-600 text-white hover:bg-primary-700'
                  }`}>
                  {added ? <><Check className="w-5 h-5" /> Added</> : <><ShoppingCart className="w-5 h-5" /> Add to Cart</>}
                </button>
              </div>
            )}

            <p className="text-xs text-gray-400 text-center">{formatCurrency(price)} × {qty} = {formatCurrency(price * qty)}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
