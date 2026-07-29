'use client'

import { useParams, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { membersAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { ArrowLeft, Printer } from 'lucide-react'
import QRCode from 'qrcode.react'
import { useEffect, useState } from 'react'

export default function MemberIdCardPage() {
  const { id } = useParams()
  const router = useRouter()
  const [origin, setOrigin] = useState('')

  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])

  const { data: card, isLoading } = useQuery({
    queryKey: ['member-card', id],
    queryFn: () => membersAPI.getCard(id as string).then(r => r.data),
  })

  const handlePrint = () => window.print()

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Loading...</div>
  }

  if (!card) {
    return <div className="text-center py-12 text-gray-500">Member not found</div>
  }

  const qrUrl = `${origin}/member/${card.member_id}`

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6 print:hidden">
        <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-blue-600 hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button onClick={handlePrint} className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
          <Printer className="w-4 h-4" /> Print ID Card
        </button>
      </div>

      {/* Print instructions */}
      <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800 print:hidden">
        Print this page on A4 photo paper or card stock at 100% scale (no scaling). The card is sized at 85.6mm x 53.98mm (credit card standard).
      </div>

      {/* ID Card */}
      <div id="id-card" className="w-[323px] h-[204px] bg-gradient-to-br from-blue-700 via-blue-600 to-blue-800 rounded-xl shadow-2xl relative overflow-hidden mx-auto print:mx-auto" style={{ width: '323px', height: '204px' }}>
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-40 h-40 bg-white rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-white rounded-full translate-y-1/2 -translate-x-1/2" />
        </div>

        <div className="relative h-full flex flex-col p-4 text-white">
          <div className="flex items-start justify-between mb-1">
            <div>
              <p className="text-[10px] opacity-80 leading-tight">Barakah Cloud ERP</p>
              <p className="text-[8px] opacity-60 leading-tight">Member ID Card</p>
            </div>
            <div className="bg-white/20 rounded px-1.5 py-0.5">
              <p className="text-[8px] opacity-80">ID: {card.member_id}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-1">
            <div className="w-16 h-16 rounded-lg border-2 border-white/30 overflow-hidden flex-shrink-0 bg-white/10 flex items-center justify-center">
              {card.profile_image ? (
                <img src={card.profile_image} alt={card.full_name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl font-bold text-white/70">{card.full_name?.charAt(0) || 'M'}</span>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h2 className="text-sm font-bold leading-tight truncate">{card.full_name}</h2>
              <p className="text-[9px] opacity-80 mt-0.5">Membership: {card.membership_number}</p>
              <p className="text-[9px] opacity-80">{card.phone}</p>
              {card.division && <p className="text-[8px] opacity-60">{card.division}{card.district ? `, ${card.district}` : ''}</p>}
            </div>

            <div className="flex-shrink-0 bg-white rounded-lg p-0.5">
              <QRCode value={qrUrl} size={56} level="M" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 mt-auto">
            <div className="bg-white/10 rounded px-1.5 py-1 text-center">
              <p className="text-[7px] opacity-70">Lifetime</p>
              <p className="text-[9px] font-bold">{card.lifetime.total_count} ord</p>
              <p className="text-[7px]">{formatCurrency(card.lifetime.total_amount)}</p>
            </div>
            <div className="bg-white/10 rounded px-1.5 py-1 text-center">
              <p className="text-[7px] opacity-70">This Month</p>
              <p className="text-[9px] font-bold">{card.this_month.total_count} ord</p>
              <p className="text-[7px]">{formatCurrency(card.this_month.total_amount)}</p>
            </div>
            <div className="bg-white/10 rounded px-1.5 py-1 text-center">
              <p className="text-[7px] opacity-70">Points</p>
              <p className="text-[9px] font-bold">{card.loyalty_points}</p>
              <p className="text-[7px]">pts</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats & Details (below card, hidden when printing) */}
      <div className="mt-6 space-y-4 print:hidden">
        <div className="bg-white rounded-xl border shadow-sm p-6">
          <h3 className="font-semibold text-sm mb-4">Purchase Statistics</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Purchases', value: `${formatCurrency(card.total_purchases)}` },
              { label: 'Purchase Count', value: card.purchase_count },
              { label: 'Credit Limit', value: formatCurrency(card.credit_limit) },
              { label: 'Credit Balance', value: formatCurrency(card.credit_balance) },
            ].map(({ label, value }) => (
              <div key={label} className="border rounded-lg p-3 text-center">
                <p className="text-xs text-gray-500">{label}</p>
                <p className="text-lg font-bold text-blue-700 mt-1">{value}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-4 mt-4">
            {[
              { label: 'This Week', count: card.this_week.total_count, amount: card.this_week.total_amount },
              { label: 'This Month', count: card.this_month.total_count, amount: card.this_month.total_amount },
              { label: 'This Year', count: card.this_year.total_count, amount: card.this_year.total_amount },
            ].map(({ label, count, amount }) => (
              <div key={label} className="border rounded-lg p-3 text-center">
                <p className="text-xs text-gray-500">{label}</p>
                <p className="text-sm font-bold mt-1">{count} orders</p>
                <p className="text-xs text-gray-600">{formatCurrency(amount)}</p>
              </div>
            ))}
          </div>
        </div>

        {card.recent_orders?.length > 0 && (
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <h3 className="font-semibold text-sm mb-4">Recent Orders</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 text-xs border-b">
                    <th className="pb-2">Order #</th>
                    <th className="pb-2">Amount</th>
                    <th className="pb-2">Status</th>
                    <th className="pb-2">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {card.recent_orders.map((o: any) => (
                    <tr key={o.id} className="border-b last:border-0">
                      <td className="py-2 font-mono text-xs">{o.order_number}</td>
                      <td className="py-2 font-medium">{formatCurrency(o.total_amount)}</td>
                      <td className="py-2"><span className="capitalize text-xs px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700">{o.status}</span></td>
                      <td className="py-2 text-xs text-gray-500">{new Date(o.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
