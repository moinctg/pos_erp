'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { storeAPI } from '@/lib/api'
import { formatCurrency, getMemberToken } from '@/lib/utils'
import { Heart, ShoppingCart, Trash2, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'

export default function WishlistPage() {
  const router = useRouter()
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [memberId, setMemberId] = useState<string>('')

  useEffect(() => {
    const token = getMemberToken()
    if (!token) { router.push('/login'); return }
    loadWishlist()
  }, [])

  const loadWishlist = async () => {
    try {
      const res = await storeAPI.wishlist.list()
      setItems(res.data || [])
    } catch { /* ignore */ }
    setLoading(false)
  }

  const removeItem = async (productId: string) => {
    try {
      await storeAPI.wishlist.remove(productId)
      setItems(prev => prev.filter(i => i.product_id !== productId))
      toast.success('Removed from wishlist')
    } catch { toast.error('Failed to remove') }
  }

  const addToCart = (item: any) => {
    const cart = JSON.parse(localStorage.getItem('member_cart') || '[]')
    const existing = cart.find((c: any) => c.product.id === item.product_id)
    if (existing) {
      existing.quantity += 1
    } else {
      cart.push({
        product: {
          id: item.product_id,
          name: item.product_name,
          selling_price: item.price,
          member_price: item.member_price || item.price,
          image_url: item.image_url,
        },
        quantity: 1,
      })
    }
    localStorage.setItem('member_cart', JSON.stringify(cart))
    window.dispatchEvent(new Event('cart-update'))
    toast.success('Added to cart')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        <Header />
        <div className="max-w-4xl mx-auto px-4 py-12 text-center text-gray-400">Loading...</div>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Heart className="w-6 h-6 text-red-500" /> My Wishlist
          </h1>
          <Link href="/" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Continue Shopping
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="text-center py-16">
            <Heart className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 mb-4">Your wishlist is empty</p>
            <Link href="/" className="btn-primary inline-flex items-center gap-2">
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map((item) => (
              <div key={item.id} className="bg-white rounded-xl border p-4 flex gap-4 items-center hover:shadow-md transition">
                <Link href={`/products/${item.product_id}`} className="shrink-0">
                  <div className="w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.product_name} className="w-full h-full object-cover rounded-lg" />
                    ) : (
                      <ShoppingCart className="w-8 h-8" />
                    )}
                  </div>
                </Link>
                <div className="flex-1 min-w-0">
                  <Link href={`/products/${item.product_id}`} className="font-medium text-gray-900 hover:text-blue-600 line-clamp-1">
                    {item.product_name}
                  </Link>
                  <div className="text-sm text-gray-500 mt-1">
                    {item.member_price && item.member_price < item.price ? (
                      <span className="flex items-center gap-2">
                        <span className="text-blue-600 font-semibold">{formatCurrency(item.member_price)}</span>
                        <span className="line-through text-gray-400">{formatCurrency(item.price)}</span>
                      </span>
                    ) : (
                      formatCurrency(item.price)
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <button onClick={() => addToCart(item)}
                      className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1">
                      <ShoppingCart className="w-3 h-3" /> Add to Cart
                    </button>
                    <button onClick={() => removeItem(item.product_id)}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  )
}
