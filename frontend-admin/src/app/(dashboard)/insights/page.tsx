'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { insightsAPI } from '@/lib/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { BarChart3, TrendingUp, Users, ShoppingBag, Search } from 'lucide-react'

export default function InsightsPage() {
  const [memberSearch, setMemberSearch] = useState('')
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null)

  const { data: salesTrends } = useQuery({
    queryKey: ['insights-sales-trends'],
    queryFn: () => insightsAPI.salesTrends({ months: 6 }).then(r => r.data),
  })

  const { data: memberSegments } = useQuery({
    queryKey: ['insights-member-segments'],
    queryFn: () => insightsAPI.memberSegments().then(r => r.data),
  })

  const { data: topProducts } = useQuery({
    queryKey: ['insights-top-products'],
    queryFn: () => insightsAPI.topProducts({ days: 90, limit: 10 }).then(r => r.data),
  })

  const { data: customer360 } = useQuery({
    queryKey: ['customer-360', selectedMemberId],
    queryFn: () => insightsAPI.customer360(selectedMemberId!).then(r => r.data),
    enabled: !!selectedMemberId,
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Insights & Analytics</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            Sales Trends (6 months)
          </h3>
          <div className="space-y-3">
            {salesTrends?.map((t: any) => (
              <div key={t.month} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded">
                <span className="text-sm font-medium">{t.month}</span>
                <div className="text-right">
                  <span className="text-sm font-bold">{formatCurrency(t.revenue)}</span>
                  <span className={`text-xs ml-2 ${t.growth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {t.growth >= 0 ? '+' : ''}{t.growth?.toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            Member Segments
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {memberSegments?.map((s: any) => (
              <div key={s.segment} className="p-3 bg-gray-50 rounded-lg text-center">
                <p className="text-2xl font-bold text-gray-800">{s.count}</p>
                <p className="text-xs text-gray-500 capitalize">{s.segment}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-green-600" />
          Top Products (90 days)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">#</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Product</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Units Sold</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {topProducts?.map((p: any, i: number) => (
                <tr key={p.product_id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-400 font-bold">#{i + 1}</td>
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-right">{p.quantity_sold}</td>
                  <td className="px-4 py-3 text-right font-medium">{formatCurrency(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Search className="w-5 h-5 text-purple-600" />
          Customer 360 View
        </h3>
        <div className="flex gap-3 mb-4">
          <input type="text" placeholder="Search by member ID..." value={memberSearch}
            onChange={e => setMemberSearch(e.target.value)}
            className="flex-1 px-3 py-2 border rounded-lg text-sm outline-none" />
          <button onClick={() => setSelectedMemberId(memberSearch)}
            disabled={!memberSearch.trim()}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 disabled:opacity-50">
            Search
          </button>
        </div>
        {customer360 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-xs text-gray-500">Total Spent</p>
                <p className="text-lg font-bold">{formatCurrency(customer360.total_spent || 0)}</p>
              </div>
              <div className="p-3 bg-green-50 rounded-lg">
                <p className="text-xs text-gray-500">Orders</p>
                <p className="text-lg font-bold">{customer360.total_orders || 0}</p>
              </div>
              <div className="p-3 bg-purple-50 rounded-lg">
                <p className="text-xs text-gray-500">Loyalty Points</p>
                <p className="text-lg font-bold">{customer360.loyalty_points || 0}</p>
              </div>
              <div className="p-3 bg-orange-50 rounded-lg">
                <p className="text-xs text-gray-500">Avg Order</p>
                <p className="text-lg font-bold">{formatCurrency(customer360.avg_order_value || 0)}</p>
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Recent Orders</p>
              {customer360.recent_orders?.map((o: any) => (
                <div key={o.id} className="flex items-center justify-between p-2 bg-gray-50 rounded mb-1 text-sm">
                  <span className="font-mono text-xs">{o.order_number}</span>
                  <span>{formatCurrency(o.total_amount)}</span>
                  <span className="text-xs text-gray-400">{formatDate(o.created_at)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
