'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { reportsAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { BarChart3, DollarSign, ShoppingCart, Users, Package, TrendingUp, AlertTriangle } from 'lucide-react'

type Tab = 'sales' | 'products' | 'members' | 'inventory'

export default function ReportsPage() {
  const [tab, setTab] = useState<Tab>('sales')
  const [days, setDays] = useState(30)

  const salesQuery = useQuery({
    queryKey: ['report-sales', days],
    queryFn: () => reportsAPI.salesSummary({
      start_date: new Date(Date.now() - days * 86400000).toISOString().split('T')[0],
    }).then(r => r.data),
  })

  const salesByPaymentQuery = useQuery({
    queryKey: ['report-sales-payment', days],
    queryFn: () => reportsAPI.salesByPayment({
      start_date: new Date(Date.now() - days * 86400000).toISOString().split('T')[0],
    }).then(r => r.data),
  })

  const topProductsQuery = useQuery({
    queryKey: ['report-top-products', days],
    queryFn: () => reportsAPI.topSellingProducts({ days, limit: 10 }).then(r => r.data),
  })

  const productsByCategoryQuery = useQuery({
    queryKey: ['report-products-category'],
    queryFn: () => reportsAPI.productsByCategory().then(r => r.data),
  })

  const memberSummaryQuery = useQuery({
    queryKey: ['report-member-summary'],
    queryFn: () => reportsAPI.memberSummary().then(r => r.data),
  })

  const topMembersQuery = useQuery({
    queryKey: ['report-top-members'],
    queryFn: () => reportsAPI.topMembers({ limit: 10 }).then(r => r.data),
  })

  const inventoryQuery = useQuery({
    queryKey: ['report-inventory'],
    queryFn: () => reportsAPI.inventorySummary().then(r => r.data),
  })

  const tabs: { key: Tab; label: string; icon: any }[] = [
    { key: 'sales', label: 'Sales', icon: DollarSign },
    { key: 'products', label: 'Products', icon: Package },
    { key: 'members', label: 'Members', icon: Users },
    { key: 'inventory', label: 'Inventory', icon: BarChart3 },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition ${
                tab === t.key ? 'bg-white shadow text-blue-700' : 'text-gray-500 hover:text-gray-700'
              }`}>
              <t.icon className="w-4 h-4" />{t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'sales' && (
        <div className="space-y-6">
          <div className="flex items-center gap-2 mb-2">
            <label className="text-sm text-gray-600">Period:</label>
            {[7, 30, 90].map(d => (
              <button key={d} onClick={() => setDays(d)}
                className={`px-3 py-1 rounded-lg text-xs font-medium ${days === d ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                Last {d}d
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg"><DollarSign className="w-5 h-5 text-blue-600" /></div>
                <div>
                  <p className="text-xs text-gray-500">Total Revenue</p>
                  <p className="text-xl font-bold">{formatCurrency(salesQuery.data?.total_revenue || 0)}</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg"><ShoppingCart className="w-5 h-5 text-green-600" /></div>
                <div>
                  <p className="text-xs text-gray-500">Total Orders</p>
                  <p className="text-xl font-bold">{salesQuery.data?.total_orders || 0}</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg"><TrendingUp className="w-5 h-5 text-purple-600" /></div>
                <div>
                  <p className="text-xs text-gray-500">Avg Order Value</p>
                  <p className="text-xl font-bold">{formatCurrency(salesQuery.data?.avg_order_value || 0)}</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal-100 rounded-lg"><DollarSign className="w-5 h-5 text-teal-600" /></div>
                <div>
                  <p className="text-xs text-gray-500">Collected</p>
                  <p className="text-xl font-bold">{formatCurrency(salesQuery.data?.total_collected || 0)}</p>
                </div>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <div className="p-4 border-b font-semibold text-sm">Daily Sales (Last 30 Days)</div>
              <div className="overflow-x-auto max-h-64 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead><tr className="bg-gray-50">
                    <th className="text-left px-4 py-2 text-xs text-gray-500">Date</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Orders</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Revenue</th>
                  </tr></thead>
                  <tbody>
                    {(salesQuery.data?.daily || []).map((d: any) => (
                      <tr key={d.date} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-2 text-xs">{d.date}</td>
                        <td className="px-4 py-2 text-right">{d.orders}</td>
                        <td className="px-4 py-2 text-right font-medium">{formatCurrency(d.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card>
              <div className="p-4 border-b font-semibold text-sm">By Payment Method</div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="bg-gray-50">
                    <th className="text-left px-4 py-2 text-xs text-gray-500">Method</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Count</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Total</th>
                  </tr></thead>
                  <tbody>
                    {(salesByPaymentQuery.data || []).map((p: any) => (
                      <tr key={p.method} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-2 capitalize">{p.method.replace(/_/g, ' ')}</td>
                        <td className="px-4 py-2 text-right">{p.count}</td>
                        <td className="px-4 py-2 text-right font-medium">{formatCurrency(p.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <div className="p-4 border-b font-semibold text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600" /> Top Selling Products
            </div>
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-sm">
                <thead><tr className="bg-gray-50">
                  <th className="text-left px-4 py-2 text-xs text-gray-500">#</th>
                  <th className="text-left px-4 py-2 text-xs text-gray-500">Name</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Sold</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Revenue</th>
                </tr></thead>
                <tbody>
                  {(topProductsQuery.data || []).map((p: any, i: number) => (
                    <tr key={p.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2 text-xs text-gray-400">{i + 1}</td>
                      <td className="px-4 py-2">
                        <div className="font-medium">{p.name}</div>
                        <div className="text-xs text-gray-400">SKU: {p.sku}</div>
                      </td>
                      <td className="px-4 py-2 text-right font-medium">{p.total_quantity}</td>
                      <td className="px-4 py-2 text-right">{formatCurrency(p.total_revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <div className="p-4 border-b font-semibold text-sm flex items-center gap-2">
              <Package className="w-4 h-4 text-green-600" /> Products by Category
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="bg-gray-50">
                  <th className="text-left px-4 py-2 text-xs text-gray-500">Category</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Products</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Stock Value</th>
                </tr></thead>
                <tbody>
                  {(productsByCategoryQuery.data || []).map((c: any) => (
                    <tr key={c.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2 font-medium">{c.name}</td>
                      <td className="px-4 py-2 text-right">{c.total_products}</td>
                      <td className="px-4 py-2 text-right">{formatCurrency(c.stock_value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'members' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <Card className="p-4">
                <p className="text-xs text-gray-500">Total Members</p>
                <p className="text-2xl font-bold">{memberSummaryQuery.data?.total || 0}</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs text-gray-500">Active</p>
                <p className="text-2xl font-bold text-green-600">{memberSummaryQuery.data?.active || 0}</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs text-gray-500">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{memberSummaryQuery.data?.pending || 0}</p>
              </Card>
            </div>
            <Card className="p-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500">Total Purchases</p>
                  <p className="text-lg font-bold">{formatCurrency(memberSummaryQuery.data?.total_purchases || 0)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Total Contributions</p>
                  <p className="text-lg font-bold">{formatCurrency(memberSummaryQuery.data?.total_contributions || 0)}</p>
                </div>
              </div>
            </Card>
          </div>

          <Card>
            <div className="p-4 border-b font-semibold text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-600" /> Top Members by Purchase
            </div>
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-sm">
                <thead><tr className="bg-gray-50">
                  <th className="text-left px-4 py-2 text-xs text-gray-500">#</th>
                  <th className="text-left px-4 py-2 text-xs text-gray-500">Name</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Purchases</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Amount</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Points</th>
                </tr></thead>
                <tbody>
                  {(topMembersQuery.data || []).map((m: any, i: number) => (
                    <tr key={m.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2 text-xs text-gray-400">{i + 1}</td>
                      <td className="px-4 py-2 font-medium">{m.name}</td>
                      <td className="px-4 py-2 text-right">{m.purchase_count}</td>
                      <td className="px-4 py-2 text-right">{formatCurrency(m.total_purchases)}</td>
                      <td className="px-4 py-2 text-right">{m.loyalty_points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg"><Package className="w-5 h-5 text-blue-600" /></div>
                <div>
                  <p className="text-xs text-gray-500">Total Products</p>
                  <p className="text-xl font-bold">{inventoryQuery.data?.total_products || 0}</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-100 rounded-lg"><AlertTriangle className="w-5 h-5 text-yellow-600" /></div>
                <div>
                  <p className="text-xs text-gray-500">Low Stock</p>
                  <p className="text-xl font-bold text-yellow-600">{inventoryQuery.data?.low_stock || 0}</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-100 rounded-lg"><AlertTriangle className="w-5 h-5 text-red-600" /></div>
                <div>
                  <p className="text-xs text-gray-500">Out of Stock</p>
                  <p className="text-xl font-bold text-red-600">{inventoryQuery.data?.out_of_stock || 0}</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg"><DollarSign className="w-5 h-5 text-green-600" /></div>
                <div>
                  <p className="text-xs text-gray-500">Inventory Value</p>
                  <p className="text-xl font-bold">{formatCurrency(inventoryQuery.data?.inventory_value || 0)}</p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
