'use client'

import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import axios from 'axios'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'

interface OrderSummary {
  id: string
  order_number: string
  total_amount: number
  created_at: string
  status: string
}

interface PeriodStats {
  total_count: number
  total_amount: number
}

interface MemberProfile {
  id: string
  member_id: string
  membership_number: string
  full_name: string
  phone: string
  email: string | null
  profile_image: string | null
  status: string
  total_purchases: number
  purchase_count: number
  lifetime: PeriodStats
  this_week: PeriodStats
  this_month: PeriodStats
  this_year: PeriodStats
  recent_orders: OrderSummary[]
}

export default function MemberPublicProfilePage() {
  const { memberId } = useParams()
  const [profile, setProfile] = useState<MemberProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!memberId) return
    axios.get(`${API_BASE}/ecommerce/members/${memberId}/profile`)
      .then(r => { setProfile(r.data); setLoading(false) })
      .catch(() => { setError('Member not found'); setLoading(false) })
  }, [memberId])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center max-w-sm">
          <div className="text-6xl mb-4">🔍</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Member Not Found</h2>
          <p className="text-gray-500 text-sm">The member profile you are looking for does not exist or is not available.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-lg mx-auto">
        {/* Profile Header */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden mb-4">
          <div className="bg-gradient-to-r from-blue-600 to-blue-800 px-6 py-8 text-white text-center">
            <div className="w-24 h-24 rounded-full border-4 border-white/30 mx-auto mb-3 overflow-hidden bg-white/10 flex items-center justify-center">
              {profile.profile_image ? (
                <img src={profile.profile_image} alt={profile.full_name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl font-bold text-white/70">{profile.full_name.charAt(0)}</span>
              )}
            </div>
            <h1 className="text-2xl font-bold">{profile.full_name}</h1>
            <p className="text-blue-200 text-sm mt-1">ID: {profile.member_id}</p>
            <p className="text-blue-200 text-xs">Membership: {profile.membership_number}</p>
            <span className={`inline-block mt-2 px-3 py-0.5 rounded-full text-xs font-medium ${
              profile.status === 'active' ? 'bg-green-400 text-green-900' :
              profile.status === 'pending' ? 'bg-yellow-400 text-yellow-900' : 'bg-red-400 text-red-900'
            }`}>{profile.status}</span>
          </div>

          <div className="px-6 py-4">
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <span className="text-gray-400 w-5">📞</span>
                <span>{profile.phone}</span>
              </div>
              {profile.email && (
                <div className="flex items-center gap-3">
                  <span className="text-gray-400 w-5">📧</span>
                  <span>{profile.email}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-white rounded-xl shadow-sm p-4 text-center">
            <p className="text-2xl font-bold text-blue-700">{profile.purchase_count}</p>
            <p className="text-xs text-gray-500 mt-1">Total Orders</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 text-center">
            <p className="text-2xl font-bold text-green-700">৳{profile.total_purchases.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-1">Total Purchases</p>
          </div>
        </div>

        {/* Period Stats */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-4">
          <h3 className="font-semibold text-sm mb-3 text-gray-700">Purchase History</h3>
          <div className="space-y-3">
            {[
              { label: 'This Week', stats: profile.this_week },
              { label: 'This Month', stats: profile.this_month },
              { label: 'This Year', stats: profile.this_year },
              { label: 'Lifetime', stats: profile.lifetime },
            ].map(({ label, stats }) => (
              <div key={label} className="flex items-center justify-between py-2 border-b last:border-0">
                <span className="text-sm text-gray-600">{label}</span>
                <span className="text-sm font-medium">
                  {stats.total_count} orders / ৳{stats.total_amount.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Orders */}
        {profile.recent_orders.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm p-4 mb-4">
            <h3 className="font-semibold text-sm mb-3 text-gray-700">Recent Orders</h3>
            <div className="space-y-2">
              {profile.recent_orders.map((o) => (
                <div key={o.id} className="flex items-center justify-between py-2 border-b last:border-0 text-sm">
                  <div>
                    <p className="font-mono text-xs text-gray-500">{o.order_number}</p>
                    <p className="text-xs text-gray-400">{new Date(o.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">৳{o.total_amount.toLocaleString()}</p>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 capitalize">{o.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-center text-xs text-gray-400 mt-6">Barakah Cloud ERP - Member Profile</p>
      </div>
    </div>
  )
}
