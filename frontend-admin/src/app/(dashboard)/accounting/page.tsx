'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { accountingAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { toast } from 'sonner'
import {
  BarChart3, BookOpen, TrendingUp, TrendingDown, DollarSign, FileText,
  Plus, Search, Edit3, Trash2, X, Check, RotateCcw, Lock, Unlock,
  Download, Calendar, ChevronRight, Building2, Receipt, Percent,
  AlertTriangle, RefreshCw, Eye, Printer, Copy,
} from 'lucide-react'
import { format } from 'date-fns'

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'accounts', label: 'Chart of Accounts', icon: BookOpen },
  { id: 'journal', label: 'Journal Entries', icon: FileText },
  { id: 'trial', label: 'Trial Balance', icon: TrendingUp },
  { id: 'ledger', label: 'Ledger', icon: BookOpen },
  { id: 'pnl', label: 'P&L', icon: TrendingDown },
  { id: 'balance-sheet', label: 'Balance Sheet', icon: BarChart3 },
  { id: 'cash-flow', label: 'Cash Flow', icon: DollarSign },
  { id: 'aging', label: 'Aging', icon: AlertTriangle },
  { id: 'ratios', label: 'Ratios', icon: Percent },
  { id: 'tax', label: 'Tax Rates', icon: Receipt },
  { id: 'fiscal', label: 'Fiscal Year', icon: Calendar },
]

export default function AccountingPage() {
  const [activeTab, setActiveTab] = useState('dashboard')
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold text-gray-900">Accounting</h1></div>
      <div className="flex gap-1 bg-white rounded-xl border p-1 overflow-x-auto">
        {TABS.map(t => {
          const Icon = t.icon
          return <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${activeTab === t.id ? 'bg-emerald-50 text-emerald-700' : 'text-gray-500 hover:text-gray-700'}`}>
            <Icon className="w-4 h-4" /> {t.label}
          </button>
        })}
      </div>
      {activeTab === 'dashboard' && <DashboardTab />}
      {activeTab === 'accounts' && <AccountsTab />}
      {activeTab === 'journal' && <JournalTab />}
      {activeTab === 'trial' && <TrialTab />}
      {activeTab === 'ledger' && <LedgerTab />}
      {activeTab === 'pnl' && <PnLTab />}
      {activeTab === 'balance-sheet' && <BalanceSheetTab />}
      {activeTab === 'cash-flow' && <CashFlowTab />}
      {activeTab === 'aging' && <AgingTab />}
      {activeTab === 'ratios' && <RatiosTab />}
      {activeTab === 'tax' && <TaxTab />}
      {activeTab === 'fiscal' && <FiscalTab />}
    </div>
  )
}

// ─── Dashboard ───────────────────────────────────────
function DashboardTab() {
  const { data: pl } = useQuery({ queryKey: ['pl-30'], queryFn: () => accountingAPI.profitLoss({ date_from: format(new Date(new Date().setDate(new Date().getDate() - 30)), 'yyyy-MM-dd'), date_to: format(new Date(), 'yyyy-MM-dd') }).then(r => r.data) })
  const { data: bs } = useQuery({ queryKey: ['bs'], queryFn: () => accountingAPI.balanceSheet().then(r => r.data) })
  const { data: ratios } = useQuery({ queryKey: ['ratios'], queryFn: () => accountingAPI.financialRatios().then(r => r.data) })
  const { data: aging } = useQuery({ queryKey: ['aging-ar'], queryFn: () => accountingAPI.agingReceivables().then(r => r.data) })

  const cards = [
    { label: 'Revenue (30d)', value: pl?.total_revenue || 0, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Expenses (30d)', value: pl?.total_expenses || 0, icon: TrendingDown, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Net Profit', value: pl?.net_profit || 0, icon: DollarSign, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Total Assets', value: bs?.total_assets || 0, icon: BarChart3, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Total Liabilities', value: bs?.total_liabilities || 0, icon: Building2, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Net Worth', value: bs?.net_worth || 0, icon: DollarSign, color: 'text-cyan-600', bg: 'bg-cyan-50' },
    { label: 'AR Outstanding', value: aging?.total_outstanding || 0, icon: AlertTriangle, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Current Ratio', value: ratios?.liquidity?.current_ratio || '-', icon: Percent, color: 'text-green-600', bg: 'bg-green-50' },
  ]
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map(c => {
        const Icon = c.icon; const isPct = c.label === 'Current Ratio'
        return <div key={c.label} className="bg-white rounded-xl border p-5">
          <div className={`w-10 h-10 rounded-lg ${c.bg} flex items-center justify-center mb-3`}><Icon className={`w-5 h-5 ${c.color}`} /></div>
          <p className="text-sm text-gray-500">{c.label}</p>
          <p className={`text-2xl font-bold text-gray-900 mt-1 ${isPct ? '' : ''}`}>{isPct ? c.value : formatCurrency(c.value as number)}</p>
        </div>
      })}
    </div>
  )
}

// ─── Accounts ────────────────────────────────────────
function AccountsTab() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false); const [editing, setEditing] = useState<any>(null); const [f, setF] = useState<any>({})
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const { data: accounts } = useQuery({ queryKey: ['accounts'], queryFn: () => accountingAPI.accounts().then(r => r.data) })
  const createMut = useMutation({
    mutationFn: (d: any) => editing ? accountingAPI.updateAccount(editing.id, d) : accountingAPI.createAccount(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['accounts'] }); setShowForm(false); setEditing(null); toast.success('Saved') },
  })
  const deleteMut = useMutation({ mutationFn: (id: string) => accountingAPI.deleteAccount(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['accounts'] }); toast.success('Deleted') } })

  const toggle = (id: string) => { const s = new Set(expanded); s.has(id) ? s.delete(id) : s.add(id); setExpanded(s) }

  const renderTree = (items: any[], depth = 0) => items?.map(a => {
    const hasChildren = a.children?.length > 0; const isExpanded = expanded.has(a.id)
    return <div key={a.id}>
      <div className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-sm" style={{ paddingLeft: 16 + depth * 20 }}>
        {hasChildren ? <button onClick={() => toggle(a.id)} className="p-0.5 text-gray-400">{isExpanded ? <ChevronRight className="w-3.5 h-3.5 rotate-90" /> : <ChevronRight className="w-3.5 h-3.5" />}</button>
          : <span className="w-4" />}
        <span className="font-mono text-xs text-gray-400 w-12">{a.code}</span>
        <span className="flex-1 font-medium">{a.name}</span>
        <span className={`text-xs px-2 py-0.5 rounded-full ${typeColors[a.account_type] || ''}`}>{a.account_type}</span>
        <span className="font-mono text-xs w-28 text-right">{formatCurrency(a.balance)}</span>
        <button onClick={() => { setEditing(a); setF(a); setShowForm(true) }} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><Edit3 className="w-3.5 h-3.5" /></button>
        <button onClick={() => { if (confirm('Delete?')) deleteMut.mutate(a.id) }} className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
      </div>
      {hasChildren && isExpanded && renderTree(a.children, depth + 1)}
    </div>
  })

  const typeColors: any = { asset: 'bg-green-100 text-green-700', liability: 'bg-orange-100 text-orange-700', equity: 'bg-purple-100 text-purple-700', revenue: 'bg-blue-100 text-blue-700', expense: 'bg-red-100 text-red-700' }

  return <div className="space-y-4">
    <div className="flex justify-end gap-2">
      <button onClick={() => accountingAPI.seed().then(() => { qc.invalidateQueries({ queryKey: ['accounts'] }); toast.success('Accounts seeded') })} className="px-3 py-2 border rounded-lg text-sm">Seed Default</button>
      <button onClick={() => { setEditing(null); setF({}); setShowForm(true) }} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm"><Plus className="w-4 h-4" /> Add Account</button>
    </div>
    {showForm && (
      <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-20" onClick={() => setShowForm(false)}>
        <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
          <div className="p-5 border-b"><h3 className="font-bold">{editing ? 'Edit' : 'New'} Account</h3></div>
          <div className="p-5 space-y-3">
            <input value={f.code || ''} onChange={e => setF({...f, code: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Code (e.g., 1500)" />
            <input value={f.name || ''} onChange={e => setF({...f, name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Name" />
            <select value={f.account_type || 'asset'} onChange={e => setF({...f, account_type: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="asset">Asset</option><option value="liability">Liability</option><option value="equity">Equity</option><option value="revenue">Revenue</option><option value="expense">Expense</option>
            </select>
            <button onClick={() => createMut.mutate(f)} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium">Save</button>
          </div>
        </div>
      </div>
    )}
    <div className="bg-white rounded-xl border divide-y text-sm">{renderTree(accounts)}</div>
  </div>
}

// ─── Journal Entries ─────────────────────────────────
function JournalTab() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false); const [editing, setEditing] = useState<any>(null)
  const [f, setF] = useState<any>({ entry_date: new Date().toISOString().substring(0, 10), description: '', lines: [{ account_id: '', debit: 0, credit: 0 }] })
  const [viewEntry, setViewEntry] = useState<any>(null)
  const [limit, setLimit] = useState(50)

  const { data: entries } = useQuery({ queryKey: ['journal', limit], queryFn: () => accountingAPI.journalEntries({ limit }).then(r => r.data) })
  const { data: accounts } = useQuery({ queryKey: ['accounts-flat'], queryFn: () => accountingAPI.accounts().then(r => r.data) })

  const flatAccounts = accounts ? flattenAccounts(accounts) : []
  const createMut = useMutation({
    mutationFn: (d: any) => editing ? accountingAPI.updateJournalEntry(editing.id, d) : accountingAPI.createJournalEntry(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['journal'] }); setShowForm(false); setEditing(null); setF({ entry_date: new Date().toISOString().substring(0, 10), description: '', lines: [{ account_id: '', debit: 0, credit: 0 }] }); toast.success('Saved') },
  })
  const deleteMut = useMutation({ mutationFn: (id: string) => accountingAPI.deleteJournalEntry(id).then(() => { qc.invalidateQueries({ queryKey: ['journal'] }); toast.success('Deleted') }) })
  const reverseMut = useMutation({ mutationFn: (id: string) => accountingAPI.reverseJournalEntry(id).then(() => { qc.invalidateQueries({ queryKey: ['journal'] }); toast.success('Reversed') }) })

  const totalDebit = f.lines.reduce((s: number, l: any) => s + (parseFloat(l.debit) || 0), 0)
  const totalCredit = f.lines.reduce((s: number, l: any) => s + (parseFloat(l.credit) || 0), 0)

  const addLine = () => setF({...f, lines: [...f.lines, { account_id: '', debit: 0, credit: 0 }]})
  const updLine = (i: number, key: string, val: any) => { const lines = [...f.lines]; lines[i] = {...lines[i], [key]: val}; setF({...f, lines}) }
  const rmLine = (i: number) => setF({...f, lines: f.lines.filter((_: any, idx: number) => idx !== i) })

  const openEdit = (e: any) => {
    setEditing(e)
    setF({
      entry_date: e.entry_date?.substring(0, 10) || new Date().toISOString().substring(0, 10),
      description: e.description || '',
      lines: e.lines?.map((l: any) => ({ account_id: l.account_id, debit: l.debit, credit: l.credit })) || [{ account_id: '', debit: 0, credit: 0 }],
    })
    setShowForm(true)
  }

  return <div className="space-y-4">
    <div className="flex justify-end">
      <select value={limit} onChange={e => setLimit(parseInt(e.target.value))} className="border rounded-lg px-3 py-2 text-sm mr-2">
        <option value={50}>Last 50</option><option value={100}>Last 100</option><option value={200}>Last 200</option>
      </select>
      <button onClick={() => { setEditing(null); setShowForm(true) }} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm"><Plus className="w-4 h-4" /> New Entry</button>
    </div>

    {showForm && (
      <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-10" onClick={() => setShowForm(false)}>
        <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
          <div className="p-5 border-b flex items-center justify-between"><h3 className="font-bold">{editing ? 'Edit' : 'New'} Journal Entry</h3><button onClick={() => setShowForm(false)}><X className="w-5 h-5" /></button></div>
          <div className="p-5 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <input type="date" value={f.entry_date} onChange={e => setF({...f, entry_date: e.target.value})} className="border rounded-lg px-3 py-2 text-sm" />
              <input value={f.description} onChange={e => setF({...f, description: e.target.value})} className="border rounded-lg px-3 py-2 text-sm" placeholder="Description" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between"><p className="text-xs font-medium text-gray-500">Journal Lines</p><button onClick={addLine} className="text-xs text-emerald-600">+ Add Line</button></div>
              {f.lines.map((line: any, i: number) => (
                <div key={i} className="flex items-center gap-2">
                  <select value={line.account_id} onChange={e => updLine(i, 'account_id', e.target.value)} className="flex-1 border rounded-lg px-3 py-2 text-sm">
                    <option value="">Select Account</option>
                    {flatAccounts.map((a: any) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
                  </select>
                  <input type="number" value={line.debit || ''} onChange={e => updLine(i, 'debit', parseFloat(e.target.value) || 0)} className="w-24 border rounded-lg px-3 py-2 text-sm" placeholder="Debit" />
                  <input type="number" value={line.credit || ''} onChange={e => updLine(i, 'credit', parseFloat(e.target.value) || 0)} className="w-24 border rounded-lg px-3 py-2 text-sm" placeholder="Credit" />
                  <button onClick={() => rmLine(i)} className="text-red-400"><X className="w-4 h-4" /></button>
                </div>
              ))}
              <div className="flex justify-end gap-4 text-sm font-mono pt-2 border-t">
                <span>Debit: ৳{totalDebit.toFixed(2)}</span>
                <span>Credit: ৳{totalCredit.toFixed(2)}</span>
                <span className={Math.abs(totalDebit - totalCredit) < 0.01 ? 'text-emerald-600' : 'text-red-500'}>
                  {Math.abs(totalDebit - totalCredit) < 0.01 ? 'Balanced' : `Diff: ৳${(totalDebit - totalCredit).toFixed(2)}`}
                </span>
              </div>
            </div>
            <button onClick={() => createMut.mutate(f)} disabled={Math.abs(totalDebit - totalCredit) >= 0.01}
              className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">Save Entry</button>
          </div>
        </div>
      </div>
    )}

    {viewEntry && (
      <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-20" onClick={() => setViewEntry(null)}>
        <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
          <div className="p-5 border-b flex items-center justify-between"><h3 className="font-bold">Entry {viewEntry.entry_number}</h3><button onClick={() => setViewEntry(null)}><X className="w-5 h-5" /></button></div>
          <div className="p-5 space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-2"><div><span className="text-gray-500">Date:</span> {viewEntry.entry_date}</div><div><span className="text-gray-500">Description:</span> {viewEntry.description}</div></div>
            <table className="w-full text-xs"><thead className="bg-gray-50"><tr><th className="text-left px-3 py-2">Account</th><th className="text-right px-3 py-2">Debit</th><th className="text-right px-3 py-2">Credit</th></tr></thead>
              <tbody className="divide-y">{viewEntry.lines?.map((l: any) => <tr key={l.id}><td className="px-3 py-2">{l.account_code} - {l.account_name}</td><td className="px-3 py-2 text-right font-mono">{l.debit > 0 ? formatCurrency(l.debit) : ''}</td><td className="px-3 py-2 text-right font-mono">{l.credit > 0 ? formatCurrency(l.credit) : ''}</td></tr>)}</tbody>
            </table>
            {viewEntry.is_reversed && <p className="text-xs text-red-500">This entry has been reversed</p>}
          </div>
        </div>
      </div>
    )}

    <div className="bg-white rounded-xl border overflow-x-auto">
      <table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs uppercase"><tr><th className="text-left px-4 py-3">Entry #</th><th className="text-left px-4 py-3">Date</th><th className="text-left px-4 py-3">Description</th><th className="text-left px-4 py-3">Lines</th><th className="text-left px-4 py-3">Total</th><th className="text-right px-4 py-3">Actions</th></tr></thead>
        <tbody className="divide-y">
          {entries?.map((e: any) => {
            const tDebit = e.lines?.reduce((s: number, l: any) => s + l.debit, 0) || 0
            return <tr key={e.id} className={`hover:bg-gray-50 ${e.is_reversed ? 'opacity-50' : ''}`}>
              <td className="px-4 py-3 font-mono text-xs">{e.entry_number}</td>
              <td className="px-4 py-3 text-xs">{e.entry_date}</td>
              <td className="px-4 py-3">{e.description}</td>
              <td className="px-4 py-3 text-xs text-gray-400">{e.lines?.length || 0}</td>
              <td className="px-4 py-3 font-mono text-xs">{formatCurrency(tDebit)}</td>
              <td className="px-4 py-3 text-right">
                <button onClick={() => setViewEntry(e)} className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg"><Eye className="w-4 h-4" /></button>
                {!e.is_reversed && <>
                  <button onClick={() => openEdit(e)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit3 className="w-4 h-4" /></button>
                  <button onClick={() => reverseMut.mutate(e.id)} className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg"><RotateCcw className="w-4 h-4" /></button>
                  <button onClick={() => { if (confirm('Delete entry?')) deleteMut.mutate(e.id) }} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                </>}
              </td>
            </tr>
          })}
        </tbody>
      </table>
    </div>
  </div>
}

// ─── Trial Balance ───────────────────────────────────
function TrialTab() {
  const [asOf, setAsOf] = useState(new Date().toISOString().substring(0, 10))
  const { data: tb } = useQuery({ queryKey: ['tb', asOf], queryFn: () => accountingAPI.trialBalance({ as_of_date: asOf }).then(r => r.data) })
  return <div className="space-y-4">
    <div className="flex items-center gap-2"><input type="date" value={asOf} onChange={e => setAsOf(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" /></div>
    <div className="bg-white rounded-xl border overflow-x-auto">
      <table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs uppercase"><tr><th className="text-left px-4 py-3">Code</th><th className="text-left px-4 py-3">Account</th><th className="text-left px-4 py-3">Type</th><th className="text-right px-4 py-3">Debit</th><th className="text-right px-4 py-3">Credit</th><th className="text-right px-4 py-3">Balance</th></tr></thead>
        <tbody className="divide-y">
          {tb?.items?.map((i: any) => <tr key={i.account_id} className="hover:bg-gray-50">
            <td className="px-4 py-3 font-mono text-xs">{i.account_code}</td>
            <td className="px-4 py-3 font-medium">{i.account_name}</td>
            <td className="px-4 py-3"><span className="text-xs px-2 py-0.5 rounded-full capitalize bg-gray-100 text-gray-600">{i.account_type}</span></td>
            <td className="px-4 py-3 text-right font-mono text-xs">{i.debit > 0 ? formatCurrency(i.debit) : ''}</td>
            <td className="px-4 py-3 text-right font-mono text-xs">{i.credit > 0 ? formatCurrency(i.credit) : ''}</td>
            <td className={`px-4 py-3 text-right font-mono text-xs font-bold ${i.balance >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>{formatCurrency(i.balance)}</td>
          </tr>)}
          <tr className="bg-gray-50 font-bold text-sm"><td colSpan={3} className="px-4 py-3 text-right">Total</td>
            <td className="px-4 py-3 text-right font-mono">{formatCurrency(tb?.total_debit || 0)}</td>
            <td className="px-4 py-3 text-right font-mono">{formatCurrency(tb?.total_credit || 0)}</td>
            <td></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
}

// ─── Ledger ──────────────────────────────────────────
function LedgerTab() {
  const [accountId, setAccountId] = useState(''); const [from, setFrom] = useState(''); const [to, setTo] = useState('')
  const { data: accounts } = useQuery({ queryKey: ['accounts-flat'], queryFn: () => accountingAPI.accounts().then(r => r.data) })
  const flatAccounts = accounts ? flattenAccounts(accounts) : []
  const { data: ledger } = useQuery({ queryKey: ['ledger', accountId, from, to], queryFn: () => accountingAPI.ledger(accountId, { date_from: from || undefined, date_to: to || undefined }).then(r => r.data), enabled: !!accountId })
  return <div className="space-y-4">
    <div className="flex items-center gap-2 flex-wrap">
      <select value={accountId} onChange={e => setAccountId(e.target.value)} className="border rounded-lg px-3 py-2 text-sm min-w-[200px]">
        <option value="">Select Account</option>
        {flatAccounts.map((a: any) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
      </select>
      <input type="date" value={from} onChange={e => setFrom(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" />
      <input type="date" value={to} onChange={e => setTo(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" />
    </div>
    {ledger && <div className="bg-white rounded-xl border">
      <div className="p-4 border-b flex items-center justify-between">
        <p className="font-bold">{ledger.account_code} - {ledger.account_name}</p>
        <p className="text-sm">Opening: {formatCurrency(ledger.opening_balance)} | Closing: <span className="font-bold">{formatCurrency(ledger.closing_balance)}</span></p>
      </div>
      <table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs uppercase"><tr><th className="text-left px-4 py-3">Date</th><th className="text-left px-4 py-3">Entry #</th><th className="text-left px-4 py-3">Description</th><th className="text-right px-4 py-3">Debit</th><th className="text-right px-4 py-3">Credit</th><th className="text-right px-4 py-3">Balance</th></tr></thead>
        <tbody className="divide-y">
          {ledger.entries?.map((e: any, i: number) => <tr key={i} className="hover:bg-gray-50">
            <td className="px-4 py-3 text-xs">{e.date}</td>
            <td className="px-4 py-3 font-mono text-xs">{e.entry_number}</td>
            <td className="px-4 py-3">{e.description}</td>
            <td className="px-4 py-3 text-right font-mono text-xs">{e.debit > 0 ? formatCurrency(e.debit) : ''}</td>
            <td className="px-4 py-3 text-right font-mono text-xs">{e.credit > 0 ? formatCurrency(e.credit) : ''}</td>
            <td className="px-4 py-3 text-right font-mono text-xs font-bold">{formatCurrency(e.balance)}</td>
          </tr>)}
        </tbody>
      </table>
    </div>}
  </div>
}

// ─── P&L ─────────────────────────────────────────────
function PnLTab() {
  const [from, setFrom] = useState(format(new Date(new Date().setDate(new Date().getDate() - 30)), 'yyyy-MM-dd'))
  const [to, setTo] = useState(format(new Date(), 'yyyy-MM-dd'))
  const { data: pl } = useQuery({ queryKey: ['pl', from, to], queryFn: () => accountingAPI.profitLoss({ date_from: from, date_to: to }).then(r => r.data) })
  const renderItem = (items: any[]) => items?.map((i: any) => <div key={i.account_id} className="flex justify-between px-4 py-2 text-sm hover:bg-gray-50"><span>{i.account_code} - {i.account_name}</span><span className="font-mono">{formatCurrency(i.amount)}</span></div>)
  return <div className="space-y-4">
    <div className="flex items-center gap-2"><input type="date" value={from} onChange={e => setFrom(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" /><input type="date" value={to} onChange={e => setTo(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" /></div>
    {pl && <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="bg-white rounded-xl border p-4"><h3 className="font-bold text-sm mb-3 text-emerald-600">Revenue</h3><div className="divide-y">{renderItem(pl.revenue_items)}</div><div className="flex justify-between px-4 py-2 font-bold border-t mt-2"><span>Total Revenue</span><span className="font-mono">{formatCurrency(pl.total_revenue)}</span></div></div>
      <div className="bg-white rounded-xl border p-4"><h3 className="font-bold text-sm mb-3 text-red-600">Expenses</h3><div className="divide-y">{renderItem(pl.expense_items)}</div><div className="flex justify-between px-4 py-2 font-bold border-t mt-2"><span>Total Expenses</span><span className="font-mono">{formatCurrency(pl.total_expenses)}</span></div></div>
      <div className="bg-white rounded-xl border p-4 space-y-3">
        <h3 className="font-bold text-sm mb-3">Summary</h3>
        <div className="flex justify-between text-sm"><span>Revenue</span><span className="font-mono text-emerald-600">{formatCurrency(pl.total_revenue)}</span></div>
        <div className="flex justify-between text-sm"><span>COGS</span><span className="font-mono text-amber-600">{formatCurrency(pl.cogs)}</span></div>
        <div className="flex justify-between text-sm"><span>Gross Profit</span><span className="font-mono">{formatCurrency(pl.gross_profit)}</span></div>
        <div className="flex justify-between text-sm"><span>Expenses</span><span className="font-mono text-red-500">{formatCurrency(pl.total_expenses)}</span></div>
        <div className="flex justify-between text-sm font-bold border-t pt-2"><span>Net Profit</span><span className={`font-mono ${pl.net_profit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>{formatCurrency(pl.net_profit)}</span></div>
      </div>
    </div>}
  </div>
}

// ─── Balance Sheet ───────────────────────────────────
function BalanceSheetTab() {
  const [asOf, setAsOf] = useState(new Date().toISOString().substring(0, 10))
  const { data: bs } = useQuery({ queryKey: ['bs', asOf], queryFn: () => accountingAPI.balanceSheet({ as_of_date: asOf }).then(r => r.data) })
  const renderItem = (items: any[]) => items?.map((i: any) => <div key={i.account_id} className="flex justify-between px-4 py-2 text-sm hover:bg-gray-50"><span>{i.account_code} - {i.account_name}</span><span className="font-mono">{formatCurrency(i.amount)}</span></div>)
  return <div className="space-y-4">
    <div className="flex items-center gap-2"><input type="date" value={asOf} onChange={e => setAsOf(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" /></div>
    {bs && <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="bg-white rounded-xl border p-4"><h3 className="font-bold text-sm mb-3 text-green-600">Assets</h3><div className="divide-y">{renderItem(bs.asset_items)}</div><div className="flex justify-between px-4 py-2 font-bold border-t mt-2"><span>Total Assets</span><span className="font-mono">{formatCurrency(bs.total_assets)}</span></div></div>
      <div className="bg-white rounded-xl border p-4"><h3 className="font-bold text-sm mb-3 text-orange-600">Liabilities</h3><div className="divide-y">{renderItem(bs.liability_items)}</div><div className="flex justify-between px-4 py-2 font-bold border-t mt-2"><span>Total Liabilities</span><span className="font-mono">{formatCurrency(bs.total_liabilities)}</span></div></div>
      <div className="bg-white rounded-xl border p-4 space-y-3">
        <h3 className="font-bold text-sm mb-3">Equity & Summary</h3>
        <div className="divide-y">{renderItem(bs.equity_items)}</div>
        <div className="flex justify-between text-sm font-bold border-t pt-2"><span>Total Equity</span><span className="font-mono">{formatCurrency(bs.total_equity)}</span></div>
        <div className="flex justify-between text-sm font-bold pt-2 border-t"><span>Net Worth</span><span className="font-mono text-emerald-600">{formatCurrency(bs.net_worth)}</span></div>
        <div className="text-xs text-gray-400 pt-2">Assets - Liabilities = {formatCurrency(bs.total_assets)} - {formatCurrency(bs.total_liabilities)} = {formatCurrency(bs.net_worth)}</div>
      </div>
    </div>}
  </div>
}

// ─── Cash Flow ───────────────────────────────────────
function CashFlowTab() {
  const [from, setFrom] = useState(format(new Date(new Date().setFullYear(new Date().getFullYear() - 1)), 'yyyy-MM-dd'))
  const [to, setTo] = useState(format(new Date(), 'yyyy-MM-dd'))
  const { data: cf } = useQuery({ queryKey: ['cf', from, to], queryFn: () => accountingAPI.cashFlow({ date_from: from, date_to: to }).then(r => r.data) })
  return <div className="space-y-4">
    <div className="flex items-center gap-2"><input type="date" value={from} onChange={e => setFrom(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" /><input type="date" value={to} onChange={e => setTo(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" /></div>
    {cf && <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {[cf.operating, cf.investing, cf.financing].map((section: any) => (
        <div key={section.category} className="bg-white rounded-xl border p-4">
          <h3 className="font-bold text-sm mb-3">{section.category}</h3>
          <div className="divide-y">{section.items?.map((item: any, i: number) => <div key={i} className="flex justify-between px-4 py-2 text-sm"><span>{item.label}</span><span className="font-mono">{formatCurrency(item.amount)}</span></div>)}</div>
          <div className="flex justify-between px-4 py-2 font-bold border-t mt-2"><span>Total</span><span className="font-mono">{formatCurrency(section.amount)}</span></div>
        </div>
      ))}
    </div>}
    {cf && <div className="grid grid-cols-3 gap-4">
      {[
        { label: 'Opening Balance', value: cf.opening_balance },
        { label: 'Net Cash Flow', value: cf.net_cash_flow },
        { label: 'Closing Balance', value: cf.closing_balance },
      ].map(s => <div key={s.label} className="bg-white rounded-xl border p-4 text-center">
        <p className="text-sm text-gray-500">{s.label}</p>
        <p className={`text-2xl font-bold mt-1 ${s.value >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>{formatCurrency(s.value)}</p>
      </div>)}
    </div>}
  </div>
}

// ─── Aging ───────────────────────────────────────────
function AgingTab() {
  const [sub, setSub] = useState('ar')
  const { data: ar } = useQuery({ queryKey: ['aging-ar'], queryFn: () => accountingAPI.agingReceivables().then(r => r.data) })
  const { data: ap } = useQuery({ queryKey: ['aging-ap'], queryFn: () => accountingAPI.agingPayables().then(r => r.data) })
  const data = sub === 'ar' ? ar : ap
  const buckets = data?.aging_summary || {}
  return <div className="space-y-4">
    <div className="flex gap-2"><button onClick={() => setSub('ar')} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${sub === 'ar' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-500'}`}>Receivables (AR)</button><button onClick={() => setSub('ap')} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${sub === 'ap' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-500'}`}>Payables (AP)</button></div>
    <div className="grid grid-cols-4 gap-3">
      {Object.entries(buckets).map(([k, v]: any) => <div key={k} className="bg-white rounded-xl border p-4 text-center"><p className="text-xs text-gray-400">{k}</p><p className="text-lg font-bold mt-1">{formatCurrency(v)}</p></div>)}
    </div>
    <div className="bg-white rounded-xl border overflow-x-auto">
      <table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs uppercase"><tr><th className="text-left px-4 py-3">Name</th><th className="text-left px-4 py-3">Code</th><th className="text-left px-4 py-3">Phone</th><th className="text-right px-4 py-3">Outstanding</th><th className="text-right px-4 py-3">Days</th><th className="text-left px-4 py-3">Bucket</th></tr></thead>
        <tbody className="divide-y">
          {data?.items?.map((i: any) => <tr key={i.id} className="hover:bg-gray-50">
            <td className="px-4 py-3 font-medium">{i.name}</td>
            <td className="px-4 py-3 font-mono text-xs">{i.code}</td>
            <td className="px-4 py-3 text-xs">{i.phone}</td>
            <td className="px-4 py-3 text-right font-mono text-xs">{formatCurrency(i.outstanding)}</td>
            <td className="px-4 py-3 text-right text-xs">{i.days_overdue}</td>
            <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full ${
              i.bucket === '0-30 days' ? 'bg-green-100 text-green-700' :
              i.bucket === '31-60 days' ? 'bg-yellow-100 text-yellow-700' :
              i.bucket === '61-90 days' ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'
            }`}>{i.bucket}</span></td>
          </tr>)}
        </tbody>
      </table>
    </div>
  </div>
}

// ─── Financial Ratios ────────────────────────────────
function RatiosTab() {
  const { data: r } = useQuery({ queryKey: ['ratios'], queryFn: () => accountingAPI.financialRatios().then(r => r.data) })
  if (!r) return <div className="text-center py-8 text-gray-400">Loading...</div>
  const sections = [
    { title: 'Liquidity', color: 'text-blue-600', bg: 'bg-blue-50', items: [
      { label: 'Current Ratio', value: r.liquidity?.current_ratio },
      { label: 'Quick Ratio', value: r.liquidity?.quick_ratio },
      { label: 'Working Capital', value: r.liquidity?.working_capital, isCurrency: true },
      { label: 'Interpretation', value: r.liquidity?.interpretation, full: true },
    ]},
    { title: 'Solvency', color: 'text-purple-600', bg: 'bg-purple-50', items: [
      { label: 'Debt to Equity', value: r.solvency?.debt_to_equity },
      { label: 'Interpretation', value: r.solvency?.interpretation, full: true },
    ]},
    { title: 'Profitability', color: 'text-emerald-600', bg: 'bg-emerald-50', items: [
      { label: 'Net Profit Margin', value: r.profitability?.net_profit_margin_pct, suffix: '%' },
      { label: 'Return on Equity', value: r.profitability?.return_on_equity_pct, suffix: '%' },
      { label: 'Net Profit', value: r.profitability?.net_profit, isCurrency: true },
      { label: 'Total Revenue', value: r.profitability?.total_revenue, isCurrency: true },
    ]},
  ]
  return <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
    {sections.map(s => <div key={s.title} className="bg-white rounded-xl border p-4">
      <h3 className={`font-bold text-sm mb-3 ${s.color}`}>{s.title}</h3>
      <div className="space-y-2">
        {s.items.map((item: any) => <div key={item.label} className={`flex ${item.full ? 'flex-col' : 'justify-between'} text-sm ${item.full ? '' : ''}`}>
          <span className="text-gray-500 text-xs">{item.label}</span>
          {!item.full && <span className={`font-mono font-bold ${item.isCurrency ? '' : ''}`}>
            {item.value != null ? item.isCurrency ? formatCurrency(item.value) : `${item.value}${item.suffix || ''}` : 'N/A'}
          </span>}
          {item.full && <span className="text-xs text-gray-600 mt-0.5">{item.value}</span>}
        </div>)}
      </div>
    </div>)}
    <div className="md:col-span-3 bg-white rounded-xl border p-4">
      <h3 className="font-bold text-sm mb-3">Summary</h3>
      <div className="grid grid-cols-3 gap-4 text-sm">
        {Object.entries(r.summary || {}).map(([k, v]: any) => <div key={k}><span className="text-gray-500 capitalize">{k.replace('_', ' ')}</span><p className="font-bold font-mono mt-1">{formatCurrency(v)}</p></div>)}
      </div>
    </div>
  </div>
}

// ─── Tax Rates ───────────────────────────────────────
function TaxTab() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false); const [editing, setEditing] = useState<any>(null); const [f, setF] = useState<any>({})
  const [typeFilter, setTypeFilter] = useState('')
  const { data: rates } = useQuery({ queryKey: ['tax-rates', typeFilter], queryFn: () => accountingAPI.taxRates({ type: typeFilter || undefined }).then(r => r.data) })
  const createMut = useMutation({
    mutationFn: (d: any) => editing ? accountingAPI.updateTaxRate(editing.id, d) : accountingAPI.createTaxRate(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tax-rates'] }); setShowForm(false); setEditing(null); toast.success('Saved') },
  })
  const deleteMut = useMutation({ mutationFn: (id: string) => accountingAPI.deleteTaxRate(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['tax-rates'] }); toast.success('Deleted') } })
  return <div className="space-y-4">
    <div className="flex items-center justify-between">
      <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm"><option value="">All Types</option><option value="sales">Sales</option><option value="purchase">Purchase</option><option value="withholding">Withholding</option></select>
      <button onClick={() => { setEditing(null); setF({}); setShowForm(true) }} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm"><Plus className="w-4 h-4" /> Add Tax Rate</button>
    </div>
    {showForm && (
      <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-20" onClick={() => setShowForm(false)}>
        <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
          <div className="p-5 border-b"><h3 className="font-bold">Tax Rate</h3></div>
          <div className="p-5 space-y-3">
            <input value={f.name || ''} onChange={e => setF({...f, name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Name" />
            <input value={f.code || ''} onChange={e => setF({...f, code: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Code" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={f.rate || ''} onChange={e => setF({...f, rate: parseFloat(e.target.value) || 0})} className="border rounded-lg px-3 py-2 text-sm" placeholder="Rate %" />
              <select value={f.type || 'sales'} onChange={e => setF({...f, type: e.target.value})} className="border rounded-lg px-3 py-2 text-sm">
                <option value="sales">Sales</option><option value="purchase">Purchase</option><option value="withholding">Withholding</option>
              </select>
            </div>
            <button onClick={() => createMut.mutate(f)} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium">Save</button>
          </div>
        </div>
      </div>
    )}
    <div className="bg-white rounded-xl border overflow-x-auto">
      <table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs uppercase"><tr><th className="text-left px-4 py-3">Name</th><th className="text-left px-4 py-3">Code</th><th className="text-left px-4 py-3">Rate</th><th className="text-left px-4 py-3">Type</th><th className="text-left px-4 py-3">Status</th><th className="text-right px-4 py-3">Actions</th></tr></thead>
        <tbody className="divide-y">
          {rates?.map((t: any) => <tr key={t.id} className="hover:bg-gray-50">
            <td className="px-4 py-3 font-medium">{t.name}</td>
            <td className="px-4 py-3 font-mono text-xs">{t.code}</td>
            <td className="px-4 py-3 font-bold">{t.rate}%</td>
            <td className="px-4 py-3"><span className="text-xs px-2 py-0.5 rounded-full capitalize bg-blue-100 text-blue-700">{t.type}</span></td>
            <td className="px-4 py-3"><span className={`text-xs ${t.is_active ? 'text-emerald-600' : 'text-gray-400'}`}>{t.is_active ? 'Active' : 'Inactive'}</span></td>
            <td className="px-4 py-3 text-right">
              <button onClick={() => { setEditing(t); setF(t); setShowForm(true) }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit3 className="w-4 h-4" /></button>
              <button onClick={() => deleteMut.mutate(t.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
            </td>
          </tr>)}
        </tbody>
      </table>
    </div>
  </div>
}

// ─── Fiscal Year ─────────────────────────────────────
function FiscalTab() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false); const [f, setF] = useState<any>({})
  const { data: fys } = useQuery({ queryKey: ['fiscal-years'], queryFn: () => accountingAPI.fiscalYears().then(r => r.data) })
  const createMut = useMutation({ mutationFn: (d: any) => accountingAPI.createFiscalYear(d), onSuccess: () => { qc.invalidateQueries({ queryKey: ['fiscal-years'] }); setShowForm(false); toast.success('Created') } })
  const closeMut = useMutation({ mutationFn: (id: string) => accountingAPI.closeFiscalYear(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['fiscal-years'] }); toast.success('Closed') } })
  const openMut = useMutation({ mutationFn: (id: string) => accountingAPI.openFiscalYear(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['fiscal-years'] }); toast.success('Reopened') } })
  return <div className="space-y-4">
    <div className="flex justify-end">
      <button onClick={() => { setF({}); setShowForm(true) }} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm"><Plus className="w-4 h-4" /> New Fiscal Year</button>
    </div>
    {showForm && (
      <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-20" onClick={() => setShowForm(false)}>
        <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
          <div className="p-5 border-b"><h3 className="font-bold">New Fiscal Year</h3></div>
          <div className="p-5 space-y-3">
            <input value={f.name || ''} onChange={e => setF({...f, name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Name (e.g., FY 2025-26)" />
            <input value={f.code || ''} onChange={e => setF({...f, code: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Code (e.g., FY2526)" />
            <div className="grid grid-cols-2 gap-2">
              <div><label className="text-xs text-gray-500">Start Date</label><input type="date" value={f.start_date || ''} onChange={e => setF({...f, start_date: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
              <div><label className="text-xs text-gray-500">End Date</label><input type="date" value={f.end_date || ''} onChange={e => setF({...f, end_date: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
            </div>
            <button onClick={() => createMut.mutate(f)} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium">Create (auto-generates monthly periods)</button>
          </div>
        </div>
      </div>
    )}
    <div className="space-y-3">
      {fys?.map((fy: any) => <div key={fy.id} className={`bg-white rounded-xl border p-5 ${fy.is_closed ? 'opacity-60' : ''}`}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-bold">{fy.name}</h3>
            <p className="text-xs text-gray-400">{fy.code} | {fy.start_date} → {fy.end_date}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-xs px-2 py-0.5 rounded-full ${fy.is_closed ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
              {fy.is_closed ? 'Closed' : 'Open'}
            </span>
            {fy.is_closed
              ? <button onClick={() => openMut.mutate(fy.id)} className="flex items-center gap-1 text-xs px-2 py-1 bg-amber-100 text-amber-700 rounded-lg"><Unlock className="w-3 h-3" /> Reopen</button>
              : <button onClick={() => { if (confirm('Close fiscal year? This will close all periods.')) closeMut.mutate(fy.id) }} className="flex items-center gap-1 text-xs px-2 py-1 bg-red-100 text-red-700 rounded-lg"><Lock className="w-3 h-3" /> Close</button>
            }
          </div>
        </div>
        {fy.periods?.length > 0 && <div className="border-t pt-3">
          <p className="text-xs text-gray-400 mb-2">{fy.periods.length} Periods</p>
          <div className="flex flex-wrap gap-1">
            {fy.periods.map((p: any) => <span key={p.id} className={`text-xs px-2 py-0.5 rounded-full ${p.is_closed ? 'bg-gray-100 text-gray-400' : 'bg-blue-50 text-blue-700'}`}>
              {p.name}
            </span>)}
          </div>
        </div>}
      </div>)}
    </div>
  </div>
}

// ─── Helpers ─────────────────────────────────────────
function flattenAccounts(accounts: any[]): any[] {
  const result: any[] = []
  function walk(items: any[]) {
    for (const a of items || []) {
      result.push(a)
      if (a.children) walk(a.children)
    }
  }
  walk(accounts)
  return result
}
