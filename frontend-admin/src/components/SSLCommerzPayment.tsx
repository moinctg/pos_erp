'use client'

import { useState, useCallback, useEffect } from 'react'
import { paymentsAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { CheckCircle, XCircle, ExternalLink, FlaskConical, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

interface SSLCommerzPaymentProps {
  orderId: string
  amount: number
  onSuccess: () => void
  onFailed: () => void
  onCancel: () => void
}

type PaymentStatus = 'initiated' | 'pending' | 'success' | 'failed' | 'cancelled'

export default function SSLCommerzPayment({ orderId, amount, onSuccess, onFailed, onCancel }: SSLCommerzPaymentProps) {
  const [status, setStatus] = useState<PaymentStatus>('initiated')
  const [transactionId, setTransactionId] = useState('')
  const [gatewayUrl, setGatewayUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [simulating, setSimulating] = useState(false)
  const [error, setError] = useState('')

  const initiatePayment = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const res = await paymentsAPI.initiate(orderId, 'ssl_commerz')
      const data = res.data
      setTransactionId(data.transaction_id)
      setGatewayUrl(data.gateway_page_url || '')
      setStatus('pending')
      setLoading(false)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to initiate SSL Commerz payment')
      setLoading(false)
      setStatus('failed')
    }
  }, [orderId])

  useEffect(() => {
    initiatePayment()
  }, [initiatePayment])

  const simulateSuccess = async () => {
    if (!transactionId) return
    setSimulating(true)
    try {
      const res = await paymentsAPI.fakeSimulate(orderId, 'ssl_commerz')
      if (res.data.status === 'SUCCESS') {
        setStatus('success')
        toast.success('Test payment simulated successfully!')
        onSuccess()
      } else {
        toast.error('Simulation failed')
      }
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Simulation failed')
    } finally {
      setSimulating(false)
    }
  }

  const pollStatus = useCallback(async () => {
    if (!transactionId || status === 'success' || status === 'failed' || status === 'cancelled') return
    try {
      const res = await paymentsAPI.paymentStatus(transactionId)
      const data = res.data
      if (data.status === 'SUCCESS') {
        setStatus('success')
        toast.success('Payment received!')
        onSuccess()
      } else if (data.status === 'FAILED') {
        setStatus('failed')
        toast.error('Payment failed')
        onFailed()
      }
    } catch {
      // continue polling
    }
  }, [transactionId, status, onSuccess, onFailed])

  useEffect(() => {
    if (status !== 'pending' || !transactionId) return
    const interval = setInterval(() => pollStatus(), 5000)
    return () => clearInterval(interval)
  }, [status, transactionId, pollStatus])

  if (loading && status === 'initiated') {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
        <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-gray-500">Connecting to SSL Commerz...</p>
      </div>
    )
  }

  if (status === 'success') {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-12 h-12 text-green-500" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Payment Successful!</h3>
        <p className="text-gray-500 mb-4">SSL Commerz payment confirmed.</p>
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

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white text-center">
        <h3 className="text-xl font-bold">SSL Commerz Payment</h3>
        <p className="text-indigo-100 text-sm">Card, bKash, Nagad, Rocket & more</p>
      </div>

      <div className="p-6 text-center">
        <div className="bg-blue-50 rounded-xl p-4 mb-4">
          <p className="text-sm text-gray-500">Amount</p>
          <p className="text-3xl font-bold text-blue-600">{formatCurrency(amount)}</p>
        </div>

        <div className="text-sm text-gray-400 mb-4">
          TXN: <span className="font-mono">{transactionId}</span>
        </div>

        {gatewayUrl && (
          <a href={gatewayUrl} target="_blank" rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition mb-3">
            <ExternalLink className="w-5 h-5" />
            Open SSL Commerz Gateway
          </a>
        )}

        <div className="flex items-center justify-center gap-2 text-sm text-gray-500 mb-4">
          <div className="animate-spin"><RefreshCw className="w-4 h-4" /></div>
          <span>Waiting for payment...</span>
        </div>

        <div className="border-t pt-4">
          <p className="text-xs text-gray-400 mb-3">Testing mode — simulate a successful payment</p>
          <button onClick={simulateSuccess} disabled={simulating}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 transition disabled:opacity-50">
            <FlaskConical className="w-5 h-5" />
            {simulating ? 'Simulating...' : 'Simulate Success (Test)'}
          </button>
        </div>

        <button onClick={onCancel} className="mt-4 px-6 py-2 text-gray-500 hover:text-gray-700 text-sm">
          Cancel
        </button>
      </div>
    </div>
  )
}
