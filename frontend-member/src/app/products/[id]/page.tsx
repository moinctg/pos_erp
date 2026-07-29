'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SEOHead from '@/components/SEOHead'
import { storeAPI } from '@/lib/api'
import { formatCurrency, getCart, saveCart, getMemberToken, getMemberData } from '@/lib/utils'
import { ShoppingCart, Heart, Star, ChevronLeft, ChevronRight, Package, Minus, Plus, Truck, Shield, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

export default function ProductDetailPage() {
  const { id } = useParams()
  const router = useRouter()
  const [product, setProduct] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [inWishlist, setInWishlist] = useState(false)
  const [reviews, setReviews] = useState<any[]>([])
  const [reviewStats, setReviewStats] = useState({ total_reviews: 0, average_rating: 0 })
  const [relatedProducts, setRelatedProducts] = useState<any[]>([])
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' })
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [submittingReview, setSubmittingReview] = useState(false)

  useEffect(() => { loadProduct() }, [id])

  const loadProduct = async () => {
    try {
      const [prodRes, relRes] = await Promise.all([
        storeAPI.products.get(id as string),
        storeAPI.products.related(id as string).catch(() => ({ data: { related_products: [] } })),
      ])
      setProduct(prodRes.data)
      setRelatedProducts(relRes.data?.related_products || [])

      storeAPI.reviews.productReviews(id as string).then(r => {
        setReviews(r.data.reviews || [])
        setReviewStats({ total_reviews: r.data.total_reviews || 0, average_rating: r.data.average_rating || 0 })
      }).catch(() => {})

      const token = getMemberToken()
      if (token) {
        storeAPI.wishlist.list().then(r => {
          setInWishlist(r.data?.some((w: any) => w.product_id === id) ?? false)
        }).catch(() => {})
      }
    } catch { router.push('/') }
    setLoading(false)
  }

  const toggleWishlist = async () => {
    const token = getMemberToken()
    if (!token) { router.push('/login'); return }
    try {
      if (inWishlist) {
        await storeAPI.wishlist.remove(id as string)
        setInWishlist(false)
        toast.success('Removed from wishlist')
      } else {
        await storeAPI.wishlist.add(id as string)
        setInWishlist(true)
        toast.success('Added to wishlist')
      }
    } catch { toast.error('Failed to update wishlist') }
  }

  const addToCart = () => {
    const cart = getCart()
    const existing = cart.find((c: any) => c.product.id === product.id)
    if (existing) {
      existing.quantity += quantity
    } else {
      cart.push({ product, quantity })
    }
    saveCart(cart)
    window.dispatchEvent(new Event('cart-update'))
    toast.success(`${product.name} added to cart`)
  }

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault()
    const token = getMemberToken()
    if (!token) { router.push('/login'); return }
    setSubmittingReview(true)
    try {
      await storeAPI.reviews.create(id as string, reviewForm.rating, reviewForm.title, reviewForm.comment)
      toast.success('Review submitted for moderation')
      setShowReviewForm(false)
      setReviewForm({ rating: 5, title: '', comment: '' })
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to submit review')
    }
    setSubmittingReview(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        <Header />
        <div className="max-w-5xl mx-auto px-4 py-12">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-1/3" />
            <div className="h-64 bg-gray-200 rounded" />
          </div>
        </div>
        <Footer />
      </div>
    ) }

  if (!product) return null

  const price = product.member_price || product.selling_price

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <SEOHead
        title={product.name}
        description={product.description || `${product.name} - ${formatCurrency(price)} মূল্যে বারাকাহ ক্লাউড মার্ট থেকে কিনুন।`}
        image={product.image_url}
        type="product"
        product={{
          name: product.name,
          description: product.description,
          image: product.image_url,
          price: price,
          currency: 'BDT',
          availability: (product.current_stock ?? 0) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          rating: reviewStats.average_rating || undefined,
          reviewCount: reviewStats.total_reviews || undefined,
          brand: product.brand_name || undefined,
          sku: product.sku || undefined,
        }}
        breadcrumb={[
          { name: 'হোম', url: '/' },
          { name: product.category_name || 'প্রোডাক্ট', url: `/products?cat=${product.category_id}` },
          { name: product.name, url: `/products/${product.id}` },
        ]}
      />
      <Header />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <nav className="text-sm text-gray-500 mb-6 flex items-center gap-2">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <span>/</span>
          {product.category_name && <><Link href="/" className="hover:text-blue-600">{product.category_name}</Link><span>/</span></>}
          <span className="text-gray-900">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
          <div className="bg-white rounded-2xl border p-8 flex items-center justify-center min-h-[300px]">
            {product.image_url ? (
              <img src={product.image_url} alt={product.name} className="max-w-full max-h-80 object-contain" />
            ) : (
              <Package className="w-24 h-24 text-gray-300" />
            )}
          </div>

          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                {product.brand_name && <p className="text-xs text-gray-500 uppercase tracking-wide">{product.brand_name}</p>}
                <h1 className="text-2xl font-bold text-gray-900 mt-1">{product.name}</h1>
              </div>
              <button onClick={toggleWishlist} className={`p-2 rounded-full transition ${inWishlist ? 'text-red-500 bg-red-50' : 'text-gray-400 hover:text-red-500 hover:bg-red-50'}`}>
                <Heart className={`w-6 h-6 ${inWishlist ? 'fill-current' : ''}`} />
              </button>
            </div>

            {reviewStats.total_reviews > 0 && (
              <div className="flex items-center gap-2 mt-2">
                <div className="flex">
                  {[1,2,3,4,5].map(s => (
                    <Star key={s} className={`w-4 h-4 ${s <= Math.round(reviewStats.average_rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
                  ))}
                </div>
                <span className="text-sm text-gray-500">{reviewStats.average_rating.toFixed(1)} ({reviewStats.total_reviews})</span>
              </div>
            )}

            <div className="mt-4">
              {product.member_price && product.member_price < product.selling_price ? (
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-blue-600">{formatCurrency(product.member_price)}</span>
                  <span className="text-lg text-gray-400 line-through">{formatCurrency(product.selling_price)}</span>
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                    Save {formatCurrency(product.selling_price - product.member_price)}
                  </span>
                </div>
              ) : (
                <span className="text-3xl font-bold text-gray-900">{formatCurrency(product.selling_price)}</span>
              )}
            </div>

            <p className="text-sm text-gray-600 mt-4">{product.description}</p>

            <div className="flex items-center gap-4 mt-6">
              <div className="flex items-center border rounded-lg">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="p-2 hover:bg-gray-100"><Minus className="w-4 h-4" /></button>
                <span className="px-4 py-2 text-sm font-medium min-w-[40px] text-center">{quantity}</span>
                <button onClick={() => setQuantity(quantity + 1)} className="p-2 hover:bg-gray-100"><Plus className="w-4 h-4" /></button>
              </div>
              <button onClick={addToCart} className="btn-primary flex items-center gap-2 px-6">
                <ShoppingCart className="w-4 h-4" /> Add to Cart
              </button>
              <button
                onClick={() => {
                  addToCart()
                  router.push('/checkout')
                }}
                className="px-6 py-2.5 bg-orange-500 text-white rounded-xl font-medium text-sm hover:bg-orange-600 transition flex items-center gap-2"
              >
                <ShoppingCart className="w-4 h-4" /> Buy Now
              </button>
            </div>

            <div className="text-sm text-right mt-1 text-gray-400 font-medium">
              Total: {formatCurrency(price * quantity)}
            </div>

            <div className="grid grid-cols-3 gap-3 mt-6 text-xs text-gray-500">
              <div className="flex items-center gap-1.5"><Truck className="w-4 h-4" /> Free delivery over ৳1,000</div>
              <div className="flex items-center gap-1.5"><Shield className="w-4 h-4" /> Member prices</div>
              <div className="flex items-center gap-1.5"><RefreshCw className="w-4 h-4" /> Easy returns</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          <div className="bg-white rounded-xl border p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2"><Star className="w-5 h-5 text-yellow-500" /> Reviews ({reviewStats.total_reviews})</h2>
              <button onClick={() => setShowReviewForm(!showReviewForm)}
                className="text-sm text-blue-600 hover:underline">
                {showReviewForm ? 'Cancel' : 'Write a Review'}
              </button>
            </div>

            {showReviewForm && (
              <form onSubmit={submitReview} className="mb-6 p-4 bg-gray-50 rounded-xl space-y-3">
                <div>
                  <label className="text-sm text-gray-600 block mb-1">Rating</label>
                  <div className="flex gap-1">
                    {[1,2,3,4,5].map(s => (
                      <button key={s} type="button" onClick={() => setReviewForm({...reviewForm, rating: s})}>
                        <Star className={`w-6 h-6 ${s <= reviewForm.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <input type="text" value={reviewForm.title} onChange={e => setReviewForm({...reviewForm, title: e.target.value})}
                  placeholder="Review title (optional)" className="input-field w-full" />
                <textarea value={reviewForm.comment} onChange={e => setReviewForm({...reviewForm, comment: e.target.value})}
                  placeholder="Write your review..." className="input-field w-full min-h-[80px]" />
                <button type="submit" disabled={submittingReview} className="btn-primary text-sm">
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            )}

            {reviews.length === 0 ? (
              <p className="text-gray-400 text-sm">No reviews yet</p>
            ) : (
              <div className="space-y-4 max-h-80 overflow-y-auto">
                {reviews.map((r: any) => (
                  <div key={r.id} className="border-b pb-3 last:border-0">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center text-xs font-medium text-blue-700">
                        {r.reviewer_name?.charAt(0) || 'U'}
                      </div>
                      <span className="text-sm font-medium">{r.reviewer_name}</span>
                      <div className="flex ml-auto">
                        {[1,2,3,4,5].map(s => (
                          <Star key={s} className={`w-3 h-3 ${s <= r.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
                        ))}
                      </div>
                    </div>
                    {r.title && <p className="text-sm font-medium mt-1">{r.title}</p>}
                    {r.comment && <p className="text-xs text-gray-600 mt-0.5">{r.comment}</p>}
                    <p className="text-xs text-gray-400 mt-1">{new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {relatedProducts.length > 0 && (
            <div className="bg-white rounded-xl border p-6">
              <h2 className="text-lg font-semibold mb-4">Related Products</h2>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {relatedProducts.map((rp: any) => (
                  <Link key={rp.id} href={`/products/${rp.id}`}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition">
                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400 shrink-0">
                      {rp.image_url ? <img src={rp.image_url} alt={rp.name} className="w-full h-full object-cover rounded-lg" /> : <Package className="w-6 h-6" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 line-clamp-1">{rp.name}</p>
                      <p className="text-xs text-blue-600 font-medium">
                        {rp.member_price ? formatCurrency(rp.member_price) : formatCurrency(rp.price)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  )
}
