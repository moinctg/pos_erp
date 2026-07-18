'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { XCircle, RefreshCw, ShoppingCart } from 'lucide-react'
import Link from 'next/link'

function PaymentFailContent() {
  const searchParams = useSearchParams()
  const orderId = searchParams.get('order_id')

  return (
    <div className="min-h-screen bg-gradient-to-b from-red-50 to-white">
      <Header />
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="bg-white rounded-2xl shadow-lg p-8 border border-red-100">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-12 h-12 text-red-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment Failed</h1>
          <p className="text-gray-500 mb-8">Your payment could not be processed. Please try again.</p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {orderId && (
              <Link href={`/checkout?retry=${orderId}`}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition">
                <RefreshCw className="w-4 h-4" /> Retry Payment
              </Link>
            )}
            <Link href="/cart"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition">
              <ShoppingCart className="w-4 h-4" /> Back to Cart
            </Link>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}

export default function PaymentFailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <PaymentFailContent />
    </Suspense>
  )
}
