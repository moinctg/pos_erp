'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { crmAPI } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import {
  MessageCircle, Users, Send, Calendar,
  Phone, Mail, Plus, Gift, AlertTriangle,
  TrendingUp, Activity, PieChart, Target,
} from 'lucide-react'

type Tab = 'overview' | 'campaigns' | 'notifications' | 'birthdays' | 'renewals' | 'ltv' | 'churn' | 'segments'

export default function CRMPage() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<Tab>('overview')

  const { data: segments } = useQuery({
    queryKey: ['crm-segments'],
    queryFn: () => crmAPI.segments().then((r) => r.data),
  })

  const { data: campaigns } = useQuery({
    queryKey: ['crm-campaigns'],
    queryFn: () => crmAPI.campaigns.list().then((r) => r.data),
    enabled: tab === 'campaigns',
  })

  const { data: notifications } = useQuery({
    queryKey: ['crm-notifications'],
    queryFn: () => crmAPI.notifications.list({ limit: 30 }).then((r) => r.data),
    enabled: tab === 'notifications',
  })

  const { data: birthdays } = useQuery({
    queryKey: ['crm-birthdays'],
    queryFn: () => crmAPI.birthdays().then((r) => r.data),
    enabled: tab === 'birthdays',
  })

  const { data: ltv } = useQuery({
    queryKey: ['crm-ltv'],
    queryFn: () => crmAPI.ltv().then((r) => r.data),
    enabled: tab === 'ltv',
  })

  const { data: churnRisk } = useQuery({
    queryKey: ['crm-churn'],
    queryFn: () => crmAPI.churnRisk().then((r) => r.data),
    enabled: tab === 'churn',
  })

  const { data: segmentsAdvanced } = useQuery({
    queryKey: ['crm-segments-advanced'],
    queryFn: () => crmAPI.segmentsAdvanced().then((r) => r.data),
    enabled: tab === 'segments',
  })

  const { data: renewals } = useQuery({
    queryKey: ['crm-renewals'],
    queryFn: () => crmAPI.renewals().then((r) => r.data),
    enabled: tab === 'renewals',
  })

  const tabs = [
    { id: 'overview' as Tab, label: 'Overview', icon: Users },
    { id: 'campaigns' as Tab, label: 'Campaigns', icon: Send },
    { id: 'notifications' as Tab, label: 'Notifications', icon: MessageCircle },
    { id: 'segments' as Tab, label: 'Segments', icon: PieChart },
    { id: 'ltv' as Tab, label: 'LTV', icon: TrendingUp },
    { id: 'churn' as Tab, label: 'Churn Risk', icon: Activity },
    { id: 'birthdays' as Tab, label: 'Birthdays', icon: Gift },
    { id: 'renewals' as Tab, label: 'Renewals', icon: AlertTriangle },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">CRM</h1>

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
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            {[
              { label: 'Total', value: segments?.total_members, color: 'text-blue-600', bg: 'bg-blue-100' },
              { label: 'Active', value: segments?.active, color: 'text-green-600', bg: 'bg-green-100' },
              { label: 'Pending', value: segments?.pending, color: 'text-yellow-600', bg: 'bg-yellow-100' },
              { label: 'New This Month', value: segments?.new_this_month, color: 'text-indigo-600', bg: 'bg-indigo-100' },
              { label: 'Inactive 30d', value: segments?.inactive_30d, color: 'text-red-600', bg: 'bg-red-100' },
              { label: 'Birthday Month', value: birthdays?.length || 0, color: 'text-pink-600', bg: 'bg-pink-100' },
              { label: 'Overdue Renewal', value: renewals?.length || 0, color: 'text-orange-600', bg: 'bg-orange-100' },
            ].map((stat) => (
              <Card key={stat.label} className="p-4 text-center">
                <p className="text-2xl font-bold {stat.color}">{stat.value ?? '-'}</p>
                <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Gift className="w-5 h-5 text-pink-500" />
                This Month's Birthdays
              </h3>
              {birthdays?.length > 0 ? (
                <div className="space-y-2">
                  {birthdays.map((b: any) => (
                    <div key={b.member_id} className="flex items-center justify-between text-sm p-2 hover:bg-gray-50 rounded">
                      <div>
                        <span className="font-medium">{b.name}</span>
                        <span className="text-gray-400 ml-2">{b.phone}</span>
                      </div>
                      <span className="text-xs text-pink-600">{b.date_of_birth}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-sm text-center py-4">No birthdays this month</p>
              )}
            </Card>

            <Card className="p-6">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-orange-500" />
                Renewal Reminders
              </h3>
              {renewals?.length > 0 ? (
                <div className="space-y-2">
                  {renewals.slice(0, 5).map((r: any) => (
                    <div key={r.member_id} className="flex items-center justify-between text-sm p-2 hover:bg-gray-50 rounded">
                      <div>
                        <span className="font-medium">{r.name}</span>
                        <span className="text-gray-400 ml-2">{r.phone}</span>
                      </div>
                      <span className="text-xs font-medium text-orange-600">
                        {r.days_overdue >= 999 ? 'Never paid' : `${r.days_overdue}d overdue`}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-sm text-center py-4">No overdue contributions</p>
              )}
            </Card>
          </div>

        </>
      )}

      {/* ─── LTV ──────────────────────────────── */}
      {tab === 'ltv' && (
        <Card>
          <div className="p-4 border-b">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-blue-500" /> Member Lifetime Value</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Member</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Membership #</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Total Purchases</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Orders</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Avg Order</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Contributions</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Points</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Engagement</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Est. LTV</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Tier</th>
                </tr>
              </thead>
              <tbody>
                {ltv?.length === 0 ? (
                  <tr><td colSpan={10} className="text-center py-8 text-gray-400">No data</td></tr>
                ) : ltv?.map((m: any) => (
                  <tr key={m.member_id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{m.name}</td>
                    <td className="px-4 py-3 font-mono text-xs">{m.membership_number}</td>
                    <td className="px-4 py-3 text-right">{m.total_purchases.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">{m.purchase_count}</td>
                    <td className="px-4 py-3 text-right">{m.avg_order_value.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">{m.total_contribution.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">{m.loyalty_points}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        m.engagement === 'high' ? 'bg-green-100 text-green-800' :
                        m.engagement === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>{m.engagement}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold">{m.estimated_ltv.toLocaleString()}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold ${
                        m.tier === 'platinum' ? 'bg-purple-100 text-purple-800' :
                        m.tier === 'gold' ? 'bg-yellow-100 text-yellow-800' :
                        m.tier === 'silver' ? 'bg-gray-100 text-gray-700' :
                        'bg-orange-100 text-orange-800'
                      }`}>{m.tier}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ─── Churn Risk ────────────────────────── */}
      {tab === 'churn' && (
        <Card>
          <div className="p-4 border-b">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2"><Activity className="w-5 h-5 text-red-500" /> Churn Risk Analysis</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Member</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Membership #</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Total Spent</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Orders</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Recent 90d</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Recent Spend</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Last Order</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Obligation</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Risk Score</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Level</th>
                </tr>
              </thead>
              <tbody>
                {churnRisk?.length === 0 ? (
                  <tr><td colSpan={10} className="text-center py-8 text-gray-400">No data</td></tr>
                ) : churnRisk?.map((m: any) => (
                  <tr key={m.member_id} className={`border-b hover:bg-gray-50 ${
                    m.risk_level === 'critical' ? 'bg-red-50' :
                    m.risk_level === 'high' ? 'bg-orange-50' : ''
                  }`}>
                    <td className="px-4 py-3 font-medium">{m.name}</td>
                    <td className="px-4 py-3 font-mono text-xs">{m.membership_number}</td>
                    <td className="px-4 py-3 text-right">{m.total_purchases.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">{m.purchase_count}</td>
                    <td className="px-4 py-3 text-right">{m.recent_orders_90d}</td>
                    <td className="px-4 py-3 text-right">{m.recent_spend_90d.toLocaleString()}</td>
                    <td className="px-4 py-3 text-xs">{m.last_order_date ? m.last_order_date.slice(0, 10) : 'Never'}</td>
                    <td className="px-4 py-3 text-xs capitalize">{m.last_month_obligation || '-'}</td>
                    <td className="px-4 py-3 text-center font-bold">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold ${
                        m.risk_score >= 0.7 ? 'bg-red-100 text-red-800' :
                        m.risk_score >= 0.4 ? 'bg-orange-100 text-orange-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>{(m.risk_score * 100).toFixed(0)}%</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        m.risk_level === 'critical' ? 'bg-red-100 text-red-800' :
                        m.risk_level === 'high' ? 'bg-orange-100 text-orange-800' :
                        m.risk_level === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }`}>{m.risk_level}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ─── RFM Segments ─────────────────────── */}
      {tab === 'segments' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {segmentsAdvanced && Object.entries(segmentsAdvanced).map(([key, segment]: any) => (
            <Card key={key} className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className={`font-semibold capitalize ${
                  key === 'champions' ? 'text-green-700' :
                  key === 'at_risk' ? 'text-red-700' :
                  key === 'lost' ? 'text-gray-500' :
                  key === 'new' ? 'text-blue-700' :
                  'text-gray-900'
                }`}>{key} ({segment.count})</h3>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                  key === 'champions' ? 'bg-green-100 text-green-800' :
                  key === 'at_risk' ? 'bg-red-100 text-red-800' :
                  key === 'lost' ? 'bg-gray-100 text-gray-600' :
                  key === 'new' ? 'bg-blue-100 text-blue-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>{segment.count} members</span>
              </div>
              <div className="space-y-1.5">
                {segment.members?.slice(0, key === 'champions' ? 8 : 5).map((m: any) => (
                  <div key={m.member_id} className="flex items-center justify-between text-xs py-1 border-b last:border-0">
                    <span className="font-medium truncate max-w-[160px]">{m.name}</span>
                    <div className="flex gap-2 text-gray-400">
                      {m.purchase_count && <span>{m.purchase_count} ord</span>}
                      {m.monetary && <span>৳{m.monetary.toLocaleString()}</span>}
                    </div>
                  </div>
                ))}
              </div>
              {segment.count > (key === 'champions' ? 8 : 5) && (
                <p className="text-xs text-gray-400 mt-2">+{segment.count - (key === 'champions' ? 8 : 5)} more</p>
              )}
            </Card>
          ))}
        </div>
      )}

      {tab === 'campaigns' && (
        <Card>
          <div className="p-4 border-b flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Campaigns</h3>
            <CreateCampaignModal />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium">Name</th>
                  <th className="text-left px-4 py-3 font-medium">Type</th>
                  <th className="text-left px-4 py-3 font-medium">Audience</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-left px-4 py-3 font-medium">Scheduled</th>
                  <th className="text-left px-4 py-3 font-medium">Created</th>
                  <th className="text-center px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {campaigns?.map((c: any) => (
                  <tr key={c.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3 text-xs uppercase">{c.type}</td>
                    <td className="px-4 py-3 text-xs capitalize">{c.target_audience}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        c.status === 'sent' ? 'bg-green-100 text-green-800' :
                        c.status === 'scheduled' ? 'bg-blue-100 text-blue-800' :
                        c.status === 'sending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-600'
                      }`}>{c.status}</span>
                    </td>
                    <td className="px-4 py-3 text-xs">{c.scheduled_at ? formatDate(c.scheduled_at) : '-'}</td>
                    <td className="px-4 py-3 text-xs">{formatDate(c.created_at)}</td>
                    <td className="px-4 py-3 text-center">
                      {c.status !== 'sent' && (
                        <SendCampaignButton campaignId={c.id} />
                      )}
                    </td>
                  </tr>
                ))}
                {(!campaigns || campaigns.length === 0) && (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-400">No campaigns yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'notifications' && (
        <Card>
          <div className="p-4 border-b flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Notification History</h3>
            <SendNotificationModal />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium">Recipient</th>
                  <th className="text-left px-4 py-3 font-medium">Type</th>
                  <th className="text-left px-4 py-3 font-medium">Message</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-left px-4 py-3 font-medium">Sent</th>
                </tr>
              </thead>
              <tbody>
                {notifications?.map((n: any) => (
                  <tr key={n.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3">{n.recipient}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100">
                        {n.type === 'sms' ? <Phone className="w-3 h-3" /> : <Mail className="w-3 h-3" />}
                        {n.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-[300px] truncate text-xs">{n.message}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${n.is_read ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                        {n.is_read ? 'Read' : 'Sent'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs">{formatDate(n.sent_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'birthdays' && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Gift className="w-5 h-5 text-pink-500" />
            Birthday Members This Month
          </h3>
          {birthdays?.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {birthdays.map((b: any) => (
                <div key={b.member_id} className="border rounded-lg p-4 flex items-center gap-3">
                  <div className="p-2 bg-pink-100 rounded-full">
                    <Gift className="w-5 h-5 text-pink-600" />
                  </div>
                  <div>
                    <p className="font-medium">{b.name}</p>
                    <p className="text-xs text-gray-400">{b.phone}</p>
                    <p className="text-xs text-pink-600">{b.date_of_birth}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-center py-8">No birthdays this month</p>
          )}
        </Card>
      )}

      {tab === 'renewals' && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-orange-500" />
            Members Needing Renewal
          </h3>
          {renewals?.length > 0 ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium">Name</th>
                  <th className="text-left px-4 py-3 font-medium">Phone</th>
                  <th className="text-left px-4 py-3 font-medium">Last Payment</th>
                  <th className="text-right px-4 py-3 font-medium">Overdue</th>
                </tr>
              </thead>
              <tbody>
                {renewals.map((r: any) => (
                  <tr key={r.member_id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{r.name}</td>
                    <td className="px-4 py-3">{r.phone}</td>
                    <td className="px-4 py-3 text-xs">{r.last_contribution || 'Never'}</td>
                    <td className={`px-4 py-3 text-right font-medium ${r.days_overdue > 90 ? 'text-red-600' : 'text-orange-600'}`}>
                      {r.days_overdue >= 999 ? 'N/A' : `${r.days_overdue}d`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-gray-400 text-center py-8">No overdue members</p>
          )}
        </Card>
      )}
    </div>
  )
}

function CreateCampaignCard() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState({ name: '', type: 'sms', subject: '', message: '', target_audience: 'all', scheduled_at: '' })

  const createMutation = useMutation({
    mutationFn: (data: any) => crmAPI.campaigns.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['crm'] }); toast.success('Campaign created') },
  })

  return (
    <Card className="p-6">
      <h3 className="font-semibold text-gray-900 mb-4">Quick Campaign</h3>
      <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(form); setForm({ name: '', type: 'sms', subject: '', message: '', target_audience: 'all', scheduled_at: '' }) }}
        className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Campaign Name</label>
          <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm outline-none" required />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Type</label>
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm outline-none">
            <option value="sms">SMS</option>
            <option value="email">Email</option>
            <option value="whatsapp">WhatsApp</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Audience</label>
          <select value={form.target_audience} onChange={(e) => setForm({ ...form, target_audience: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm outline-none">
            <option value="all">All Members</option>
            <option value="active">Active Members</option>
            <option value="new">New Members</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Schedule (optional)</label>
          <input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
        </div>
        {form.type !== 'sms' && (
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Subject</label>
            <input type="text" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
          </div>
        )}
        <div className="md:col-span-3">
          <label className="block text-xs font-medium text-gray-700 mb-1">Message</label>
          <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg text-sm outline-none" rows={2} required />
        </div>
        <div className="flex items-end">
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 w-full">
            Create Campaign
          </button>
        </div>
      </form>
    </Card>
  )
}

function CreateCampaignModal() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', type: 'sms', subject: '', message: '', target_audience: 'all', scheduled_at: '' })

  const createMutation = useMutation({
    mutationFn: (data: any) => crmAPI.campaigns.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['crm-campaigns'] }); setOpen(false); toast.success('Campaign created') },
  })

  return (
    <>
      <button onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
        <Plus className="w-4 h-4" /> New Campaign
      </button>
      {open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center pt-12">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg m-4">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-lg font-semibold">New Campaign</h3>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(form) }} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none">
                    <option value="sms">SMS</option>
                    <option value="email">Email</option>
                    <option value="whatsapp">WhatsApp</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Target Audience</label>
                <select value={form.target_audience} onChange={(e) => setForm({ ...form, target_audience: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none">
                  <option value="all">All Members</option>
                  <option value="active">Active Members</option>
                  <option value="new">New Members (this month)</option>
                </select>
              </div>
              {form.type !== 'sms' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                  <input type="text" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none" rows={3} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Schedule (optional)</label>
                <input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
              </div>
              <div className="flex gap-3">
                <button type="submit" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
                  Create Campaign
                </button>
                <button type="button" onClick={() => setOpen(false)} className="px-6 py-2.5 border rounded-lg text-sm hover:bg-gray-50">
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

function SendCampaignButton({ campaignId }: { campaignId: string }) {
  const queryClient = useQueryClient()
  const sendMutation = useMutation({
    mutationFn: () => crmAPI.campaigns.send(campaignId),
    onSuccess: (res) => { queryClient.invalidateQueries({ queryKey: ['crm-campaigns'] }); toast.success(res.data.message) },
  })

  return (
    <button onClick={() => sendMutation.mutate()}
      className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs hover:bg-green-200">
      Send Now
    </button>
  )
}

function SendNotificationModal() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ recipient: '', type: 'sms', subject: '', message: '' })

  const sendMutation = useMutation({
    mutationFn: (data: any) => crmAPI.notifications.send(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['crm-notifications'] }); setOpen(false); toast.success('Notification sent') },
  })

  return (
    <>
      <button onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
        <Plus className="w-4 h-4" /> Send
      </button>
      {open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center pt-12">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md m-4 p-6">
            <h3 className="text-lg font-semibold mb-4">Send Notification</h3>
            <form onSubmit={(e) => { e.preventDefault(); sendMutation.mutate(form) }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Recipient Phone/Email</label>
                <input type="text" value={form.recipient} onChange={(e) => setForm({ ...form, recipient: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none">
                  <option value="sms">SMS</option>
                  <option value="email">Email</option>
                  <option value="whatsapp">WhatsApp</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none" rows={3} required />
              </div>
              <div className="flex gap-3">
                <button type="submit" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
                  Send
                </button>
                <button type="button" onClick={() => setOpen(false)} className="px-6 py-2.5 border rounded-lg text-sm hover:bg-gray-50">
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
