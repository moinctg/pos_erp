'use client'

import { useQuery } from '@tanstack/react-query'
import { dashboardAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { FileText, TrendingUp, ShoppingCart, Users } from 'lucide-react'

export default function ReportsPage() {
  const { data: summary } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => dashboardAPI.summary().then((r) => r.data),
  })

  const { data: topProducts } = useQuery({
    queryKey: ['top-products-report'],
    queryFn: () => dashboardAPI.topProducts({ days: 30, limit: 10 }).then((r) => r.data),
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Reports</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 rounded-lg"><FileText className="w-6 h-6 text-blue-600" /></div>
            <div>
              <p className="text-sm text-gray-500">Daily Sales Report</p>
              <p className="text-xl font-bold">{formatCurrency(summary?.today_sales || 0)}</p>
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-lg"><TrendingUp className="w-6 h-6 text-green-600" /></div>
            <div>
              <p className="text-sm text-gray-500">Monthly Sales</p>
              <p className="text-xl font-bold">{formatCurrency(summary?.month_sales || 0)}</p>
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-100 rounded-lg"><Users className="w-6 h-6 text-purple-600" /></div>
            <div>
              <p className="text-sm text-gray-500">Active Members</p>
              <p className="text-xl font-bold">{summary?.active_members || 0}</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Top 10 Products (Monthly)</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="text-left px-4 py-3 font-medium text-gray-600">#</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Product</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Quantity Sold</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Revenue</th>
            </tr>
          </thead>
          <tbody>
            {topProducts?.map((product: any, i: number) => (
              <tr key={product.product_id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-400">{i + 1}</td>
                <td className="px-4 py-3 font-medium">{product.name}</td>
                <td className="px-4 py-3 text-right">{product.quantity_sold}</td>
                <td className="px-4 py-3 text-right">{formatCurrency(product.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
