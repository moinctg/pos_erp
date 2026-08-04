'use client'

import { Suspense, useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { posAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'

function ReceiptContent() {
  const params = useSearchParams()
  const id = params.get('id') || ''
  const autoPrint = params.get('print') === '1'
  const printed = useRef(false)

  const { data, isLoading } = useQuery({
    queryKey: ['pos-boucher', id],
    queryFn: () => posAPI.orders.boucher(id).then((r) => r.data),
    enabled: !!id,
  })

  useEffect(() => {
    if (autoPrint && !isLoading && data && !printed.current) {
      printed.current = true
      const timer = setTimeout(() => window.print(), 500)
      return () => clearTimeout(timer)
    }
  }, [autoPrint, isLoading, data])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Loading receipt...</p>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-gray-500">Receipt not found</p>
          <p className="text-xs text-gray-400 mt-1">Order ID: {id}</p>
        </div>
      </div>
    )
  }

  const c = data.company || {}

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4 print:bg-white print:py-0">
      <div className="max-w-sm mx-auto bg-white p-6 shadow-lg rounded-lg print:shadow-none print:p-0 print:max-w-none print:rounded-none">
        {/* Print-only styles */}
        <style>{`
          @media print {
            body * { visibility: hidden; }
            .receipt-content, .receipt-content * { visibility: visible; }
            .receipt-content { position: absolute; left: 0; top: 0; width: 80mm; padding: 5mm; font-size: 11px; }
            .print-only { display: block !important; }
            .no-print { display: none !important; }
          }
        `}</style>

        <div className="receipt-content">
          {/* Company Header */}
          <div className="text-center mb-3 border-b border-dashed pb-3">
            {c.logo_url && (
              <img 
                src={c.logo_url} 
                alt="Company Logo" 
                className="h-14 mx-auto mb-2 object-contain"
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
              />
            )}
            {c.receipt_header ? (
              <pre className="text-xs whitespace-pre-wrap font-sans text-gray-700">{c.receipt_header}</pre>
            ) : (
              <>
                <h1 className="text-base font-bold text-gray-900">{c.name || 'POS Receipt'}</h1>
                {c.name_bn && <p className="text-xs text-gray-600">{c.name_bn}</p>}
                {c.address && <p className="text-xs text-gray-500 mt-0.5">{c.address}</p>}
                {c.phone && <p className="text-xs text-gray-500">Tel: {c.phone}</p>}
              </>
            )}
          </div>

          {/* Order Info */}
          <div className="text-xs space-y-1 mb-3 pb-2 border-b border-dashed">
            <div className="flex justify-between">
              <span className="text-gray-600">Invoice No:</span>
              <span className="font-mono font-semibold">{data.order_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Date:</span>
              <span>{new Date(data.created_at).toLocaleString('en-BD', { 
                year: 'numeric', month: 'short', day: 'numeric',
                hour: '2-digit', minute: '2-digit' 
              })}</span>
            </div>
            {data.customer_name && (
              <div className="flex justify-between">
                <span className="text-gray-600">Customer:</span>
                <span>{data.customer_name}</span>
              </div>
            )}
            {data.customer_phone && (
              <div className="flex justify-between">
                <span className="text-gray-600">Phone:</span>
                <span>{data.customer_phone}</span>
              </div>
            )}
            {data.member && (
              <>
                <div className="flex justify-between">
                  <span className="text-gray-600">Member ID:</span>
                  <span className="font-mono font-semibold">{data.member.member_id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Member:</span>
                  <span>{data.member.full_name}</span>
                </div>
                {data.member.phone && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Member Phone:</span>
                    <span>{data.member.phone}</span>
                  </div>
                )}
              </>
            )}
            <div className="flex justify-between">
              <span className="text-gray-600">Payment:</span>
              <span className="font-semibold uppercase">{data.payment_method}</span>
            </div>
            {data.payment_status && data.payment_status !== 'paid' && (
              <div className="flex justify-between">
                <span className="text-gray-600">Payment Status:</span>
                <span className="font-semibold uppercase text-red-600">{data.payment_status === 'pending' ? 'UNPAID' : data.payment_status}</span>
              </div>
            )}
          </div>

          {/* Items Table */}
          <table className="w-full text-xs mb-3">
            <thead>
              <tr className="text-gray-500 border-b">
                <th className="py-1 text-left">Item</th>
                <th className="py-1 text-center w-12">Qty</th>
                <th className="py-1 text-right w-16">Price</th>
                <th className="py-1 text-right w-16">Total</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((it: any, i: number) => (
                <tr key={i} className="border-b border-gray-100">
                  <td className="py-1">
                    <div className="font-medium">{it.product_name}</div>
                    {it.sku && <div className="text-gray-400 text-[10px]">{it.sku}</div>}
                  </td>
                  <td className="py-1 text-center">{it.quantity}</td>
                  <td className="py-1 text-right">{formatCurrency(it.unit_price || 0)}</td>
                  <td className="py-1 text-right font-medium">
                    {formatCurrency(it.total_price)}
                    {it.discount_percent > 0 && (
                      <span className="text-red-500 text-[10px] block">(-{it.discount_percent}%)</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="text-xs space-y-1 border-t pt-2">
            <div className="flex justify-between">
              <span className="text-gray-600">Subtotal</span>
              <span>{formatCurrency(data.subtotal)}</span>
            </div>
            {data.discount_amount > 0 && (
              <div className="flex justify-between text-red-500">
                <span>Discount</span>
                <span>-{formatCurrency(data.discount_amount)}</span>
              </div>
            )}
            {data.tax_amount > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-600">Tax</span>
                <span>{formatCurrency(data.tax_amount)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-sm border-t border-dashed pt-1 mt-1">
              <span>TOTAL</span>
              <span>{formatCurrency(data.total_amount)}</span>
            </div>
            {data.payment_status && data.payment_status !== 'paid' ? (
              <div className="flex justify-between text-red-600 font-semibold">
                <span>UNPAID Amount</span>
                <span>{formatCurrency(data.total_amount - (data.paid_amount || 0))}</span>
              </div>
            ) : (
              <div className="flex justify-between">
                <span className="text-gray-600">Paid</span>
                <span className="font-semibold">{formatCurrency(data.paid_amount)}</span>
              </div>
            )}
            {data.change_amount > 0 && (
              <div className="flex justify-between text-green-600 font-semibold">
                <span>Change</span>
                <span>{formatCurrency(data.change_amount)}</span>
              </div>
            )}
          </div>

          {/* Footer */}
          {c.receipt_footer && (
            <pre className="text-xs whitespace-pre-wrap text-center text-gray-500 mt-3 border-t border-dashed pt-2 font-sans">
              {c.receipt_footer}
            </pre>
          )}

          {/* Thank You */}
          <div className="text-center mt-3 text-xs text-gray-400">
            <p>Thank you for your purchase!</p>
            <p className="text-[10px] mt-1">Generated by POS ERP</p>
          </div>
        </div>

        {/* Print Button */}
        <button
          onClick={() => window.print()}
          className="no-print w-full mt-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Print Receipt
        </button>

        {/* Close Button (for new tab) */}
        <button
          onClick={() => window.close()}
          className="no-print w-full mt-2 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg text-sm transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  )
}

export default function ReceiptPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <ReceiptContent />
    </Suspense>
  )
}
