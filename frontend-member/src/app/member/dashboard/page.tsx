'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { storeAPI } from '@/lib/api'
import { getMemberToken } from '@/lib/utils'
import {
  CreditCard, Gift, ShoppingBag, TrendingUp, Users,
  ChevronRight, Copy, Check, Clock, Package, MapPin,
  Award, Shield, Percent, BarChart3,
} from 'lucide-react'
import { toast } from 'sonner'

function getTierColor(tier: string) {
  switch (tier) {
    case 'platinum': return 'from-slate-400 to-slate-200'
    case 'gold': return 'from-yellow-500 to-yellow-300'
    case 'silver': return 'from-gray-400 to-gray-200'
    default: return 'from-amber-700 to-amber-500'
  }
}

function getTierBadge(tier: string) {
  switch (tier) {
    case 'platinum': return 'bg-slate-100 text-slate-700'
    case 'gold': return 'bg-yellow-100 text-yellow-700'
    case 'silver': return 'bg-gray-100 text-gray-700'
    default: return 'bg-amber-100 text-amber-700'
  }
}

export default function MemberDashboard() {
  const router = useRouter()
  const token = getMemberToken()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!token) { router.push('/login'); return }
    storeAPI.members.dashboard()
      .then(r => setData(r.data))
      .catch(() => { toast.error('Failed to load dashboard'); router.push('/login') })
      .finally(() => setLoading(false))
  }, [token])

  const handleCopyCode = () => {
    if (data?.referral_code) {
      navigator.clipboard.writeText(data.referral_code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      toast.success('Referral code copied!')
    }
  }

  const handleToggleAutoRenewal = async () => {
    try {
      const res = await storeAPI.members.toggleAutoRenewal(!data.auto_renewal_enabled)
      setData((prev: any) => ({ ...prev, auto_renewal_enabled: res.data.auto_renewal_enabled }))
      toast.success(res.data.auto_renewal_enabled ? 'Auto-renewal enabled' : 'Auto-renewal disabled')
    } catch { toast.error('Failed to update') }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        <Header />
        <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
          {[1,2,3,4,5].map(i => (
            <div key={i} className="bg-white rounded-xl border p-6 animate-pulse space-y-3">
              <div className="h-4 bg-gray-100 rounded w-1/3" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
            </div>
          ))}
        </div>
        <Footer />
      </div>
    )
  }

  if (!data) return null

  const { profile, card } = data

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Header />
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Member Dashboard</h1>
            <p className="text-sm text-gray-500">Welcome back, {profile.full_name}</p>
          </div>
          <Link href="/account" className="text-sm text-emerald-600 hover:underline flex items-center gap-1">
            Account Settings <ChevronRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Member Card */}
        <div className="bg-gradient-to-r from-emerald-600 to-emerald-800 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-emerald-200 text-xs uppercase tracking-wider">Member Card</p>
              <p className="text-xl font-bold mt-1">{profile.full_name}</p>
              <p className="text-emerald-200 text-sm mt-1">ID: {profile.membership_number}</p>
              {card?.card_number && (
                <p className="text-emerald-200 text-xs mt-0.5">Card: {card.card_number}</p>
              )}
            </div>
            <div className="text-right">
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getTierBadge(data.tier)}`}>
                {data.tier.toUpperCase()}
              </span>
              <p className="text-emerald-200 text-xs mt-2">{profile.phone}</p>
            </div>
          </div>
          {card?.qr_code_data && (
            <div className="mt-3 border-t border-emerald-500/30 pt-3 flex items-center gap-2">
              <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center text-emerald-700 font-bold text-xs">
                QR
              </div>
              <div className="text-xs text-emerald-200">
                <p>Show this card at checkout</p>
                <p>to avail member benefits</p>
              </div>
            </div>
          )}
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl border p-4">
            <div className="flex items-center gap-2 text-emerald-600 mb-1">
              <ShoppingBag className="w-4 h-4" />
              <span className="text-xs font-medium">Purchases</span>
            </div>
            <p className="text-xl font-bold text-gray-900">৳{data.total_purchases.toLocaleString()}</p>
            <p className="text-xs text-gray-400">{data.purchase_count} orders</p>
          </div>
          <div className="bg-white rounded-xl border p-4">
            <div className="flex items-center gap-2 text-amber-600 mb-1">
              <Gift className="w-4 h-4" />
              <span className="text-xs font-medium">Points</span>
            </div>
            <p className="text-xl font-bold text-gray-900">{data.loyalty_points}</p>
            <p className="text-xs text-gray-400">loyalty points</p>
          </div>
          <div className="bg-white rounded-xl border p-4">
            <div className="flex items-center gap-2 text-blue-600 mb-1">
              <CreditCard className="w-4 h-4" />
              <span className="text-xs font-medium">Credit</span>
            </div>
            <p className="text-xl font-bold text-gray-900">৳{data.credit_balance.toLocaleString()}</p>
            <p className="text-xs text-gray-400">of ৳{data.credit_limit.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-xl border p-4">
            <div className="flex items-center gap-2 text-purple-600 mb-1">
              <Users className="w-4 h-4" />
              <span className="text-xs font-medium">Referred</span>
            </div>
            <p className="text-xl font-bold text-gray-900">{data.referred_count}</p>
            <p className="text-xs text-gray-400">members referred</p>
          </div>
        </div>

        {/* Credit Usage Bar */}
        {data.credit_limit > 0 && (
          <div className="bg-white rounded-xl border p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Credit Usage</span>
              <span className="text-xs text-gray-400">{data.credit_used_pct}% used</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2.5">
              <div
                className={`h-2.5 rounded-full transition-all ${
                  data.credit_used_pct > 80 ? 'bg-red-500' : data.credit_used_pct > 50 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(data.credit_used_pct, 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Monthly Obligation */}
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              <span className="text-sm font-medium text-gray-700">Monthly Obligation</span>
            </div>
            {data.monthly_obligation_met === true && (
              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Met</span>
            )}
            {data.monthly_obligation_met === false && (
              <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Not Met</span>
            )}
            {data.monthly_obligation_met === null && (
              <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Checking...</span>
            )}
          </div>
          <Link href="/orders" className="mt-2 text-xs text-emerald-600 hover:underline inline-flex items-center gap-1">
            View orders <ChevronRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Auto-Renewal Toggle */}
        <div className="bg-white rounded-xl border p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-600" />
            <div>
              <span className="text-sm font-medium text-gray-700">Auto-Renewal</span>
              <p className="text-xs text-gray-400">Automatically renew membership when obligation is met</p>
            </div>
          </div>
          <button
            onClick={handleToggleAutoRenewal}
            className={`relative w-11 h-6 rounded-full transition-colors ${
              data.auto_renewal_enabled ? 'bg-emerald-500' : 'bg-gray-300'
            }`}
          >
            <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
              data.auto_renewal_enabled ? 'translate-x-5.5' : 'translate-x-0.5'
            }`} />
          </button>
        </div>

        {/* Referral Section */}
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600" />
              <span className="text-sm font-medium text-gray-700">Your Referral Code</span>
            </div>
            <Link href="/member/referrals" className="text-xs text-emerald-600 hover:underline flex items-center gap-1">
              View all <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2 font-mono text-lg font-bold text-emerald-700 tracking-wider">
              {data.referral_code || '---'}
            </div>
            <button
              onClick={handleCopyCode}
              className="p-2 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-emerald-600" />}
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2">Share this code with friends. You earn rewards when they join!</p>
        </div>

        {/* Period Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-white rounded-xl border p-4">
            <p className="text-xs text-gray-400 mb-1">This Week</p>
            <p className="text-base font-bold text-gray-900">৳{data.this_week.total_amount.toLocaleString()}</p>
            <p className="text-xs text-gray-400">{data.this_week.total_count} orders</p>
          </div>
          <div className="bg-white rounded-xl border p-4">
            <p className="text-xs text-gray-400 mb-1">This Month</p>
            <p className="text-base font-bold text-gray-900">৳{data.this_month.total_amount.toLocaleString()}</p>
            <p className="text-xs text-gray-400">{data.this_month.total_count} orders</p>
          </div>
          <div className="bg-white rounded-xl border p-4">
            <p className="text-xs text-gray-400 mb-1">Lifetime</p>
            <p className="text-base font-bold text-gray-900">৳{data.lifetime.total_amount.toLocaleString()}</p>
            <p className="text-xs text-gray-400">{data.lifetime.total_count} orders</p>
          </div>
        </div>

        {/* Recent Orders */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-gray-900">Recent Orders</h2>
            <Link href="/orders" className="text-xs text-emerald-600 hover:underline flex items-center gap-1">
              View all <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-2">
            {data.recent_orders?.length > 0 ? data.recent_orders.map((order: any) => (
              <Link key={order.id} href={`/orders/${order.id}`} className="block">
                <div className="bg-white rounded-xl border p-4 flex items-center justify-between hover:shadow-md transition">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-50 rounded-lg">
                      <Package className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{order.order_number}</p>
                      <p className="text-xs text-gray-400">{new Date(order.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900">৳{order.total_amount.toLocaleString()}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      order.status === 'completed' || order.status === 'delivered'
                        ? 'bg-green-100 text-green-700'
                        : order.status === 'cancelled'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-blue-100 text-blue-700'
                    }`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              </Link>
            )) : (
              <div className="bg-white rounded-xl border p-8 text-center text-gray-400">
                <ShoppingBag className="w-8 h-8 mx-auto mb-2" />
                <p className="text-sm">No orders yet</p>
                <Link href="/products" className="text-xs text-emerald-600 hover:underline mt-1 inline-block">
                  Start shopping
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Points History */}
        {data.points_logs?.length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-gray-900 mb-3">Points Activity</h2>
            <div className="bg-white rounded-xl border divide-y">
              {data.points_logs.map((log: any) => (
                <div key={log.id} className="p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Gift className={`w-4 h-4 ${log.points > 0 ? 'text-emerald-500' : 'text-red-400'}`} />
                    <div>
                      <p className="text-sm text-gray-700">{log.reason}</p>
                      <p className="text-xs text-gray-400">{new Date(log.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <span className={`text-sm font-bold ${log.points > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    {log.points > 0 ? '+' : ''}{log.points}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Links */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Link href="/orders" className="bg-white rounded-xl border p-4 flex flex-col items-center gap-2 hover:shadow-md transition text-center">
            <Package className="w-6 h-6 text-blue-500" />
            <span className="text-xs font-medium text-gray-700">Orders</span>
          </Link>
          <Link href="/member/referrals" className="bg-white rounded-xl border p-4 flex flex-col items-center gap-2 hover:shadow-md transition text-center">
            <Users className="w-6 h-6 text-purple-500" />
            <span className="text-xs font-medium text-gray-700">Referrals</span>
          </Link>
          <Link href="/addresses" className="bg-white rounded-xl border p-4 flex flex-col items-center gap-2 hover:shadow-md transition text-center">
            <MapPin className="w-6 h-6 text-emerald-500" />
            <span className="text-xs font-medium text-gray-700">Addresses</span>
          </Link>
          <Link href="/notifications" className="bg-white rounded-xl border p-4 flex flex-col items-center gap-2 hover:shadow-md transition text-center">
            <Bell className="w-6 h-6 text-amber-500" />
            <span className="text-xs font-medium text-gray-700">Notifications</span>
          </Link>
        </div>
      </div>
      <Footer />
    </div>
  )
}

function Bell(props: any) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  )
}
