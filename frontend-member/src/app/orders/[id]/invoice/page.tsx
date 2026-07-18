'use client'

import { use, useEffect, useState } from 'react'
import { storeAPI } from '@/lib/api'
import Header from '@/components/Header'
import { Printer, Download, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

interface InvoiceData {
  invoice_number: string
  order_number: string
  date: string
  customer_name: string
  customer_phone: string
  customer_address: string
  payment_method: string
  payment_status: string
  items: { name: string; sku: string; quantity: number; unit_price: number; total: number }[]
  subtotal: number
  delivery_charge: number
  discount: number
  total: number
  paid_amount: number
  company: { name: string; name_bn: string; address: string; phone: string; logo_url: string } | null
}

export default function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [invoice, setInvoice] = useState<InvoiceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    storeAPI.payments.getInvoice(id)
      .then(r => { setInvoice(r.data); setLoading(false) })
      .catch(() => { setError('Invoice not found'); setLoading(false) })
  }, [id])

  const formatCurrency = (v: number) => `৳${v.toLocaleString('en-BD', { minimumFractionDigits: 2 })}`

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  if (error || !invoice) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <p className="text-red-500">{error || 'Invoice not found'}</p>
      <Link href="/orders" className="text-blue-600 hover:underline">Back to Orders</Link>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4 no-print">
          <Link href={`/orders/${id}`} className="flex items-center gap-1 text-sm text-gray-600 hover:text-blue-600">
            <ArrowLeft className="w-4 h-4" /> Back to Order
          </Link>
          <div className="flex gap-2">
            <button onClick={() => window.print()}
              className="flex items-center gap-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
              <Printer className="w-4 h-4" /> Print
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-8">
          <div className="flex justify-between items-start border-b-2 border-blue-600 pb-4 mb-6">
            <div>
              {invoice.company?.logo_url && (
                <img src={invoice.company.logo_url} alt="Logo" className="h-12 mb-2" />
              )}
              <h1 className="text-2xl font-bold text-blue-600">INVOICE</h1>
              <p className="text-sm text-gray-500">{invoice.invoice_number}</p>
            </div>
            <div className="text-right text-sm">
              <p className="font-semibold">{invoice.company?.name}</p>
              <p className="text-gray-500">{invoice.company?.address}</p>
              <p className="text-gray-500">{invoice.company?.phone}</p>
            </div>
          </div>

          <div className="flex justify-between mb-6">
            <div>
              <p className="text-sm"><span className="font-semibold">Bill To:</span> {invoice.customer_name}</p>
              <p className="text-sm text-gray-500">{invoice.customer_phone}</p>
              <p className="text-xs text-gray-400">{invoice.customer_address}</p>
            </div>
            <div className="text-right text-sm">
              <p><span className="font-semibold">Date:</span> {invoice.date}</p>
              <p><span className="font-semibold">Order:</span> {invoice.order_number}</p>
              <p><span className="font-semibold">Payment:</span> {invoice.payment_method}</p>
              <p className={`font-semibold ${invoice.payment_status === 'paid' ? 'text-green-600' : 'text-red-600'}`}>
                Status: {invoice.payment_status.toUpperCase()}
              </p>
            </div>
          </div>

          <table className="w-full text-sm mb-6">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left p-2">#</th>
                <th className="text-left p-2">Item</th>
                <th className="text-center p-2">Qty</th>
                <th className="text-right p-2">Price</th>
                <th className="text-right p-2">Total</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, i) => (
                <tr key={i} className="border-b border-gray-100">
                  <td className="p-2">{i + 1}</td>
                  <td className="p-2">{item.name}</td>
                  <td className="p-2 text-center">{item.quantity}</td>
                  <td className="p-2 text-right">{formatCurrency(item.unit_price)}</td>
                  <td className="p-2 text-right">{formatCurrency(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="text-right border-t-2 border-blue-600 pt-4">
            <p className="text-sm">Subtotal: {formatCurrency(invoice.subtotal)}</p>
            <p className="text-sm">Delivery: {formatCurrency(invoice.delivery_charge)}</p>
            {invoice.discount > 0 && (
              <p className="text-sm text-green-600">Discount: -{formatCurrency(invoice.discount)}</p>
            )}
            <p className="text-xl font-bold mt-2">Total: {formatCurrency(invoice.total)}</p>
            <p className="text-green-600 font-semibold">Paid: {formatCurrency(invoice.paid_amount)}</p>
          </div>

          <div className="text-center mt-8 text-gray-400 text-xs">
            <p>Thank you for your purchase!</p>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          .no-print { display: none !important; }
          body { margin: 0; background: white; }
        }
      `}</style>
    </div>
  )
}
