'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { accountingAPI } from '@/lib/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import {
  BarChart3, BookOpen, TrendingUp, TrendingDown,
  DollarSign, Plus, Search, FileText, Wallet,
  Landmark, LineChart,
} from 'lucide-react'

type Tab = 'overview' | 'journal' | 'accounts' | 'trial' | 'ledger' | 'cashbook'

export default function AccountingPage() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<Tab>('overview')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [ledgerAccountId, setLedgerAccountId] = useState('')

  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
  const today = now.toISOString().split('T')[0]

  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountingAPI.accounts().then((r) => r.data),
  })

  const { data: pl } = useQuery({
    queryKey: ['profit-loss', dateFrom || monthStart, dateTo || today],
    queryFn: () => accountingAPI.profitLoss({ date_from: dateFrom || monthStart, date_to: dateTo || today }).then((r) => r.data),
  })

  const { data: bs } = useQuery({
    queryKey: ['balance-sheet'],
    queryFn: () => accountingAPI.balanceSheet().then((r) => r.data),
  })

  const { data: trial } = useQuery({
    queryKey: ['trial-balance'],
    queryFn: () => accountingAPI.trialBalance().then((r) => r.data),
    enabled: tab === 'trial',
  })

  const { data: ledger } = useQuery({
    queryKey: ['ledger', ledgerAccountId],
    queryFn: () => accountingAPI.ledger(ledgerAccountId).then((r) => r.data),
    enabled: tab === 'ledger' && !!ledgerAccountId,
  })

  const { data: journals } = useQuery({
    queryKey: ['journal-entries'],
    queryFn: () => accountingAPI.journalEntries({ limit: 30 }).then((r) => r.data),
    enabled: tab === 'journal',
  })

  const { data: cashBook } = useQuery({
    queryKey: ['cash-book'],
    queryFn: () => accountingAPI.cashBook({}).then((r) => r.data),
    enabled: tab === 'cashbook',
  })

  const seedMutation = useMutation({
    mutationFn: () => accountingAPI.seed(),
    onSuccess: (res) => { queryClient.invalidateQueries({ queryKey: ['accounts'] }); toast.success(res.data.message) },
  })

  const tabs = [
    { id: 'overview' as Tab, label: 'Overview', icon: BarChart3 },
    { id: 'journal' as Tab, label: 'Journal Entries', icon: BookOpen },
    { id: 'accounts' as Tab, label: 'Chart of Accounts', icon: Landmark },
    { id: 'trial' as Tab, label: 'Trial Balance', icon: LineChart },
    { id: 'ledger' as Tab, label: 'Ledger', icon: FileText },
    { id: 'cashbook' as Tab, label: 'Cash Book', icon: Wallet },
  ]

  const accountTypeLabels: Record<string, string> = {
    asset: 'Assets', liability: 'Liabilities', equity: 'Equity',
    revenue: 'Revenue', expense: 'Expenses',
  }

  const flatAccounts = (() => {
    if (!accounts) return []
    const flatten = (items: any[]): any[] => {
      const result: any[] = []
      for (const item of items) {
        result.push(item)
        if (item.children?.length) result.push(...flatten(item.children))
      }
      return result
    }
    return flatten(accounts)
  })()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Accounting</h1>
        <button onClick={() => seedMutation.mutate()}
          className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
          Seed Accounts
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {tabs.map((t) => {
          const Icon = t.icon
          return (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition ${
                tab === t.id ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100 border'
              }`}>
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          )
        })}
      </div>

      {tab === 'overview' && (
        <>
          <div className="flex items-center gap-4 mb-4">
            <div>
              <label className="text-xs text-gray-500">From</label>
              <input type="date" value={dateFrom || monthStart} onChange={(e) => setDateFrom(e.target.value)}
                className="ml-2 px-3 py-1.5 border rounded text-sm" />
            </div>
            <div>
              <label className="text-xs text-gray-500">To</label>
              <input type="date" value={dateTo || today} onChange={(e) => setDateTo(e.target.value)}
                className="ml-2 px-3 py-1.5 border rounded text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Total Revenue</p>
                  <p className="text-xl font-bold mt-1 text-green-600">{formatCurrency(pl?.total_revenue || 0)}</p>
                </div>
                <div className="p-2.5 bg-green-100 rounded-lg"><TrendingUp className="w-5 h-5 text-green-600" /></div>
              </div>
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Total Expenses</p>
                  <p className="text-xl font-bold mt-1 text-red-600">{formatCurrency(pl?.total_expenses || 0)}</p>
                </div>
                <div className="p-2.5 bg-red-100 rounded-lg"><TrendingDown className="w-5 h-5 text-red-600" /></div>
              </div>
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Gross Profit</p>
                  <p className="text-xl font-bold mt-1">{formatCurrency(pl?.gross_profit || 0)}</p>
                </div>
                <div className="p-2.5 bg-blue-100 rounded-lg"><DollarSign className="w-5 h-5 text-blue-600" /></div>
              </div>
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Net Profit</p>
                  <p className="text-xl font-bold mt-1">{formatCurrency(pl?.net_profit || 0)}</p>
                </div>
                <div className="p-2.5 bg-indigo-100 rounded-lg"><BarChart3 className="w-5 h-5 text-indigo-600" /></div>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Revenue Breakdown</h3>
              <div className="space-y-3">
                {pl?.revenue_items?.length > 0 ? pl.revenue_items.map((item: any) => (
                  <div key={item.account_id} className="flex justify-between py-2 border-b text-sm">
                    <span className="text-gray-600">{item.account_name} <span className="text-gray-400">({item.account_code})</span></span>
                    <span className="font-medium text-green-600">{formatCurrency(item.amount)}</span>
                  </div>
                )) : <p className="text-gray-400 text-sm">No revenue data for this period</p>}
                <div className="flex justify-between py-2 font-bold text-sm border-t">
                  <span>Total Revenue</span>
                  <span className="text-green-600">{formatCurrency(pl?.total_revenue || 0)}</span>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Expense Breakdown</h3>
              <div className="space-y-3">
                {pl?.expense_items?.length > 0 ? pl.expense_items.map((item: any) => (
                  <div key={item.account_id} className="flex justify-between py-2 border-b text-sm">
                    <span className="text-gray-600">{item.account_name} <span className="text-gray-400">({item.account_code})</span></span>
                    <span className="font-medium text-red-600">{formatCurrency(item.amount)}</span>
                  </div>
                )) : <p className="text-gray-400 text-sm">No expense data for this period</p>}
                <div className="flex justify-between py-2 font-bold text-sm border-t">
                  <span>Total Expenses</span>
                  <span className="text-red-600">{formatCurrency(pl?.total_expenses || 0)}</span>
                </div>
              </div>
            </Card>
          </div>

          <Card className="p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Balance Sheet</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <h4 className="text-sm font-medium text-gray-500 mb-3 uppercase">Assets</h4>
                <div className="space-y-2">
                  {bs?.asset_items?.map((item: any) => (
                    <div key={item.account_id} className="flex justify-between text-sm">
                      <span className="text-gray-600">{item.account_name}</span>
                      <span className="font-medium">{formatCurrency(item.amount)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-sm font-bold pt-2 border-t">
                    <span>Total Assets</span>
                    <span className="text-green-600">{formatCurrency(bs?.total_assets || 0)}</span>
                  </div>
                </div>
              </div>
              <div>
                <h4 className="text-sm font-medium text-gray-500 mb-3 uppercase">Liabilities</h4>
                <div className="space-y-2">
                  {bs?.liability_items?.map((item: any) => (
                    <div key={item.account_id} className="flex justify-between text-sm">
                      <span className="text-gray-600">{item.account_name}</span>
                      <span className="font-medium text-red-600">{formatCurrency(item.amount)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-sm font-bold pt-2 border-t">
                    <span>Total Liabilities</span>
                    <span className="text-red-600">{formatCurrency(bs?.total_liabilities || 0)}</span>
                  </div>
                </div>
              </div>
              <div>
                <h4 className="text-sm font-medium text-gray-500 mb-3 uppercase">Equity</h4>
                <div className="space-y-2">
                  {bs?.equity_items?.map((item: any) => (
                    <div key={item.account_id} className="flex justify-between text-sm">
                      <span className="text-gray-600">{item.account_name}</span>
                      <span className="font-medium">{formatCurrency(item.amount)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-sm font-bold pt-2 border-t">
                    <span>Total Equity</span>
                    <span className="text-blue-600">{formatCurrency(bs?.total_equity || 0)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t flex justify-between text-lg font-bold">
              <span>Net Worth</span>
              <span className={((bs?.total_assets || 0) - (bs?.total_liabilities || 0)) >= 0 ? 'text-green-600' : 'text-red-600'}>
                {formatCurrency((bs?.total_assets || 0) - (bs?.total_liabilities || 0))}
              </span>
            </div>
          </Card>
        </>
      )}

      {tab === 'journal' && (
        <Card>
          <div className="p-4 border-b flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Journal Entries</h3>
            <CreateJournalEntryModal accounts={flatAccounts} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Entry #</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Description</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Reference</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Accounts</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Debit</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Credit</th>
                </tr>
              </thead>
              <tbody>
                {journals?.map((je: any) => {
                  const totalDebit = je.lines?.reduce((s: number, l: any) => s + l.debit, 0) || 0
                  const totalCredit = je.lines?.reduce((s: number, l: any) => s + l.credit, 0) || 0
                  return (
                    <tr key={je.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs font-medium">{je.entry_number}</td>
                      <td className="px-4 py-3 text-xs">{je.entry_date}</td>
                      <td className="px-4 py-3 max-w-[200px] truncate">{je.description}</td>
                      <td className="px-4 py-3 text-xs text-gray-500">{je.reference_type || '-'}</td>
                      <td className="px-4 py-3 text-xs">
                        {je.lines?.map((l: any) => (
                          <div key={l.id}>{l.account_name} ({l.account_code})</div>
                        ))}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-green-600">
                        {totalDebit > 0 ? formatCurrency(totalDebit) : '-'}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-red-600">
                        {totalCredit > 0 ? formatCurrency(totalCredit) : '-'}
                      </td>
                    </tr>
                  )
                })}
                {(!journals || journals.length === 0) && (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-400">No journal entries</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'accounts' && (
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Chart of Accounts</h3>
          </div>
          {accounts?.map((group: any) => (
            <div key={group.id} className="mb-4">
              <h4 className="text-sm font-bold text-gray-700 uppercase mb-2">
                {group.name} ({group.code})
              </h4>
              {group.children?.length > 0 ? (
                <div className="ml-4 space-y-1">
                  {group.children.map((child: any) => (
                    <div key={child.id} className="flex items-center justify-between text-sm py-1 px-3 hover:bg-gray-50 rounded">
                      <span>
                        <span className="font-medium">{child.name}</span>
                        <span className="text-gray-400 ml-2">({child.code})</span>
                      </span>
                      <span className={`font-medium ${child.balance < 0 ? 'text-red-600' : 'text-gray-800'}`}>
                        {formatCurrency(child.balance)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="ml-4 text-sm text-gray-500">No sub-accounts</div>
              )}
            </div>
          ))}
        </Card>
      )}

      {tab === 'trial' && (
        <Card>
          <div className="p-4 border-b">
            <h3 className="font-semibold text-gray-900">Trial Balance</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Code</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Account</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Debit</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Credit</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Balance</th>
                </tr>
              </thead>
              <tbody>
                {trial?.items?.map((item: any) => (
                  <tr key={item.account_id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs">{item.account_code}</td>
                    <td className="px-4 py-3">{item.account_name}</td>
                    <td className="px-4 py-3 text-xs capitalize">{item.account_type}</td>
                    <td className="px-4 py-3 text-right">{item.debit > 0 ? formatCurrency(item.debit) : '-'}</td>
                    <td className="px-4 py-3 text-right">{item.credit > 0 ? formatCurrency(item.credit) : '-'}</td>
                    <td className={`px-4 py-3 text-right font-medium ${item.balance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {formatCurrency(item.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50 font-medium">
                <tr>
                  <td colSpan={3} className="px-4 py-3 text-right">Total</td>
                  <td className="px-4 py-3 text-right text-green-600">{formatCurrency(trial?.total_debit || 0)}</td>
                  <td className="px-4 py-3 text-right text-red-600">{formatCurrency(trial?.total_credit || 0)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>
      )}

      {tab === 'ledger' && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Account Ledger</h3>
          <div className="mb-4 max-w-md">
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Account</label>
            <select value={ledgerAccountId} onChange={(e) => setLedgerAccountId(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Choose an account...</option>
              {flatAccounts.map((a: any) => (
                <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
              ))}
            </select>
          </div>

          {ledger && (
            <>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="p-3 bg-gray-50 rounded-lg text-center">
                  <p className="text-xs text-gray-500">Account</p>
                  <p className="font-bold">{ledger.account_name}</p>
                  <p className="text-xs text-gray-400">{ledger.account_code}</p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg text-center">
                  <p className="text-xs text-gray-500">Opening Balance</p>
                  <p className="font-bold text-green-600">{formatCurrency(ledger.opening_balance)}</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg text-center">
                  <p className="text-xs text-gray-500">Closing Balance</p>
                  <p className="font-bold text-blue-600">{formatCurrency(ledger.closing_balance)}</p>
                </div>
              </div>

              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Entry #</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Description</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Debit</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Credit</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.entries?.map((e: any, i: number) => (
                    <tr key={i} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 text-xs">{e.date}</td>
                      <td className="px-4 py-3 font-mono text-xs">{e.entry_number}</td>
                      <td className="px-4 py-3">{e.description}</td>
                      <td className="px-4 py-3 text-right">{e.debit > 0 ? formatCurrency(e.debit) : '-'}</td>
                      <td className="px-4 py-3 text-right">{e.credit > 0 ? formatCurrency(e.credit) : '-'}</td>
                      <td className={`px-4 py-3 text-right font-medium ${e.balance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {formatCurrency(e.balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </Card>
      )}

      {tab === 'cashbook' && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Cash Book</h3>
          {cashBook ? (
            <>
              <div className="grid grid-cols-4 gap-4 mb-4">
                <div className="p-3 bg-blue-50 rounded-lg text-center">
                  <p className="text-xs text-gray-500">Opening</p>
                  <p className="font-bold">{formatCurrency(cashBook.opening_balance)}</p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg text-center">
                  <p className="text-xs text-gray-500">Receipts</p>
                  <p className="font-bold text-green-600">{formatCurrency(cashBook.total_receipts)}</p>
                </div>
                <div className="p-3 bg-red-50 rounded-lg text-center">
                  <p className="text-xs text-gray-500">Payments</p>
                  <p className="font-bold text-red-600">{formatCurrency(cashBook.total_payments)}</p>
                </div>
                <div className="p-3 bg-indigo-50 rounded-lg text-center">
                  <p className="text-xs text-gray-500">Closing</p>
                  <p className="font-bold">{formatCurrency(cashBook.closing_balance)}</p>
                </div>
              </div>

              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Description</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Debit (In)</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Credit (Out)</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {cashBook.entries?.map((e: any, i: number) => (
                    <tr key={i} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 text-xs">{e.date}</td>
                      <td className="px-4 py-3">{e.description}</td>
                      <td className="px-4 py-3 text-right text-green-600">{e.debit > 0 ? formatCurrency(e.debit) : '-'}</td>
                      <td className="px-4 py-3 text-right text-red-600">{e.credit > 0 ? formatCurrency(e.credit) : '-'}</td>
                      <td className="px-4 py-3 text-right font-medium">{formatCurrency(e.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <p className="text-gray-400 text-center py-8">No cash book data available. Seed accounts first.</p>
          )}
        </Card>
      )}
    </div>
  )
}

function CreateJournalEntryModal({ accounts }: { accounts: any[] }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    entry_date: new Date().toISOString().split('T')[0],
    description: '',
    reference_type: '',
    lines: [{ account_id: '', debit: 0, credit: 0, description: '' }],
  })

  const addLine = () => setForm({ ...form, lines: [...form.lines, { account_id: '', debit: 0, credit: 0, description: '' }] })
  const removeLine = (i: number) => setForm({ ...form, lines: form.lines.filter((_, idx) => idx !== i) })
  const updateLine = (i: number, field: string, val: any) => {
    const lines = [...form.lines]
    lines[i] = { ...lines[i], [field]: val }
    setForm({ ...form, lines })
  }

  const createMutation = useMutation({
    mutationFn: (data: any) => accountingAPI.createJournalEntry(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['journal-entries'] }); setOpen(false); toast.success('Journal entry posted') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const totalDebit = form.lines.reduce((s, l) => s + (l.debit || 0), 0)
  const totalCredit = form.lines.reduce((s, l) => s + (l.credit || 0), 0)
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01

  return (
    <>
      <button onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
        <Plus className="w-4 h-4" /> New Entry
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center pt-12">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[85vh] overflow-y-auto m-4">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-lg font-semibold">New Journal Entry</h3>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(form) }} className="p-6 space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
                  <input type="date" value={form.entry_date} onChange={(e) => setForm({ ...form, entry_date: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none" required />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                  <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none" required />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-sm">Journal Lines</h4>
                  <button type="button" onClick={addLine} className="text-sm text-blue-600">+ Add Line</button>
                </div>
                <table className="w-full text-sm border rounded-lg">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium">Account</th>
                      <th className="text-right px-3 py-2 font-medium w-28">Debit</th>
                      <th className="text-right px-3 py-2 font-medium w-28">Credit</th>
                      <th className="w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.lines.map((line, i) => (
                      <tr key={i} className="border-t">
                        <td className="px-3 py-2">
                          <select value={line.account_id} onChange={(e) => updateLine(i, 'account_id', e.target.value)}
                            className="w-full px-2 py-1.5 border rounded text-sm outline-none" required>
                            <option value="">Select account</option>
                            {accounts.map((a: any) => (
                              <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2">
                          <input type="number" min="0" step="0.01" value={line.debit || ''} onChange={(e) => updateLine(i, 'debit', +e.target.value)}
                            className="w-full px-2 py-1.5 border rounded text-sm text-right outline-none" />
                        </td>
                        <td className="px-3 py-2">
                          <input type="number" min="0" step="0.01" value={line.credit || ''} onChange={(e) => updateLine(i, 'credit', +e.target.value)}
                            className="w-full px-2 py-1.5 border rounded text-sm text-right outline-none" />
                        </td>
                        <td className="px-3 py-2">
                          {form.lines.length > 1 && (
                            <button type="button" onClick={() => removeLine(i)} className="text-red-500 text-xs">✕</button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-50">
                    <tr>
                      <td className="px-3 py-2 text-right font-medium">Total</td>
                      <td className={`px-3 py-2 text-right font-bold ${totalDebit > 0 ? 'text-green-600' : ''}`}>
                        {formatCurrency(totalDebit)}
                      </td>
                      <td className={`px-3 py-2 text-right font-bold ${totalCredit > 0 ? 'text-red-600' : ''}`}>
                        {formatCurrency(totalCredit)}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
                {!isBalanced && totalDebit + totalCredit > 0 && (
                  <p className="text-xs text-red-600 mt-1">Debit (₹{totalDebit.toFixed(2)}) ≠ Credit (₹{totalCredit.toFixed(2)}) — must balance</p>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={!isBalanced}
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                  Post Journal Entry
                </button>
                <button type="button" onClick={() => setOpen(false)}
                  className="px-6 py-2.5 border rounded-lg text-sm hover:bg-gray-50">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
