'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { posAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'

function ReceiptContent() {
  const params = useSearchParams()
  const id = params.get('id') || ''

  const { data, isLoading } = useQuery({
    queryKey: ['pos-boucher', id],
    queryFn: () => posAPI.orders.boucher(id).then((r) => r.data),
    enabled: !!id,
  })

  if (isLoading) return <div className="p-8 text-center text-gray-500">Loading receipt...</div>
  if (!data) return <div className="p-8 text-center text-gray-500">Receipt not found</div>

  const c = data.company || {}

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4">
      <div className="max-w-sm mx-auto bg-white p-6 shadow rounded print:shadow-none">
        <div className="text-center mb-4">
          {c.logo_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.logo_url} alt="logo" className="h-16 mx-auto mb-2 object-contain" />
          )}
          {c.receipt_header ? (
            <pre className="text-xs whitespace-pre-wrap font-sans text-gray-700">{c.receipt_header}</pre>
          ) : (
            <>
              <h1 className="text-lg font-bold">{c.name || 'POS Receipt'}</h1>
              {c.name_bn && <p className="text-sm">{c.name_bn}</p>}
              {c.address && <p className="text-xs text-gray-500">{c.address}</p>}
              {c.phone && <p className="text-xs text-gray-500">{c.phone}</p>}
            </>
          )}
        </div>

        <div className="border-t border-b border-dashed py-2 text-xs text-gray-600 mb-2">
          <div className="flex justify-between">
            <span>Invoice: {data.order_number}</span>
            <span>{new Date(data.created_at).toLocaleString()}</span>
          </div>
          {data.customer_name && (
            <div className="flex justify-between">
              <span>Customer:</span>
              <span>{data.customer_name}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span>Payment:</span>
            <span>{data.payment_method}</span>
          </div>
        </div>

        <table className="w-full text-xs mb-2">
          <thead>
            <tr className="text-left text-gray-500 border-b">
              <th className="py-1">Item</th>
              <th className="py-1 text-center">Qty</th>
              <th className="py-1 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((it: any, i: number) => (
              <tr key={i} className="border-b border-gray-100">
                <td className="py-1">
                  {it.product_name}
                  {it.discount_percent > 0 && (
                    <span className="text-gray-400"> (-{it.discount_percent}%)</span>
                  )}
                </td>
                <td className="py-1 text-center">{it.quantity}</td>
                <td className="py-1 text-right">{formatCurrency(it.total_price)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="text-xs space-y-1">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatCurrency(data.subtotal)}</span>
          </div>
          {data.discount_amount > 0 && (
            <div className="flex justify-between text-red-500">
              <span>Discount</span>
              <span>-{formatCurrency(data.discount_amount)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-sm border-t pt-1 mt-1">
            <span>Total</span>
            <span>{formatCurrency(data.total_amount)}</span>
          </div>
          <div className="flex justify-between">
            <span>Paid</span>
            <span>{formatCurrency(data.paid_amount)}</span>
          </div>
        </div>

        {c.receipt_footer && (
          <pre className="text-xs whitespace-pre-wrap text-center text-gray-600 mt-4 border-t border-dashed pt-2 font-sans">
            {c.receipt_footer}
          </pre>
        )}

        <button
          onClick={() => window.print()}
          className="w-full mt-4 py-2 bg-blue-600 text-white rounded text-sm print:hidden"
        >
          Print Receipt
        </button>
      </div>
    </div>
  )
}

export default function ReceiptPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-500">Loading receipt...</div>}>
      <ReceiptContent />
    </Suspense>
  )
}
