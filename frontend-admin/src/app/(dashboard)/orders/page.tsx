'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { posAPI } from '@/lib/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import { Search, Eye, XCircle, Printer } from 'lucide-react'

export default function OrdersPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedOrder, setSelectedOrder] = useState<any>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['pos-orders', page, statusFilter, search],
    queryFn: () => posAPI.orders.list({ page, size: 20, status: statusFilter || undefined, search: search || undefined }).then((r) => r.data),
  })

  const cancelMutation = useMutation({
    mutationFn: (id: string) => posAPI.orders.cancel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pos-orders'] })
      toast.success('Order cancelled')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
      </div>

      <div className="flex gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search by order #, customer name, or mobile..." className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="hold">On Hold</option>
        </select>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Order #</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Customer</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Total</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Payment</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8} className="text-center py-8 text-gray-400">Loading...</td></tr>
              ) : data?.items?.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-8 text-gray-400">No orders found</td></tr>
              ) : (
                data?.items?.map((order: any) => (
                  <tr key={order.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs">{order.order_number}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{order.customer_name || 'Walk-in'}</div>
                      {order.customer_phone && <div className="text-xs text-gray-400">{order.customer_phone}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs capitalize">{order.order_type}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        order.status === 'completed' ? 'bg-green-100 text-green-800' :
                        order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                        order.status === 'hold' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>{order.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatCurrency(order.total_amount)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs capitalize">{order.payment_method?.replace('_', ' ')}</span>
                        {order.payment_status && order.payment_status !== 'paid' && (
                          <span className={`inline-flex px-1.5 py-0.5 rounded-full text-[10px] font-medium ${
                            order.payment_status === 'pending' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {order.payment_status === 'pending' ? 'UNPAID' : order.payment_status.toUpperCase()}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">{formatDate(order.created_at)}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => setSelectedOrder(order)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded" title="View Details">
                          <Eye className="w-4 h-4" />
                        </button>
                        {order.status !== 'cancelled' && order.status !== 'completed' && (
                          <button onClick={() => { if (confirm('Cancel this order?')) cancelMutation.mutate(order.id) }}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded" title="Cancel Order">
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                        <button onClick={() => window.open(`/dashboard/pos/receipt?id=${order.id}`, '_blank')}
                          className="p-1.5 text-gray-600 hover:bg-gray-100 rounded" title="Print Receipt">
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {data && (
          <div className="flex items-center justify-between px-4 py-3 border-t">
            <p className="text-sm text-gray-500">Total: {data.total} orders</p>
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

      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center pt-12" onClick={() => setSelectedOrder(null)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto m-4" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-lg font-semibold">Order #{selectedOrder.order_number}</h3>
              <button onClick={() => setSelectedOrder(null)} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-gray-500">Customer:</span> <span className="font-medium">{selectedOrder.customer_name || 'Walk-in'}</span></div>
                <div><span className="text-gray-500">Type:</span> <span className="capitalize">{selectedOrder.order_type}</span></div>
                <div><span className="text-gray-500">Status:</span> <span className={`font-medium ${selectedOrder.status === 'completed' ? 'text-green-600' : selectedOrder.status === 'cancelled' ? 'text-red-600' : 'text-yellow-600'}`}>{selectedOrder.status}</span></div>
                <div><span className="text-gray-500">Payment:</span> <span className="capitalize">{selectedOrder.payment_method?.replace('_', ' ')}</span></div>
                {selectedOrder.payment_status && selectedOrder.payment_status !== 'paid' && (
                  <div><span className="text-gray-500">Payment Status:</span> <span className={`font-medium ${selectedOrder.payment_status === 'pending' ? 'text-red-600' : 'text-yellow-600'}`}>{selectedOrder.payment_status === 'pending' ? 'UNPAID' : selectedOrder.payment_status.toUpperCase()}</span></div>
                )}
                <div><span className="text-gray-500">Total:</span> <span className="font-bold">{formatCurrency(selectedOrder.total_amount)}</span></div>
                <div><span className="text-gray-500">Date:</span> <span>{formatDate(selectedOrder.created_at)}</span></div>
              </div>
              {(selectedOrder.customer_phone || selectedOrder.customer_email || selectedOrder.customer_address) && (
                <div className="border-t pt-3 text-sm space-y-1">
                  {selectedOrder.customer_phone && <div><span className="text-gray-500">Phone:</span> <span className="font-medium">{selectedOrder.customer_phone}</span></div>}
                  {selectedOrder.customer_email && <div><span className="text-gray-500">Email:</span> <span className="font-medium">{selectedOrder.customer_email}</span></div>}
                  {selectedOrder.customer_address && <div><span className="text-gray-500">Address:</span> <span className="font-medium">{selectedOrder.customer_address}</span></div>}
                  {selectedOrder.customer_notes && <div><span className="text-gray-500">Notes:</span> <span>{selectedOrder.customer_notes}</span></div>}
                </div>
              )}
              {selectedOrder.items && selectedOrder.items.length > 0 && (
                <div>
                  <h4 className="font-medium text-sm text-gray-700 mb-2">Items</h4>
                  <table className="w-full text-sm border rounded-lg">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left px-3 py-2 font-medium">Product</th>
                        <th className="text-right px-3 py-2 font-medium">Qty</th>
                        <th className="text-right px-3 py-2 font-medium">Price</th>
                        <th className="text-right px-3 py-2 font-medium">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.items.map((item: any, i: number) => (
                        <tr key={i} className="border-t">
                          <td className="px-3 py-2">{item.product_name || item.product_id}</td>
                          <td className="px-3 py-2 text-right">{item.quantity}</td>
                          <td className="px-3 py-2 text-right">{formatCurrency(item.unit_price)}</td>
                          <td className="px-3 py-2 text-right font-medium">{formatCurrency(item.quantity * item.unit_price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
