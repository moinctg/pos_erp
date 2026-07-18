'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { budgetsAPI, accountingAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import { Plus, BarChart3, TrendingUp, TrendingDown, Minus } from 'lucide-react'

export default function BudgetsPage() {
  const queryClient = useQueryClient()
  const [fiscalYear, setFiscalYear] = useState(new Date().getFullYear())
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ account_id: '', month: '', budget_amount: 0, notes: '' })

  const { data: variance } = useQuery({
    queryKey: ['budget-variance', fiscalYear],
    queryFn: () => budgetsAPI.variance(fiscalYear).then(r => r.data),
  })

  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountingAPI.accounts().then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => budgetsAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budget-variance'] })
      setShowForm(false)
      toast.success('Budget created')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    createMutation.mutate({
      account_id: form.account_id,
      fiscal_year: fiscalYear,
      month: form.month ? parseInt(form.month) : null,
      budget_amount: form.budget_amount,
      notes: form.notes || null,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Budget Management</h1>
        <div className="flex items-center gap-3">
          <select value={fiscalYear} onChange={e => setFiscalYear(parseInt(e.target.value))}
            className="px-3 py-2 border rounded-lg text-sm outline-none">
            {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
            <Plus className="w-4 h-4" /> Set Budget
          </button>
        </div>
      </div>

      {showForm && (
        <Card className="p-6">
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Account *</label>
              <select value={form.account_id} onChange={e => setForm({ ...form, account_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" required>
                <option value="">Select account</option>
                {accounts?.map((a: any) => <option key={a.id} value={a.id}>{a.name} ({a.code})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Month (optional)</label>
              <select value={form.month} onChange={e => setForm({ ...form, month: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none">
                <option value="">Full Year</option>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>{new Date(2024, i).toLocaleString('en', { month: 'long' })}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Budget Amount *</label>
              <input type="number" step="0.01" value={form.budget_amount} onChange={e => setForm({ ...form, budget_amount: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" required />
            </div>
            <div className="md:col-span-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <input type="text" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
            </div>
            <div className="md:col-span-3 flex gap-2">
              <button type="submit" disabled={createMutation.isPending}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50">
                {createMutation.isPending ? 'Saving...' : 'Save Budget'}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Account</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Code</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Budget</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Actual</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Variance</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">%</th>
              </tr>
            </thead>
            <tbody>
              {variance?.items?.map((v: any) => (
                <tr key={v.account_id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{v.account_name}</td>
                  <td className="px-4 py-3 text-xs font-mono">{v.account_code}</td>
                  <td className="px-4 py-3 text-right font-medium">{formatCurrency(v.budget_amount)}</td>
                  <td className="px-4 py-3 text-right">{formatCurrency(v.actual_amount)}</td>
                  <td className={`px-4 py-3 text-right font-medium ${
                    v.variance >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>{formatCurrency(v.variance)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      v.variance_pct >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {v.variance_pct >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {Math.abs(v.variance_pct).toFixed(1)}%
                    </span>
                  </td>
                </tr>
              ))}
              {(!variance?.items || variance.items.length === 0) && (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400">No budgets set for this fiscal year</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
