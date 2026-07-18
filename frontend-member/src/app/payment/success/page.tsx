'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { CheckCircle, FileText, ShoppingBag } from 'lucide-react'
import Link from 'next/link'

function PaymentSuccessContent() {
  const searchParams = useSearchParams()
  const orderId = searchParams.get('order_id')
  const gateway = searchParams.get('gateway')

  const gatewayNames: Record<string, string> = {
    ssl_commerz: 'SSL Commerz',
    bkash: 'bKash',
    nagad: 'Nagad',
    rocket: 'Rocket',
    bangla_qr: 'Bangla QR',
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
      <Header />
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="bg-white rounded-2xl shadow-lg p-8 border border-green-100">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment Successful!</h1>
          <p className="text-gray-500 mb-2">Your payment has been confirmed.</p>
          {gateway && (
            <p className="text-sm text-gray-400 mb-6">
              Paid via {gatewayNames[gateway] || gateway}
            </p>
          )}

          <div className="bg-gray-50 rounded-xl p-4 mb-6 text-left">
            <div className="text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Order ID</span>
                <span className="font-mono text-gray-900">{orderId || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Status</span>
                <span className="text-green-600 font-medium">Paid</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {orderId && (
              <Link href={`/orders/${orderId}/invoice`}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 transition">
                <FileText className="w-4 h-4" /> View Invoice
              </Link>
            )}
            <Link href="/orders"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition">
              <ShoppingBag className="w-4 h-4" /> My Orders
            </Link>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <PaymentSuccessContent />
    </Suspense>
  )
}
