'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plus, Package, Heart, Eye, Star, ShoppingCart, Check } from 'lucide-react'
import { formatCurrency, getCart, saveCart, getMemberToken } from '@/lib/utils'
import { storeAPI } from '@/lib/api'
import type { Product } from '@/lib/api'
import { toast } from 'sonner'

export default function ProductCard({ product }: { product: Product }) {
  const price = product.member_price || product.selling_price
  const inStock = (product.current_stock ?? 0) > 0
  const [wished, setWished] = useState(false)
  const [addedToCart, setAddedToCart] = useState(false)
  const [isHovered, setIsHovered] = useState(false)

  const discount = product.member_price && product.member_price < product.selling_price
    ? Math.round((1 - product.member_price / product.selling_price) * 100)
    : 0

  const addToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    if (!inStock) return
    const cart = getCart()
    const existing = cart.find((i: any) => i.product.id === product.id)
    if (existing) {
      existing.quantity += 1
    } else {
      cart.push({ product, quantity: 1 })
    }
    saveCart(cart)
    window.dispatchEvent(new Event('cart-update'))
    setAddedToCart(true)
    toast.success(`${product.name} কার্টে যোগ হয়েছে!`)
    setTimeout(() => setAddedToCart(false), 2000)
  }

  const toggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault()
    const token = getMemberToken()
    if (!token) { toast.error('প্রথমে লগইন করুন'); return }
    try {
      if (wished) {
        await storeAPI.wishlist.remove(product.id)
        setWished(false)
      } else {
        await storeAPI.wishlist.add(product.id)
        setWished(true)
        toast.success('ইচ্ছে তালিকায় যোগ হয়েছে!')
      }
    } catch { toast.error('ব্যর্থ হয়েছে') }
  }

  return (
    <div
      className="bg-white rounded-xl shadow-sm border hover:shadow-xl transition-all duration-300 group relative overflow-hidden card-hover"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Discount Badge */}
      {discount > 0 && (
        <div className="absolute top-2 left-2 z-10 bg-red-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-lg animate-bounce-in">
          -{discount}%
        </div>
      )}

      {/* Wishlist Button */}
      <button
        onClick={toggleWishlist}
        className={`absolute top-2 right-2 z-10 p-2 rounded-full transition-all duration-300 ${
          wished
            ? 'text-red-500 bg-red-50 shadow-md scale-110'
            : 'text-gray-300 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100'
        }`}
      >
        <Heart className={`w-4 h-4 ${wished ? 'fill-current' : ''}`} />
      </button>

      {/* Image */}
      <Link href={`/products/${product.id}`} className="block p-4 pb-0">
        <div className="aspect-square bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg flex items-center justify-center mb-3 overflow-hidden relative">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="w-full h-full object-cover rounded-lg transition-transform duration-500 group-hover:scale-110"
            />
          ) : (
            <Package className="w-12 h-12 text-gray-300 group-hover:text-primary-400 transition-all duration-300 group-hover:scale-110" />
          )}

          {/* Quick View Overlay */}
          <div className={`absolute inset-0 bg-black/20 flex items-center justify-center transition-opacity duration-300 ${isHovered ? 'opacity-100' : 'opacity-0'}`}>
            <span className="flex items-center gap-1 px-3 py-1.5 bg-white/90 backdrop-blur-sm rounded-full text-xs font-medium text-gray-700 shadow-lg">
              <Eye className="w-3.5 h-3.5" /> দ্রুত দেখুন
            </span>
          </div>
        </div>

        {/* Brand / Category */}
        <p className="text-[10px] text-gray-400 uppercase tracking-wide truncate mt-2">
          {product.brand_name || product.category_name || 'General'}
        </p>

        {/* Name */}
        <h3 className="font-medium text-gray-900 truncate mt-0.5 group-hover:text-primary-600 transition-colors">
          {product.name}
        </h3>

        {/* Rating Stars */}
        {(product.average_rating ?? 0) > 0 && (
          <div className="flex items-center gap-1 mt-0.5">
            <div className="flex">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-3 h-3 ${
                    star <= Math.round(product.average_rating || 0)
                      ? 'text-yellow-400 fill-yellow-400'
                      : 'text-gray-200'
                  }`}
                />
              ))}
            </div>
            <span className="text-[10px] text-gray-400">
              ({product.review_count || 0})
            </span>
          </div>
        )}

        {/* Unit */}
        <p className="text-[10px] text-gray-400 truncate mt-1">{product.unit_name || 'Piece'}</p>
      </Link>

      {/* Price + Add to Cart */}
      <div className="px-4 pb-4 flex items-end justify-between">
        <div>
          <p className="text-lg font-bold text-primary-600 leading-tight">{formatCurrency(price)}</p>
          {discount > 0 && (
            <p className="text-xs text-gray-400 line-through">{formatCurrency(product.selling_price)}</p>
          )}
        </div>

        <button
          onClick={addToCart}
          disabled={!inStock}
          className={`p-2.5 rounded-xl transition-all duration-300 ${
            addedToCart
              ? 'bg-green-500 text-white scale-110'
              : inStock
                ? 'bg-primary-600 text-white hover:bg-primary-700 hover:shadow-lg hover:scale-105 active:scale-95'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          {addedToCart ? (
            <Check className="w-5 h-5 animate-bounce-in" />
          ) : (
            <Plus className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Out of Stock Overlay */}
      {!inStock && (
        <div className="absolute inset-0 bg-white/60 flex items-center justify-center rounded-xl">
          <span className="px-3 py-1.5 bg-gray-800 text-white text-xs font-bold rounded-lg rotate-[-5deg]">
            স্টক শেষ
          </span>
        </div>
      )}
    </div>
  )
}
