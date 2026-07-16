'use client'

import { useState, useEffect } from 'react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { storeAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { Percent, Copy, Check, Tag } from 'lucide-react'
import { toast } from 'sonner'

export default function VouchersPage() {
  const [coupons, setCoupons] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState<string | null>(null)

  useEffect(() => {
    storeAPI.coupons.list().then(r => {
      setCoupons(Array.isArray(r.data) ? r.data : [])
    }).catch(() => setCoupons([])).finally(() => setLoading(false))
  }, [])

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code)
    setCopied(code)
    toast.success('Coupon code copied!')
    setTimeout(() => setCopied(null), 3000)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Available Vouchers & Coupons</h1>
        <p className="text-sm text-gray-500 mb-6">Use these promo codes to save on your purchases</p>

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl border p-6 animate-pulse">
                <div className="flex gap-4">
                  <div className="w-16 h-16 bg-gray-100 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-100 rounded w-1/3" />
                    <div className="h-3 bg-gray-100 rounded w-2/3" />
                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : coupons.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Percent className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <p className="text-lg font-medium">No offers available</p>
            <p className="text-sm mt-1">Check back later for new promotions</p>
          </div>
        ) : (
          <div className="space-y-4">
            {coupons.map((coupon: any) => (
              <div key={coupon.id} className="bg-white rounded-xl border overflow-hidden hover:shadow-md transition">
                <div className="flex">
                  <div className="w-20 bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center text-white">
                    <Percent className="w-8 h-8" />
                  </div>
                  <div className="flex-1 p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-lg font-bold text-gray-900">{coupon.code}</p>
                        <p className="text-sm text-gray-500 mt-1">
                          {coupon.description || `${coupon.discount_type === 'percentage' ? coupon.discount_value + '%' : formatCurrency(coupon.discount_value)} off`}
                        </p>
                      </div>
                      <button onClick={() => copyCode(coupon.code)}
                        className="flex items-center gap-1 px-3 py-1.5 bg-green-50 text-green-700 rounded-lg text-xs font-medium hover:bg-green-100">
                        {copied === coupon.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied === coupon.code ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-500">
                      <span className="px-2 py-1 bg-gray-50 rounded">
                        {coupon.discount_type === 'percentage' ? `${coupon.discount_value}% OFF` : `${formatCurrency(coupon.discount_value)} OFF`}
                      </span>
                      {coupon.min_purchase_amount > 0 && (
                        <span className="px-2 py-1 bg-gray-50 rounded">Min: {formatCurrency(coupon.min_purchase_amount)}</span>
                      )}
                      {coupon.max_discount_amount > 0 && (
                        <span className="px-2 py-1 bg-gray-50 rounded">Max: {formatCurrency(coupon.max_discount_amount)}</span>
                      )}
                    </div>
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
