'use client'

import { useQuery } from '@tanstack/react-query'
import { dashboardAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { useState } from 'react'
import {
  TrendingUp, ShoppingCart, Package, Users,
  AlertTriangle, DollarSign, Brain, Truck,
  BarChart3, Clock, Target,
} from 'lucide-react'

export default function DashboardPage() {
  const [aiQuery, setAiQuery] = useState('')
  const [aiResponse, setAiResponse] = useState('')
  const [aiData, setAiData] = useState<any>(null)
  const [aiLoading, setAiLoading] = useState(false)

  const { data: summary } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => dashboardAPI.summary().then((r) => r.data),
    refetchInterval: 60000,
  })

  const { data: topProducts } = useQuery({
    queryKey: ['top-products'],
    queryFn: () => dashboardAPI.topProducts({ days: 30, limit: 5 }).then((r) => r.data),
  })

  const { data: revenueData } = useQuery({
    queryKey: ['revenue-chart'],
    queryFn: () => dashboardAPI.revenueChart({ days: 7 }).then((r) => r.data),
  })

  const { data: inventoryAlerts } = useQuery({
    queryKey: ['ai-inventory-alerts'],
    queryFn: () => dashboardAPI.aiInventoryAlerts().then((r) => r.data),
    refetchInterval: 120000,
  })

  const { data: trends } = useQuery({
    queryKey: ['ai-trends'],
    queryFn: () => dashboardAPI.aiTrends().then((r) => r.data),
  })

  const handleAiAsk = async (query?: string) => {
    const q = query || aiQuery
    if (!q.trim()) return
    setAiLoading(true)
    try {
      const res = await dashboardAPI.aiAsk(q)
      setAiResponse(res.data.answer)
      setAiData(res.data.data || null)
    } catch {
      setAiResponse('Sorry, I could not process your request.')
    } finally {
      setAiLoading(false)
      setAiQuery('')
    }
  }

  const stats = [
    { label: "Today's Sales", value: formatCurrency(summary?.today_sales || 0), icon: DollarSign, color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'Monthly Sales', value: formatCurrency(summary?.month_sales || 0), icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'Today Orders', value: summary?.today_orders || 0, icon: ShoppingCart, color: 'text-orange-600', bg: 'bg-orange-100' },
    { label: 'Active Members', value: summary?.active_members || 0, icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-100' },
    { label: 'Low Stock Items', value: summary?.low_stock_items || 0, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-100' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI-Powered Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            {new Date().toLocaleDateString('en-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {stats.map((stat, i) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label} className={`p-5 card-lift animate-fade-in-up stagger-${i + 1} opacity-0`} style={{animationFillMode: 'forwards'}}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{stat.label}</p>
                  <p className="text-xl font-bold mt-1 stat-value-animated">{stat.value}</p>
                </div>
                <div className={`p-2.5 rounded-lg ${stat.bg}`}>
                  <Icon className={`w-5 h-5 ${stat.color}`} />
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" style={{animation: 'fade-in-up 0.5s ease-out 0.3s both'}}>
        <Card className="p-6 lg:col-span-2 card-lift">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Brain className="w-5 h-5 text-blue-600" />
            AI Assistant
          </h3>
          <div className="space-y-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAiAsk()}
                placeholder="Ask anything about your business..."
                className="flex-1 px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
              <button
                onClick={() => handleAiAsk()}
                disabled={aiLoading}
                className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm font-medium disabled:opacity-50"
              >
                {aiLoading ? 'Thinking...' : 'Ask AI'}
              </button>
            </div>

            {aiResponse && (
              <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
                <div className="flex items-start gap-3">
                  <Brain className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm text-gray-800 leading-relaxed">{aiResponse}</p>
                    {aiData && Object.keys(aiData).length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {Object.entries(aiData).slice(0, 4).map(([key, val]: any) => (
                          <span key={key} className="text-xs bg-white px-2 py-1 rounded border text-gray-600">
                            {key.replace(/_/g, ' ')}: {typeof val === 'number' ? formatCurrency(val) : val}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Quick Questions</p>
              <div className="flex flex-wrap gap-2">
                {[
                  "Today's sales?",
                  "Best selling products?",
                  "How much profit this month?",
                  "Any inventory alerts?",
                  "How many members?",
                  "Vendor performance?",
                ].map((q) => (
                  <button
                    key={q}
                    onClick={() => handleAiAsk(q)}
                    className="px-3 py-1.5 bg-gray-100 text-gray-600 rounded-full text-xs hover:bg-gray-200 transition"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            AI Inventory Alerts
          </h3>
          <div className="space-y-4">
            {inventoryAlerts?.alerts ? (
              <>
                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center p-3 bg-red-50 rounded-lg">
                    <p className="text-2xl font-bold text-red-600">{inventoryAlerts.alerts.total_critical}</p>
                    <p className="text-xs text-gray-500 mt-1">Critical</p>
                  </div>
                  <div className="text-center p-3 bg-orange-50 rounded-lg">
                    <p className="text-2xl font-bold text-orange-600">{inventoryAlerts.alerts.nearly_out_of_stock}</p>
                    <p className="text-xs text-gray-500 mt-1">Nearly Out</p>
                  </div>
                  <div className="text-center p-3 bg-gray-100 rounded-lg">
                    <p className="text-2xl font-bold text-gray-600">{inventoryAlerts.alerts.out_of_stock}</p>
                    <p className="text-xs text-gray-500 mt-1">Out of Stock</p>
                  </div>
                </div>
                <p className="text-sm text-gray-600">{inventoryAlerts.alerts.message}</p>
              </>
            ) : (
              <p className="text-sm text-gray-400 text-center py-4">Loading inventory data...</p>
            )}

            {inventoryAlerts?.critical_items?.length > 0 && (
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase mb-2">Critical Items</p>
                <div className="space-y-2">
                  {inventoryAlerts.critical_items.slice(0, 3).map((item: any) => (
                    <div key={item.product_id} className="flex items-center justify-between text-sm bg-red-50 p-2 rounded">
                      <span className="font-medium text-red-800">{item.product_name}</span>
                      <span className="text-red-600">{item.days_until_stockout}d left</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            Top Selling Products (30 days)
          </h3>
          <div className="space-y-3">
            {topProducts?.map((product: any, i: number) => (
              <div key={product.product_id} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-gray-400 w-6">#{i + 1}</span>
                  <div>
                    <p className="font-medium text-sm text-gray-900">{product.name}</p>
                    <p className="text-xs text-gray-400">{product.sku}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-sm">{product.quantity_sold} units</p>
                  <p className="text-xs text-gray-500">{formatCurrency(product.revenue)}</p>
                </div>
              </div>
            ))}
            {(!topProducts || topProducts.length === 0) && (
              <p className="text-gray-400 text-center py-6 text-sm">No sales data yet</p>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-green-600" />
            AI Sales Predictions
          </h3>
          {trends?.top_forecasts?.length > 0 ? (
            <div className="space-y-3">
              {trends.top_forecasts.slice(0, 4).map((forecast: any, i: number) => (
                <div key={forecast.product_id} className="p-3 border rounded-lg hover:bg-gray-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-sm">{forecast.product_name}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      forecast.trend === 'increasing' ? 'bg-green-100 text-green-700' :
                      forecast.trend === 'decreasing' ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      {forecast.trend}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>Next month estimate: <strong className="text-gray-800">{forecast.next_month_estimate?.toFixed(0)} units</strong></span>
                    <span>Confidence: {(forecast.confidence * 100).toFixed(0)}%</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-center py-6 text-sm">Loading predictions...</p>
          )}
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-indigo-600" />
          7-Day Revenue Trend
        </h3>
        <div className="h-52 flex items-end gap-2">
          {revenueData?.map((day: any) => {
            const allRevenues = revenueData.map((d: any) => d.revenue)
            const maxRevenue = Math.max(...allRevenues, 1)
            const height = (day.revenue / maxRevenue) * 100
            return (
              <div key={day.date} className="flex-1 flex flex-col items-center gap-1 group relative">
                <div className="opacity-0 group-hover:opacity-100 transition bg-gray-800 text-white text-xs px-2 py-1 rounded absolute -top-8 whitespace-nowrap">
                  {formatCurrency(day.revenue)}
                </div>
                <div
                  className="w-full bg-gradient-to-t from-blue-500 to-blue-400 rounded-t"
                  style={{ height: `${Math.max(height, 2)}%` }}
                />
                <span className="text-xs text-gray-400 mt-1">
                  {new Date(day.date + 'T00:00:00').toLocaleDateString('en', { weekday: 'short' })}
                </span>
              </div>
            )
          })}
        </div>
        {revenueData && revenueData.length > 0 && (
          <div className="mt-4 flex items-center justify-between text-sm text-gray-500 border-t pt-3">
            <span>Total: {formatCurrency(revenueData.reduce((s: number, d: any) => s + d.revenue, 0))}</span>
            <span>Avg: {formatCurrency(revenueData.reduce((s: number, d: any) => s + d.revenue, 0) / revenueData.length)}</span>
          </div>
        )}
      </Card>
    </div>
  )
}
