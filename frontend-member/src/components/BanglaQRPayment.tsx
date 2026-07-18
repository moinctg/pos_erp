'use client'

import { useState, useEffect, useCallback } from 'react'
import { storeAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { QRCodeSVG } from 'qrcode.react'
import { CheckCircle, XCircle, Clock, Smartphone, RefreshCw, Shield, ArrowLeft, Zap, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'

interface BanglaQRPaymentProps {
  orderId: string
  amount: number
  onSuccess: (trxId: string) => void
  onFailed: () => void
  onCancel: () => void
}

type PaymentStatus = 'initiated' | 'pending' | 'success' | 'failed' | 'cancelled' | 'timeout'

const MOBILE_APPS = [
  { name: 'bKash', color: '#E2136E', icon: '📱', desc: 'বিকাশ' },
  { name: 'Nagad', color: '#F6921E', icon: '💳', desc: 'নগদ' },
  { name: 'Rocket', color: '#D52D1E', icon: '🚀', desc: 'রকেট' },
  { name: 'Upay', color: '#00AEEF', icon: '📲', desc: 'উপায়' },
  { name: 'CellFin', color: '#1B5E20', icon: '🏦', desc: 'সেলফিন' },
  { name: 'DBBL', color: '#E42529', icon: '🏧', desc: 'ডাচ-বাংলা' },
]

export default function BanglaQRPayment({ orderId, amount, onSuccess, onFailed, onCancel }: BanglaQRPaymentProps) {
  const [status, setStatus] = useState<PaymentStatus>('initiated')
  const [transactionId, setTransactionId] = useState('')
  const [paymentUrl, setPaymentUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [pollCount, setPollCount] = useState(0)
  const [selectedApp, setSelectedApp] = useState<string | null>(null)
  const [showInstructions, setShowInstructions] = useState(false)

  const initiatePayment = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const res = await storeAPI.payments.banglaQR.initiate(orderId)
      const data = res.data
      setTransactionId(data.transaction_id)
      setPaymentUrl(data.gateway_page_url || '')
      setStatus('pending')
      setLoading(false)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Bangla QR পেমেন্ট শুরু করতে ব্যর্থ')
      setLoading(false)
      setStatus('failed')
    }
  }, [orderId])

  const pollStatus = useCallback(async () => {
    if (!transactionId || status === 'success' || status === 'failed' || status === 'cancelled' || status === 'timeout') return
    try {
      const res = await storeAPI.payments.banglaQR.status(transactionId)
      const data = res.data
      if (data.status === 'SUCCESS') {
        setStatus('success')
        toast.success('পেমেন্ট সফল হয়েছে!')
        onSuccess(transactionId)
      } else if (data.status === 'FAILED') {
        setStatus('failed')
        setError(data.error_message || 'পেমেন্ট ব্যর্থ হয়েছে')
        toast.error('পেমেন্ট ব্যর্থ')
        onFailed()
      } else if (data.status === 'CANCELLED') {
        setStatus('cancelled')
        toast.error('পেমেন্ট বাতিল করা হয়েছে')
        onCancel()
      }
    } catch { /* continue polling */ }
    setPollCount(prev => prev + 1)
  }, [transactionId, status, onSuccess, onFailed, onCancel])

  useEffect(() => { initiatePayment() }, [initiatePayment])

  useEffect(() => {
    if (status !== 'pending' || !transactionId) return
    const interval = setInterval(pollStatus, 4000)
    if (pollCount > 225) {
      setStatus('timeout')
      toast.error('পেমেন্ট সময় শেষ')
      onCancel()
      clearInterval(interval)
    }
    return () => clearInterval(interval)
  }, [status, transactionId, pollStatus, pollCount, onCancel])

  // Loading State
  if (loading && status === 'initiated') {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
        <div className="relative inline-flex items-center justify-center mb-6">
          <div className="animate-spin w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full" />
          <Smartphone className="w-6 h-6 text-primary-600 absolute" />
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">Bangla QR তৈরি হচ্ছে...</h3>
        <p className="text-sm text-gray-500">অনুগ্রহ করে অপেক্ষা করুন</p>
      </div>
    )
  }

  // Success State
  if (status === 'success') {
    return (
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-8 text-center text-white">
          <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce-in">
            <CheckCircle className="w-12 h-12" />
          </div>
          <h3 className="text-2xl font-bold mb-1">পেমেন্ট সফল!</h3>
          <p className="text-green-100 text-sm">আপনার পেমেন্ট সম্পন্ন হয়েছে</p>
        </div>
        <div className="p-6">
          <div className="bg-green-50 rounded-xl p-4 text-center mb-4">
            <p className="text-sm text-green-600 font-medium">পেমেন্ট পরিমাণ</p>
            <p className="text-2xl font-bold text-green-700">{formatCurrency(amount)}</p>
          </div>
          <div className="text-center text-xs text-gray-400 space-y-1">
            <p>অর্ডার আইডি: <span className="font-mono text-gray-600">{orderId}</span></p>
            <p>লেনদেন আইডি: <span className="font-mono text-gray-600">{transactionId}</span></p>
          </div>
        </div>
      </div>
    )
  }

  // Failed State
  if (status === 'failed') {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-shake">
          <XCircle className="w-12 h-12 text-red-500" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">পেমেন্ট ব্যর্থ</h3>
        <p className="text-gray-500 mb-2 text-sm">{error || 'কিছু ভুল হয়েছে। আবার চেষ্টা করুন।'}</p>
        {transactionId && (
          <p className="text-xs text-gray-400 mb-4">লেনদেন: {transactionId}</p>
        )}
        <button onClick={() => { setStatus('initiated'); initiatePayment() }}
          className="px-8 py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-all duration-300 hover:shadow-lg">
          আবার চেষ্টা করুন
        </button>
      </div>
    )
  }

  // Cancelled / Timeout State
  if (status === 'cancelled' || status === 'timeout') {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
        <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-12 h-12 text-yellow-500" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">
          {status === 'timeout' ? 'সময় শেষ' : 'পেমেন্ট বাতিল'}
        </h3>
        <p className="text-gray-500 mb-6 text-sm">
          {status === 'timeout'
            ? 'পেমেন্টের সময় শেষ হয়ে গেছে। আবার চেষ্টা করুন।'
            : 'পেমেন্ট বাতিল করা হয়েছে।'}
        </p>
        <div className="flex gap-3 justify-center">
          <button onClick={onCancel}
            className="px-6 py-2.5 border border-gray-300 text-gray-600 rounded-xl font-medium hover:bg-gray-50 transition">
            <ArrowLeft className="w-4 h-4 inline mr-1" /> ফিরে যান
          </button>
          <button onClick={() => { setStatus('initiated'); initiatePayment() }}
            className="px-6 py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-all duration-300">
            <RefreshCw className="w-4 h-4 inline mr-1" /> আবার চেষ্টা করুন
          </button>
        </div>
      </div>
    )
  }

  // Pending - Main QR Payment UI
  return (
    <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-600 via-primary-500 to-secondary-500 p-6 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-10" />
        <div className="relative">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <h3 className="text-xl font-bold">Bangla QR পেমেন্ট</h3>
          </div>
          <p className="text-white/80 text-sm">যেকোনো মোবাইল ব্যাংকিং অ্যাপ দিয়ে স্ক্যান করুন</p>
        </div>
      </div>

      <div className="p-5 md:p-6">
        {/* Amount Display */}
        <div className="bg-gradient-to-r from-primary-50 to-secondary-50 rounded-xl p-4 mb-5 text-center border border-primary-100">
          <p className="text-xs text-gray-500 mb-1">পেমেন্ট পরিমাণ</p>
          <p className="text-3xl font-bold text-primary-700">{formatCurrency(amount)}</p>
        </div>

        {/* QR Code / Payment Link */}
        <div className="text-center mb-5">
          {paymentUrl ? (
            <div className="bg-gray-50 rounded-xl p-5 inline-block border">
              <p className="text-sm text-gray-600 mb-3 font-medium">SSLCommerz পেমেন্ট পেজে QR কোড স্ক্যান করুন</p>
              <div className="mb-3">
                <div className="bg-white p-3 rounded-lg border inline-block">
                  <QRCodeSVG
                    value={paymentUrl}
                    size={180}
                    level="H"
                    includeMargin={true}
                    imageSettings={{
                      src: '/logo.png',
                      height: 30,
                      width: 30,
                      excavate: true,
                    }}
                  />
                </div>
              </div>
              <a
                href={paymentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-all duration-300 hover:shadow-lg"
              >
                <Smartphone className="w-5 h-5" />
                পেমেন্ট পেজ খুলুন
              </a>
            </div>
          ) : (
            <div className="bg-gray-50 rounded-xl p-5 inline-block border">
              <div className="bg-white p-3 rounded-lg border inline-block">
                <QRCodeSVG
                  value={`banglaqr://pay?txn=${transactionId}&amt=${amount}&ref=${orderId}`}
                  size={180}
                  level="H"
                  includeMargin={true}
                  imageSettings={{
                    src: '/logo.png',
                    height: 30,
                    width: 30,
                    excavate: true,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Transaction Info */}
        <div className="flex items-center justify-between text-xs text-gray-500 bg-gray-50 rounded-lg px-4 py-2 mb-4">
          <span>লেনদেন আইডি:</span>
          <span className="font-mono text-gray-700 bg-white px-2 py-0.5 rounded">{transactionId}</span>
        </div>

        {/* How to Pay - Collapsible Instructions */}
        <div className="mb-4">
          <button
            onClick={() => setShowInstructions(!showInstructions)}
            className="w-full flex items-center justify-between px-4 py-3 bg-blue-50 rounded-xl text-sm text-blue-700 font-medium hover:bg-blue-100 transition"
          >
            <span className="flex items-center gap-2">
              <Zap className="w-4 h-4" />
              কিভাবে পেমেন্ট করবেন?
            </span>
            <span className={`transition-transform ${showInstructions ? 'rotate-180' : ''}`}>▼</span>
          </button>
          {showInstructions && (
            <div className="mt-2 px-4 py-3 bg-gray-50 rounded-xl text-sm text-gray-600 space-y-2 animate-fade-in-down">
              <p className="font-medium text-gray-800">ধাপে ধাপে নির্দেশনা:</p>
              <ol className="list-decimal list-inside space-y-1 text-xs">
                <li>উপরের QR কোড বা &quot;পেমেন্ট পেজ খুলুন&quot; বাটনে ক্লিক করুন</li>
                <li>আপনার পছন্দের মোবাইল ব্যাংকিং অ্যাপ (bKash, Nagad, Rocket) খুলুন</li>
                <li>QR কোড স্ক্যান করুন অথবা ম্যানুয়ালি পেমেন্ট করুন</li>
                <li>পেমেন্ট কনফার্ম করুন</li>
                <li>স্বয়ংক্রিয়ভাবে পেমেন্ট যাচাই হবে</li>
              </ol>
            </div>
          )}
        </div>

        {/* Supported Apps */}
        <div className="mb-4">
          <p className="text-xs text-gray-500 mb-2 font-medium text-center">সমর্থিত অ্যাপসমূহ:</p>
          <div className="grid grid-cols-3 gap-2">
            {MOBILE_APPS.map(app => (
              <button
                key={app.name}
                onClick={() => setSelectedApp(selectedApp === app.name ? null : app.name)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium transition-all duration-200 ${
                  selectedApp === app.name
                    ? 'border-2 shadow-md'
                    : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
                }`}
                style={{
                  borderColor: selectedApp === app.name ? app.color : undefined,
                  backgroundColor: selectedApp === app.name ? `${app.color}10` : undefined,
                }}
              >
                <span className="text-lg">{app.icon}</span>
                <div className="text-left">
                  <p className="font-semibold" style={{ color: app.color }}>{app.name}</p>
                  <p className="text-[9px] text-gray-400">{app.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Polling Status */}
        <div className="flex items-center justify-center gap-3 text-sm text-gray-500 mb-4 p-3 bg-gray-50 rounded-xl">
          <div className="relative">
            <RefreshCw className="w-5 h-5 animate-spin text-primary-500" />
          </div>
          <div>
            <p className="font-medium">পেমেন্টের জন্য অপেক্ষা করছি...</p>
            <p className="text-[10px] text-gray-400">{pollCount * 4} সেকেন্ড অতিবাহিত</p>
          </div>
        </div>

        {/* Security Badge */}
        <div className="flex items-center justify-center gap-2 text-xs text-gray-400 mb-4">
          <Shield className="w-3.5 h-3.5 text-green-500" />
          <span>SSLCommerz দ্বারা সুরক্ষিত ও এনক্রিপ্টেড</span>
        </div>

        {/* Cancel Button */}
        <button
          onClick={onCancel}
          className="w-full py-2.5 text-gray-500 hover:text-gray-700 text-sm font-medium border border-gray-200 rounded-xl hover:bg-gray-50 transition"
        >
          <ArrowLeft className="w-4 h-4 inline mr-1" /> পেমেন্ট বাতিল করুন
        </button>
      </div>
    </div>
  )
}
