'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { membersAPI } from '@/lib/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import { Search, DollarSign, CheckCircle, Phone } from 'lucide-react'

export default function MemberDuesPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<any>(null)
  const [payAmount, setPayAmount] = useState(0)
  const [payMethod, setPayMethod] = useState('cash')
  const [payNotes, setPayNotes] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['member-dues', page, search],
    queryFn: () => membersAPI.listDues({ page, size: 20, search }).then((r) => r.data),
  })

  const payMutation = useMutation({
    mutationFn: (data: any) => membersAPI.payDue(selected.id, data),
    onSuccess: (res: any) => {
      toast.success(res.data.message)
      queryClient.invalidateQueries({ queryKey: ['member-dues'] })
      queryClient.invalidateQueries({ queryKey: ['members'] })
      setSelected(null)
      setPayAmount(0)
      setPayNotes('')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Payment failed'),
  })

  const openPay = (m: any) => {
    setSelected(m)
    setPayAmount(m.total_due)
    setPayMethod('cash')
    setPayNotes('')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Member Dues</h1>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          placeholder="Search by member name, phone, or ID..." className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Member</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Phone</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Credit Limit</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Credit Used</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Total Due</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Unpaid Orders</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">Loading...</td></tr>
              ) : data?.items?.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">No members with outstanding dues</td></tr>
              ) : (
                data?.items?.map((m: any) => (
                  <tr key={m.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium">{m.full_name}</div>
                      <div className="text-xs text-gray-400 font-mono">{m.member_id}</div>
                    </td>
                    <td className="px-4 py-3">{m.phone}</td>
                    <td className="px-4 py-3 text-right">{formatCurrency(m.credit_limit)}</td>
                    <td className="px-4 py-3 text-right">{formatCurrency(m.credit_balance)}</td>
                    <td className="px-4 py-3 text-right font-bold text-red-600">{formatCurrency(m.total_due)}</td>
                    <td className="px-4 py-3 text-center">{m.orders?.length || 0}</td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => openPay(m)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs hover:bg-blue-700">
                        <DollarSign className="w-3 h-3" /> Collect Payment
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {data && (
          <div className="flex items-center justify-between px-4 py-3 border-t">
            <p className="text-sm text-gray-500">Total: {data.total} members with dues</p>
            <div className="flex gap-2">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                className="px-3 py-1 border rounded text-sm disabled:opacity-50">Previous</button>
              <span className="px-3 py-1 text-sm text-gray-600">Page {page}</span>
              <button onClick={() => setPage((p) => p + 1)} disabled={!data || page * 20 >= data.total}
                className="px-3 py-1 border rounded text-sm disabled:opacity-50">Next</button>
            </div>
          </div>
        )}
      </Card>

      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-blue-500" /> Collect Due Payment
              </h3>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600">&times;</button>
            </div>

            <div className="text-sm space-y-2 mb-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Member</span>
                <span className="font-medium">{selected.full_name} <span className="text-xs text-gray-400 font-mono">({selected.member_id})</span></span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500"><Phone className="w-3 h-3 inline" /> Phone</span>
                <span className="font-medium">{selected.phone}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Total Due</span>
                <span className="font-bold text-red-600 text-base">{formatCurrency(selected.total_due)}</span>
              </div>
            </div>

            {selected.orders?.length > 0 && (
              <div className="mb-4 border rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium">Order</th>
                      <th className="text-right px-3 py-2 font-medium">Total</th>
                      <th className="text-right px-3 py-2 font-medium">Paid</th>
                      <th className="text-right px-3 py-2 font-medium">Due</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.orders.map((o: any) => (
                      <tr key={o.id} className="border-t">
                        <td className="px-3 py-2">
                          <div className="font-mono">{o.order_number}</div>
                          <div className="text-gray-400">{formatDate(o.created_at)}</div>
                        </td>
                        <td className="px-3 py-2 text-right">{formatCurrency(o.total_amount)}</td>
                        <td className="px-3 py-2 text-right">{formatCurrency(o.paid_amount)}</td>
                        <td className="px-3 py-2 text-right font-medium text-red-600">{formatCurrency(o.due_amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-sm text-gray-600">Payment Amount (৳)</label>
                <input type="number" min="1" step="1" value={payAmount || ''} onChange={(e) => setPayAmount(Math.round(Number(e.target.value)))}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-200" />
              </div>
              <div>
                <label className="text-sm text-gray-600">Payment Method</label>
                <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-200">
                  <option value="cash">Cash</option>
                  <option value="mobile_banking">Mobile Banking</option>
                  <option value="card">Card</option>
                  <option value="bank">Bank</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-600">Notes</label>
                <input type="text" value={payNotes} onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="e.g. Cash received at counter" className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-200" />
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={() => setSelected(null)} className="flex-1 px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">Cancel</button>
                <button onClick={() => payMutation.mutate({ amount: payAmount, payment_method: payMethod, notes: payNotes })}
                  disabled={!payAmount || payAmount <= 0 || payMutation.isPending}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-1">
                  <CheckCircle className="w-4 h-4" />
                  {payMutation.isPending ? 'Processing...' : 'Confirm Payment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
