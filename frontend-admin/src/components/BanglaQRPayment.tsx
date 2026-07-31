'use client'

import { useState, useEffect, useCallback } from 'react'
import { paymentsAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { QRCodeSVG } from 'qrcode.react'
import { CheckCircle, XCircle, Smartphone, RefreshCw, FlaskConical } from 'lucide-react'
import { toast } from 'sonner'

interface BanglaQRPaymentProps {
  orderId: string
  amount: number
  onSuccess: (trxId: string) => void
  onFailed: () => void
  onCancel: () => void
}

type PaymentStatus = 'initiated' | 'pending' | 'success' | 'failed' | 'cancelled'

export default function BanglaQRPayment({ orderId, amount, onSuccess, onFailed, onCancel }: BanglaQRPaymentProps) {
  const [status, setStatus] = useState<PaymentStatus>('initiated')
  const [transactionId, setTransactionId] = useState('')
  const [paymentUrl, setPaymentUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [simulating, setSimulating] = useState(false)
  const [error, setError] = useState('')
  const [pollCount, setPollCount] = useState(0)

  const APPS = [
    { name: 'bKash', color: '#E2136E', icon: '📱' },
    { name: 'Nagad', color: '#F6921E', icon: '📱' },
    { name: 'Rocket', color: '#D52D1E', icon: '🚀' },
    { name: 'Upay', color: '#00AEEF', icon: '📱' },
    { name: 'CellFin', color: '#1B5E20', icon: '🏦' },
    { name: 'Bank Apps', color: '#1565C0', icon: '🏦' },
  ]

  const initiatePayment = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const res = await paymentsAPI.banglaQR.initiate(orderId)
      const data = res.data
      setTransactionId(data.transaction_id)
      setPaymentUrl(data.gateway_page_url || '')
      setStatus('pending')
      setLoading(false)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to initiate Bangla QR payment')
      setLoading(false)
      setStatus('failed')
    }
  }, [orderId])

  const pollStatus = useCallback(async () => {
    if (!transactionId || status === 'success' || status === 'failed' || status === 'cancelled') return
    
    try {
      const res = await paymentsAPI.banglaQR.status(transactionId)
      const data = res.data
      
      if (data.status === 'SUCCESS') {
        setStatus('success')
        toast.success('Payment received!')
        onSuccess(transactionId)
      } else if (data.status === 'FAILED') {
        setStatus('failed')
        setError(data.error_message || 'Payment failed')
        toast.error('Payment failed')
        onFailed()
      } else if (data.status === 'CANCELLED') {
        setStatus('cancelled')
        toast.error('Payment was cancelled')
        onCancel()
      }
    } catch {
      // Silently continue polling on error
    }
    setPollCount(prev => prev + 1)
  }, [transactionId, status, onSuccess, onFailed, onCancel])

  const simulateSuccess = async () => {
    if (!orderId || simulating) return
    setSimulating(true)
    try {
      const res = await paymentsAPI.fakeSimulate(orderId, 'bangla_qr')
      if (res.data.status === 'SUCCESS') {
        setStatus('success')
        toast.success('Test payment simulated successfully!')
        onSuccess(transactionId || res.data.transaction_id)
      } else {
        toast.error('Simulation failed')
      }
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Simulation failed')
    } finally {
      setSimulating(false)
    }
  }

  useEffect(() => {
    initiatePayment()
  }, [initiatePayment])

  // Poll every 4 seconds
  useEffect(() => {
    if (status !== 'pending' || !transactionId) return
    
    const interval = setInterval(() => {
      pollStatus()
    }, 4000)

    // Auto-cancel after 15 minutes
    if (pollCount > 225) {
      setStatus('cancelled')
      toast.error('Payment timed out')
      onCancel()
      clearInterval(interval)
    }

    return () => clearInterval(interval)
  }, [status, transactionId, pollStatus, pollCount, onCancel])

  if (loading && status === 'initiated') {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
        <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-gray-500">Generating Bangla QR code...</p>
      </div>
    )
  }

  if (status === 'success') {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-12 h-12 text-green-500" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Payment Received!</h3>
        <p className="text-gray-500 mb-4">Bangla QR payment confirmed.</p>
        <p className="text-sm text-gray-400">Transaction: {transactionId}</p>
      </div>
    )
  }

  if (status === 'failed') {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <XCircle className="w-12 h-12 text-red-500" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Payment Failed</h3>
        <p className="text-gray-500 mb-4">{error || 'Something went wrong.'}</p>
        <button onClick={initiatePayment}
          className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition">
          Try Again
        </button>
      </div>
    )
  }

  if (status === 'cancelled') {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
        <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <XCircle className="w-12 h-12 text-yellow-500" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Payment Cancelled</h3>
        <p className="text-gray-500 mb-4">Payment was cancelled or timed out.</p>
        <button onClick={initiatePayment}
          className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition">
          Try Again
        </button>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      <div className="bg-gradient-to-r from-green-600 to-blue-600 p-6 text-white text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Smartphone className="w-6 h-6" />
          <h3 className="text-xl font-bold">Bangla QR Payment</h3>
        </div>
        <p className="text-green-100 text-sm">Customer: scan with any banking app</p>
      </div>

      <div className="p-6 text-center">
        {paymentUrl ? (
          <div className="mb-6">
            <div className="bg-gray-50 rounded-xl p-4 mb-4 inline-block">
              <p className="text-sm text-gray-500 mb-3">Open payment page to scan QR</p>
              <a href={paymentUrl} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition">
                <Smartphone className="w-5 h-5" />
                Open Payment Page
              </a>
            </div>
          </div>
        ) : (
          <div className="mb-6">
            <div className="bg-gray-50 rounded-xl p-6 inline-block">
              <QRCodeSVG value={`banglaqr://pay?txn=${transactionId}&amt=${amount}&ref=${orderId}`} size={200} level="H" includeMargin={true} />
            </div>
          </div>
        )}

        <div className="bg-blue-50 rounded-xl p-4 mb-4">
          <p className="text-sm text-gray-500">Amount</p>
          <p className="text-3xl font-bold text-blue-600">{formatCurrency(amount)}</p>
        </div>

        <div className="text-sm text-gray-400 mb-4">
          TXN: <span className="font-mono">{transactionId}</span>
        </div>

        <div className="flex items-center justify-center gap-2 text-sm text-gray-500 mb-6">
          <div className="animate-spin"><RefreshCw className="w-4 h-4" /></div>
          <span>Waiting for payment... ({pollCount * 4}s)</span>
        </div>

        <div className="border-t pt-4">
          <p className="text-xs text-gray-400 mb-3">Testing mode — simulate a successful payment</p>
          <button onClick={simulateSuccess} disabled={simulating}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 transition disabled:opacity-50">
            <FlaskConical className="w-5 h-5" />
            {simulating ? 'Simulating...' : 'Simulate Success (Test)'}
          </button>
        </div>

        <div className="border-t pt-4">
          <p className="text-xs text-gray-400 mb-3">Supported Apps:</p>
          <div className="flex flex-wrap justify-center gap-2">
            {APPS.map(app => (
              <span key={app.name} className="px-3 py-1.5 rounded-full text-xs font-medium text-white"
                style={{ backgroundColor: app.color }}>
                {app.icon} {app.name}
              </span>
            ))}
          </div>
        </div>

        <button onClick={onCancel} className="mt-6 px-6 py-2 text-gray-500 hover:text-gray-700 text-sm">
          Cancel
        </button>
      </div>
    </div>
  )
}
