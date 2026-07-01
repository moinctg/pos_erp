'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'
import { storeAPI } from '@/lib/api'
import { formatCurrency, getMemberToken, clearMemberSession } from '@/lib/utils'
import { User, CreditCard, Gift, TrendingUp, History, LogOut } from 'lucide-react'

export default function AccountPage() {
  const router = useRouter()
  const [member, setMember] = useState<any>(null)
  const [contributions, setContributions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!getMemberToken()) { router.push('/login'); return }
    Promise.all([
      storeAPI.members.profile(),
      storeAPI.members.contributions(),
    ]).then(([profile, contribs]) => {
      setMember(profile.data)
      setContributions(contribs.data || [])
    }).catch(() => {
      clearMemberSession()
      router.push('/login')
    }).finally(() => setLoading(false))
  }, [])

  const handleLogout = () => {
    clearMemberSession()
    router.push('/')
  }

  if (loading) return (
    <div>
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-10 animate-pulse space-y-6">
        <div className="h-8 bg-gray-100 rounded w-1/3" />
        <div className="h-24 bg-gray-100 rounded-xl" />
        <div className="h-32 bg-gray-100 rounded-xl" />
      </div>
    </div>
  )

  const totalContributed = contributions.reduce((s: number, c: any) => s + Number(c.amount), 0)

  return (
    <div>
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <User className="w-6 h-6" /> My Account
          </h1>
          <button onClick={handleLogout} className="flex items-center gap-1 text-sm text-red-500 hover:text-red-700">
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>

        <div className="bg-white rounded-xl border p-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
              <User className="w-8 h-8 text-primary-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold">{member?.full_name || 'Member'}</h2>
              <p className="text-sm text-gray-500">{member?.phone} · {member?.membership_number}</p>
              <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${
                member?.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
              }`}>
                {member?.status || 'Active'}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl p-4 text-white">
            <CreditCard className="w-6 h-6 mb-2 opacity-80" />
            <p className="text-2xl font-bold">{formatCurrency(member?.credit_limit || 0)}</p>
            <p className="text-xs opacity-80">Credit Limit</p>
          </div>
          <div className="bg-gradient-to-br from-green-500 to-green-700 rounded-xl p-4 text-white">
            <TrendingUp className="w-6 h-6 mb-2 opacity-80" />
            <p className="text-2xl font-bold">{formatCurrency(totalContributed)}</p>
            <p className="text-xs opacity-80">Total Contributed</p>
          </div>
          <div className="bg-gradient-to-br from-purple-500 to-purple-700 rounded-xl p-4 text-white">
            <Gift className="w-6 h-6 mb-2 opacity-80" />
            <p className="text-2xl font-bold">{member?.loyalty_points || 0}</p>
            <p className="text-xs opacity-80">Loyalty Points</p>
          </div>
          <div className="bg-gradient-to-br from-amber-500 to-amber-700 rounded-xl p-4 text-white">
            <History className="w-6 h-6 mb-2 opacity-80" />
            <p className="text-2xl font-bold">{contributions.length}</p>
            <p className="text-xs opacity-80">Contributions</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border">
          <div className="p-4 border-b">
            <h3 className="font-semibold flex items-center gap-2">
              <History className="w-5 h-5" /> Contribution History
            </h3>
          </div>
          {contributions.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">No contributions recorded</p>
          ) : (
            <div className="divide-y">
              {contributions.slice(0, 10).map((c: any) => (
                <div key={c.id} className="px-4 py-3 flex items-center justify-between text-sm">
                  <div>
                    <span className="font-medium">{c.month} {c.year}</span>
                    <span className="text-gray-400 ml-2">{c.paid_at ? new Date(c.paid_at).toLocaleDateString() : ''}</span>
                  </div>
                  <span className="font-semibold text-green-600">{formatCurrency(Number(c.amount))}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
