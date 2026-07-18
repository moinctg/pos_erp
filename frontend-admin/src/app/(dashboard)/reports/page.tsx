'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { reportsAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import {
  BarChart3, DollarSign, ShoppingCart, Users, Package, TrendingUp,
  AlertTriangle, Calendar, Clock, FileText, Truck, UserCheck, Flame,
  TrendingDown, Repeat, CreditCard
} from 'lucide-react'

type Tab = 'overview' | 'sales' | 'products' | 'categories' | 'members' | 'inventory' | 'purchases' | 'profit' | 'cashiers'

const today = () => new Date().toISOString().split('T')[0]
const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString().split('T')[0]

export default function ReportsPage() {
  const [tab, setTab] = useState<Tab>('overview')
  const [days, setDays] = useState(30)
  const [startDate, setStartDate] = useState(daysAgo(30))
  const [endDate, setEndDate] = useState(today())

  const tabs: { key: Tab; label: string; icon: any }[] = [
    { key: 'overview', label: 'Overview', icon: BarChart3 },
    { key: 'sales', label: 'Sales', icon: DollarSign },
    { key: 'products', label: 'Products', icon: Package },
    { key: 'categories', label: 'Categories', icon: FileText },
    { key: 'members', label: 'Members', icon: Users },
    { key: 'inventory', label: 'Inventory', icon: AlertTriangle },
    { key: 'purchases', label: 'Purchases', icon: Truck },
    { key: 'profit', label: 'Profit/Loss', icon: TrendingUp },
    { key: 'cashiers', label: 'Cashiers', icon: UserCheck },
  ]

  const dateParams = { start_date: startDate, end_date: endDate }

  const overviewDailyComp = useQuery({
    queryKey: ['report-daily-comp'],
    queryFn: () => reportsAPI.dailyComparison().then(r => r.data),
  })
  const overviewSales = useQuery({
    queryKey: ['report-sales-overview', days],
    queryFn: () => reportsAPI.salesSummary({
      start_date: daysAgo(days),
    }).then(r => r.data),
  })
  const overviewInventory = useQuery({
    queryKey: ['report-inventory-overview'],
    queryFn: () => reportsAPI.inventorySummary().then(r => r.data),
  })
  const overviewTopProducts = useQuery({
    queryKey: ['report-top-products-overview', days],
    queryFn: () => reportsAPI.topSellingProducts({ days, limit: 5 }).then(r => r.data),
  })

  const salesDateWise = useQuery({
    queryKey: ['report-sales-date', startDate, endDate],
    queryFn: () => reportsAPI.salesDateWise(dateParams).then(r => r.data),
  })
  const salesPayment = useQuery({
    queryKey: ['report-sales-payment', startDate, endDate],
    queryFn: () => reportsAPI.salesByPayment(dateParams).then(r => r.data),
  })
  const salesHourly = useQuery({
    queryKey: ['report-sales-hourly', startDate, endDate],
    queryFn: () => reportsAPI.salesHourly(dateParams).then(r => r.data),
  })

  const productSales = useQuery({
    queryKey: ['report-product-sales', startDate, endDate],
    queryFn: () => reportsAPI.productSales(dateParams).then(r => r.data),
  })
  const topProducts = useQuery({
    queryKey: ['report-top-products', days],
    queryFn: () => reportsAPI.topSellingProducts({ days, limit: 20 }).then(r => r.data),
  })
  const lowStock = useQuery({
    queryKey: ['report-low-stock'],
    queryFn: () => reportsAPI.lowStockProducts({ limit: 20 }).then(r => r.data),
  })
  const expiring = useQuery({
    queryKey: ['report-expiring'],
    queryFn: () => reportsAPI.expiringProducts({ days: 30 }).then(r => r.data),
  })

  const categorySales = useQuery({
    queryKey: ['report-category-sales', startDate, endDate],
    queryFn: () => reportsAPI.categorySales(dateParams).then(r => r.data),
  })

  const memberPurchases = useQuery({
    queryKey: ['report-member-purchases', startDate, endDate],
    queryFn: () => reportsAPI.memberPurchases(dateParams).then(r => r.data),
  })
  const memberSummary = useQuery({
    queryKey: ['report-member-summary'],
    queryFn: () => reportsAPI.memberSummary().then(r => r.data),
  })

  const stockMovements = useQuery({
    queryKey: ['report-stock-movements', startDate, endDate],
    queryFn: () => reportsAPI.stockMovements(dateParams).then(r => r.data),
  })

  const purchaseSummary = useQuery({
    queryKey: ['report-purchase-summary', startDate, endDate],
    queryFn: () => reportsAPI.purchaseSummary(dateParams).then(r => r.data),
  })
  const vendorPurchases = useQuery({
    queryKey: ['report-vendor-purchases', startDate, endDate],
    queryFn: () => reportsAPI.purchasesByVendor(dateParams).then(r => r.data),
  })

  const profitLoss = useQuery({
    queryKey: ['report-profit-loss', startDate, endDate],
    queryFn: () => reportsAPI.profitLoss(dateParams).then(r => r.data),
  })

  const cashierPerf = useQuery({
    queryKey: ['report-cashier-perf', startDate, endDate],
    queryFn: () => reportsAPI.cashierPerformance(dateParams).then(r => r.data),
  })

  const DateRangePicker = () => (
    <div className="flex items-center gap-2 flex-wrap">
      <Calendar className="w-4 h-4 text-gray-400" />
      <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
        className="px-2 py-1 border rounded text-xs" />
      <span className="text-gray-400">to</span>
      <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
        className="px-2 py-1 border rounded text-xs" />
      {[7, 30, 90].map(d => (
        <button key={d} onClick={() => { setStartDate(daysAgo(d)); setEndDate(today()); setDays(d) }}
          className={`px-2 py-1 rounded text-xs font-medium ${days === d && startDate === daysAgo(d) ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
          {d}d
        </button>
      ))}
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1 flex-wrap">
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

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg"><DollarSign className="w-5 h-5 text-green-600" /></div>
                <div>
                  <p className="text-xs text-gray-500">Today Revenue</p>
                  <p className="text-xl font-bold">{formatCurrency(overviewDailyComp.data?.today?.revenue || 0)}</p>
                  <p className="text-xs text-gray-400">{overviewDailyComp.data?.today?.orders || 0} orders</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg"><TrendingUp className="w-5 h-5 text-blue-600" /></div>
                <div>
                  <p className="text-xs text-gray-500">Week Revenue</p>
                  <p className="text-xl font-bold">{formatCurrency(overviewDailyComp.data?.this_week?.revenue || 0)}</p>
                  <p className="text-xs text-gray-400">{overviewDailyComp.data?.this_week?.orders || 0} orders</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg"><Package className="w-5 h-5 text-purple-600" /></div>
                <div>
                  <p className="text-xs text-gray-500">Inventory Value</p>
                  <p className="text-xl font-bold">{formatCurrency(overviewInventory.data?.inventory_value || 0)}</p>
                  <p className="text-xs text-gray-400">{overviewInventory.data?.total_products || 0} products</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-100 rounded-lg"><AlertTriangle className="w-5 h-5 text-yellow-600" /></div>
                <div>
                  <p className="text-xs text-gray-500">Low Stock Items</p>
                  <p className="text-xl font-bold text-yellow-600">{overviewInventory.data?.low_stock || 0}</p>
                  <p className="text-xs text-red-500">{overviewInventory.data?.out_of_stock || 0} out of stock</p>
                </div>
              </div>
            </Card>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-4">
              <p className="text-xs text-gray-500 mb-2">vs Yesterday</p>
              <p className="text-sm">
                Revenue: {formatCurrency(overviewDailyComp.data?.today?.revenue || 0)} vs {formatCurrency(overviewDailyComp.data?.yesterday?.revenue || 0)}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-gray-500 mb-2">vs Last Week</p>
              <p className="text-sm">
                Revenue: {formatCurrency(overviewDailyComp.data?.this_week?.revenue || 0)} vs {formatCurrency(overviewDailyComp.data?.last_week?.revenue || 0)}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-gray-500 mb-2">Avg Order (30d)</p>
              <p className="text-lg font-bold">{formatCurrency(overviewSales.data?.avg_order_value || 0)}</p>
            </Card>
          </div>
          {overviewTopProducts.data?.length > 0 && (
            <Card>
              <div className="p-4 border-b font-semibold text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-600" /> Top 5 Products
              </div>
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead><tr className="bg-gray-50">
                    <th className="text-left px-4 py-2 text-xs text-gray-500">#</th>
                    <th className="text-left px-4 py-2 text-xs text-gray-500">Product</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Qty Sold</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Revenue</th>
                  </tr></thead>
                  <tbody>
                    {overviewTopProducts.data.map((p: any, i: number) => (
                      <tr key={p.id} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-2 text-xs text-gray-400">{i + 1}</td>
                        <td className="px-4 py-2"><span className="font-medium">{p.name}</span> <span className="text-xs text-gray-400">{p.sku}</span></td>
                        <td className="px-4 py-2 text-right">{p.total_quantity}</td>
                        <td className="px-4 py-2 text-right font-medium">{formatCurrency(p.total_revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {tab === 'sales' && (
        <div className="space-y-6">
          <DateRangePicker />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {salesDateWise.data?.length > 0 && (
              <>
                <Card className="p-4"><p className="text-xs text-gray-500">Total Revenue</p>
                  <p className="text-xl font-bold">{formatCurrency(salesDateWise.data.reduce((s: number, d: any) => s + d.total_revenue, 0))}</p></Card>
                <Card className="p-4"><p className="text-xs text-gray-500">Total Orders</p>
                  <p className="text-xl font-bold">{salesDateWise.data.reduce((s: number, d: any) => s + d.total_orders, 0)}</p></Card>
                <Card className="p-4"><p className="text-xs text-gray-500">Total Discount</p>
                  <p className="text-xl font-bold text-red-500">{formatCurrency(salesDateWise.data.reduce((s: number, d: any) => s + d.total_discount, 0))}</p></Card>
              </>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <div className="p-4 border-b font-semibold text-sm">Date-wise Sales</div>
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="data-table">
                  <thead><tr className="bg-gray-50">
                    <th className="text-left px-4 py-2 text-xs text-gray-500">Date</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Orders</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Discount</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Revenue</th>
                  </tr></thead>
                  <tbody>
                    {(salesDateWise.data || []).map((d: any) => (
                      <tr key={d.date} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-2 text-xs">{d.date}</td>
                        <td className="px-4 py-2 text-right">{d.total_orders}</td>
                        <td className="px-4 py-2 text-right text-red-500">{formatCurrency(d.total_discount)}</td>
                        <td className="px-4 py-2 text-right font-medium">{formatCurrency(d.total_revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <Card>
              <div className="p-4 border-b font-semibold text-sm">By Payment Method</div>
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead><tr className="bg-gray-50">
                    <th className="text-left px-4 py-2 text-xs text-gray-500">Method</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Count</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Total</th>
                  </tr></thead>
                  <tbody>
                    {(salesPayment.data || []).map((p: any) => (
                      <tr key={p.method} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-2 capitalize">{(p.method || '').replace(/_/g, ' ')}</td>
                        <td className="px-4 py-2 text-right">{p.count}</td>
                        <td className="px-4 py-2 text-right font-medium">{formatCurrency(p.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
          {salesHourly.data?.length > 0 && (
            <Card>
              <div className="p-4 border-b font-semibold text-sm flex items-center gap-2">
                <Clock className="w-4 h-4" /> Hourly Sales Pattern
              </div>
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead><tr className="bg-gray-50">
                    <th className="text-left px-4 py-2 text-xs text-gray-500">Hour</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Orders</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Revenue</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Avg Order</th>
                  </tr></thead>
                  <tbody>
                    {salesHourly.data.map((h: any) => (
                      <tr key={h.hour} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-2 text-xs">{String(h.hour).padStart(2, '0')}:00</td>
                        <td className="px-4 py-2 text-right">{h.total_orders}</td>
                        <td className="px-4 py-2 text-right font-medium">{formatCurrency(h.total_revenue)}</td>
                        <td className="px-4 py-2 text-right">{formatCurrency(h.avg_order)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {tab === 'products' && (
        <div className="space-y-6">
          <DateRangePicker />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <div className="p-4 border-b font-semibold text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-600" /> Product Sales (with profit)
              </div>
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="data-table">
                  <thead><tr className="bg-gray-50">
                    <th className="text-left px-4 py-2 text-xs text-gray-500">Product</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Qty</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Revenue</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Profit</th>
                  </tr></thead>
                  <tbody>
                    {(productSales.data || []).map((p: any) => (
                      <tr key={p.id} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-2">
                          <div className="font-medium">{p.name}</div>
                          <div className="text-xs text-gray-400">{p.sku} | {p.category || '-'}</div>
                        </td>
                        <td className="px-4 py-2 text-right">{p.total_quantity}</td>
                        <td className="px-4 py-2 text-right font-medium">{formatCurrency(p.total_revenue)}</td>
                        <td className="px-4 py-2 text-right">
                          <span className={p.profit >= 0 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                            {formatCurrency(p.profit)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <div className="space-y-4">
              <Card>
                <div className="p-4 border-b font-semibold text-sm flex items-center gap-2">
                  <Flame className="w-4 h-4 text-orange-600" /> Low Stock Alert
                </div>
                <div className="overflow-x-auto max-h-44 overflow-y-auto">
                  <table className="data-table">
                    <thead><tr className="bg-gray-50">
                      <th className="text-left px-4 py-2 text-xs text-gray-500">Product</th>
                      <th className="text-right px-4 py-2 text-xs text-gray-500">Stock</th>
                      <th className="text-right px-4 py-2 text-xs text-gray-500">Min</th>
                    </tr></thead>
                    <tbody>
                      {(lowStock.data || []).map((p: any) => (
                        <tr key={p.id} className="border-b hover:bg-gray-50">
                          <td className="px-4 py-2 text-xs">
                            <div>{p.name}</div>
                            <div className="text-gray-400">{p.sku}</div>
                          </td>
                          <td className="px-4 py-2 text-right font-bold text-red-500">{p.current_stock}</td>
                          <td className="px-4 py-2 text-right text-gray-500">{p.min_stock}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
              {expiring.data?.length > 0 && (
                <Card>
                  <div className="p-4 border-b font-semibold text-sm flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-yellow-600" /> Expiring Soon (30 days)
                  </div>
                  <div className="overflow-x-auto max-h-44 overflow-y-auto">
                    <table className="data-table">
                      <thead><tr className="bg-gray-50">
                        <th className="text-left px-4 py-2 text-xs text-gray-500">Product</th>
                        <th className="text-right px-4 py-2 text-xs text-gray-500">Qty</th>
                        <th className="text-right px-4 py-2 text-xs text-gray-500">Expiry</th>
                      </tr></thead>
                      <tbody>
                        {expiring.data.map((b: any) => (
                          <tr key={b.id} className="border-b hover:bg-gray-50">
                            <td className="px-4 py-2 text-xs">
                              <div>{b.product_name}</div>
                              <div className="text-gray-400">Batch: {b.batch_number}</div>
                            </td>
                            <td className="px-4 py-2 text-right">{b.quantity}</td>
                            <td className="px-4 py-2 text-right text-yellow-600 font-medium">{b.expiry_date}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'categories' && (
        <div className="space-y-6">
          <DateRangePicker />
          <Card>
            <div className="p-4 border-b font-semibold text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" /> Category-wise Sales
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr className="bg-gray-50">
                  <th className="text-left px-4 py-2 text-xs text-gray-500">Category</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Orders</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Items Sold</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Revenue</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Avg Item Price</th>
                </tr></thead>
                <tbody>
                  {(categorySales.data || []).map((c: any) => (
                    <tr key={c.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2 font-medium">{c.name}</td>
                      <td className="px-4 py-2 text-right">{c.total_orders}</td>
                      <td className="px-4 py-2 text-right">{c.total_quantity}</td>
                      <td className="px-4 py-2 text-right font-medium">{formatCurrency(c.total_revenue)}</td>
                      <td className="px-4 py-2 text-right">{formatCurrency(c.avg_item_price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'members' && (
        <div className="space-y-6">
          <DateRangePicker />
          <div className="grid grid-cols-3 gap-4">
            <Card className="p-4"><p className="text-xs text-gray-500">Total Members</p>
              <p className="text-2xl font-bold">{memberSummary.data?.total || 0}</p></Card>
            <Card className="p-4"><p className="text-xs text-gray-500">Active</p>
              <p className="text-2xl font-bold text-green-600">{memberSummary.data?.active || 0}</p></Card>
            <Card className="p-4"><p className="text-xs text-gray-500">Pending</p>
              <p className="text-2xl font-bold text-yellow-600">{memberSummary.data?.pending || 0}</p></Card>
          </div>
          <Card>
            <div className="p-4 border-b font-semibold text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-600" /> Member Purchase History
            </div>
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="data-table">
                <thead><tr className="bg-gray-50">
                  <th className="text-left px-4 py-2 text-xs text-gray-500">Member</th>
                  <th className="text-left px-4 py-2 text-xs text-gray-500">Phone</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Orders</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Total Spent</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Avg Order</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Points</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Last Purchase</th>
                </tr></thead>
                <tbody>
                  {(memberPurchases.data || []).map((m: any) => (
                    <tr key={m.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2">
                        <div className="font-medium">{m.name}</div>
                        <div className="text-xs text-gray-400">{m.membership_number}</div>
                      </td>
                      <td className="px-4 py-2 text-xs">{m.phone}</td>
                      <td className="px-4 py-2 text-right">{m.total_orders}</td>
                      <td className="px-4 py-2 text-right font-medium">{formatCurrency(m.total_spent)}</td>
                      <td className="px-4 py-2 text-right">{formatCurrency(m.avg_order_value)}</td>
                      <td className="px-4 py-2 text-right">{m.points_earned}</td>
                      <td className="px-4 py-2 text-right text-xs text-gray-500">{m.last_purchase?.split('T')[0] || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="space-y-6">
          <DateRangePicker />
          <Card>
            <div className="p-4 border-b font-semibold text-sm flex items-center gap-2">
              <Repeat className="w-4 h-4 text-blue-600" /> Stock Movements
            </div>
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="data-table">
                <thead><tr className="bg-gray-50">
                  <th className="text-left px-4 py-2 text-xs text-gray-500">Date</th>
                  <th className="text-left px-4 py-2 text-xs text-gray-500">Product</th>
                  <th className="text-left px-4 py-2 text-xs text-gray-500">Type</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Qty</th>
                  <th className="text-left px-4 py-2 text-xs text-gray-500">Warehouse</th>
                  <th className="text-left px-4 py-2 text-xs text-gray-500">Notes</th>
                </tr></thead>
                <tbody>
                  {(stockMovements.data || []).map((s: any) => (
                    <tr key={s.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2 text-xs">{s.created_at?.split(' ')[0]}</td>
                      <td className="px-4 py-2">
                        <div>{s.product_name}</div>
                        <div className="text-xs text-gray-400">{s.sku}</div>
                      </td>
                      <td className="px-4 py-2">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          s.type === 'purchase' ? 'bg-green-100 text-green-800' :
                          s.type === 'sale' ? 'bg-blue-100 text-blue-800' :
                          s.type === 'adjustment' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>{s.type}</span>
                      </td>
                      <td className="px-4 py-2 text-right font-medium">{s.quantity}</td>
                      <td className="px-4 py-2 text-xs">{s.warehouse || '-'}</td>
                      <td className="px-4 py-2 text-xs text-gray-500">{s.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'purchases' && (
        <div className="space-y-6">
          <DateRangePicker />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="p-4"><p className="text-xs text-gray-500">Total POs</p>
              <p className="text-xl font-bold">{purchaseSummary.data?.total_pos || 0}</p></Card>
            <Card className="p-4"><p className="text-xs text-gray-500">Total Purchased</p>
              <p className="text-xl font-bold">{formatCurrency(purchaseSummary.data?.total_purchased || 0)}</p></Card>
            <Card className="p-4"><p className="text-xs text-gray-500">Received</p>
              <p className="text-xl font-bold text-green-600">{purchaseSummary.data?.received || 0}</p></Card>
            <Card className="p-4"><p className="text-xs text-gray-500">Pending</p>
              <p className="text-xl font-bold text-yellow-600">{purchaseSummary.data?.pending || 0}</p></Card>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <div className="p-4 border-b font-semibold text-sm">Purchase by Vendor</div>
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead><tr className="bg-gray-50">
                    <th className="text-left px-4 py-2 text-xs text-gray-500">Vendor</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Orders</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Total</th>
                  </tr></thead>
                  <tbody>
                    {(vendorPurchases.data || []).map((v: any) => (
                      <tr key={v.id} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-2 font-medium">{v.name}</td>
                        <td className="px-4 py-2 text-right">{v.total_orders}</td>
                        <td className="px-4 py-2 text-right font-medium">{formatCurrency(v.total_purchased)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <Card>
              <div className="p-4 border-b font-semibold text-sm">Daily Purchases</div>
              <div className="overflow-x-auto max-h-64 overflow-y-auto">
                <table className="data-table">
                  <thead><tr className="bg-gray-50">
                    <th className="text-left px-4 py-2 text-xs text-gray-500">Date</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Orders</th>
                    <th className="text-right px-4 py-2 text-xs text-gray-500">Total</th>
                  </tr></thead>
                  <tbody>
                    {(purchaseSummary.data?.daily || []).map((d: any) => (
                      <tr key={d.date} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-2 text-xs">{d.date}</td>
                        <td className="px-4 py-2 text-right">{d.orders}</td>
                        <td className="px-4 py-2 text-right font-medium">{formatCurrency(d.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'profit' && (
        <div className="space-y-6">
          <DateRangePicker />
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <Card className="p-4"><p className="text-xs text-gray-500">Revenue</p>
              <p className="text-xl font-bold">{formatCurrency(profitLoss.data?.total_revenue || 0)}</p></Card>
            <Card className="p-4"><p className="text-xs text-gray-500">COGS</p>
              <p className="text-xl font-bold text-red-500">{formatCurrency(profitLoss.data?.total_cost_of_goods || 0)}</p></Card>
            <Card className="p-4"><p className="text-xs text-gray-500">Gross Profit</p>
              <p className="text-xl font-bold text-green-600">{formatCurrency(profitLoss.data?.gross_profit || 0)}</p></Card>
            <Card className="p-4"><p className="text-xs text-gray-500">Profit Margin</p>
              <p className="text-xl font-bold">{profitLoss.data?.profit_margin || 0}%</p></Card>
            <Card className="p-4"><p className="text-xs text-gray-500">Total Purchases</p>
              <p className="text-xl font-bold">{formatCurrency(profitLoss.data?.total_purchases || 0)}</p></Card>
          </div>
        </div>
      )}

      {tab === 'cashiers' && (
        <div className="space-y-6">
          <DateRangePicker />
          <Card>
            <div className="p-4 border-b font-semibold text-sm flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-blue-600" /> Cashier Performance
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr className="bg-gray-50">
                  <th className="text-left px-4 py-2 text-xs text-gray-500">Cashier</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Orders</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Total Sales</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Avg Order</th>
                  <th className="text-right px-4 py-2 text-xs text-gray-500">Discounts Given</th>
                </tr></thead>
                <tbody>
                  {(cashierPerf.data || []).map((c: any) => (
                    <tr key={c.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2 font-medium">{c.name}</td>
                      <td className="px-4 py-2 text-right">{c.total_orders}</td>
                      <td className="px-4 py-2 text-right font-medium">{formatCurrency(c.total_sales)}</td>
                      <td className="px-4 py-2 text-right">{formatCurrency(c.avg_order_value)}</td>
                      <td className="px-4 py-2 text-right text-red-500">{formatCurrency(c.total_discounts)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
