'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { storeAPI } from '@/lib/api'
import { getMemberToken } from '@/lib/utils'
import { Users, Copy, Check, ChevronRight, Gift, Share2, TrendingUp, Award } from 'lucide-react'
import { toast } from 'sonner'

export default function ReferralsPage() {
  const router = useRouter()
  const token = getMemberToken()
  const [referralCode, setReferralCode] = useState('')
  const [referrals, setReferrals] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!token) { router.push('/login'); return }

    Promise.all([
      storeAPI.members.referralCode().then(r => setReferralCode(r.data.referral_code)),
      storeAPI.members.referrals().then(r => setReferrals(r.data || [])),
    ]).catch(() => {
      toast.error('Failed to load referral data')
    }).finally(() => setLoading(false))
  }, [token])

  const handleCopyCode = () => {
    navigator.clipboard.writeText(referralCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast.success('Referral code copied!')
  }

  const activeReferrals = referrals.filter(r => r.status === 'active').length
  const totalPurchasesFromReferrals = referrals.reduce((sum, r) => sum + (r.total_purchases || 0), 0)

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        <Header />
        <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
          {[1,2,3].map(i => (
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Referrals</h1>
            <p className="text-sm text-gray-500">Invite friends and earn rewards</p>
          </div>
          <Link href="/member/dashboard" className="text-sm text-emerald-600 hover:underline flex items-center gap-1">
            Dashboard <ChevronRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Referral Code Card */}
        <div className="bg-gradient-to-r from-purple-600 to-purple-800 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center gap-2 mb-4">
            <Share2 className="w-5 h-5 text-purple-200" />
            <p className="text-purple-200 text-sm">Your Referral Code</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="bg-white/10 border border-white/20 rounded-lg px-5 py-3 font-mono text-2xl font-bold tracking-[0.2em]">
              {referralCode}
            </div>
            <button
              onClick={handleCopyCode}
              className="p-3 bg-white/10 border border-white/20 rounded-lg hover:bg-white/20 transition"
            >
              {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
            </button>
          </div>
          <p className="text-purple-200 text-xs mt-3">
            Share this code when your friends register. You'll earn rewards when they become active members!
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-xl border p-4 text-center">
            <Users className="w-5 h-5 text-purple-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-gray-900">{referrals.length}</p>
            <p className="text-xs text-gray-400">Total Referrals</p>
          </div>
          <div className="bg-white rounded-xl border p-4 text-center">
            <Award className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-gray-900">{activeReferrals}</p>
            <p className="text-xs text-gray-400">Active</p>
          </div>
          <div className="bg-white rounded-xl border p-4 text-center">
            <TrendingUp className="w-5 h-5 text-blue-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-gray-900">৳{totalPurchasesFromReferrals.toLocaleString()}</p>
            <p className="text-xs text-gray-400">From Referrals</p>
          </div>
        </div>

        {/* How it Works */}
        <div className="bg-white rounded-xl border p-4">
          <h2 className="text-sm font-bold text-gray-900 mb-3">How Referrals Work</h2>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-xs font-bold flex-shrink-0">1</div>
              <div>
                <p className="text-sm font-medium text-gray-700">Share Your Code</p>
                <p className="text-xs text-gray-400">Share your unique referral code with friends and family</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-xs font-bold flex-shrink-0">2</div>
              <div>
                <p className="text-sm font-medium text-gray-700">They Register</p>
                <p className="text-xs text-gray-400">They use your code during registration to become a member</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-xs font-bold flex-shrink-0">3</div>
              <div>
                <p className="text-sm font-medium text-gray-700">Earn Rewards</p>
                <p className="text-xs text-gray-400">You earn loyalty points when your referrals make purchases</p>
              </div>
            </div>
          </div>
        </div>

        {/* Referred Members */}
        <div>
          <h2 className="text-lg font-bold text-gray-900 mb-3">
            Referred Members ({referrals.length})
          </h2>
          {referrals.length > 0 ? (
            <div className="bg-white rounded-xl border divide-y">
              {referrals.map((ref) => (
                <div key={ref.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center">
                      <Users className="w-5 h-5 text-purple-500" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{ref.full_name}</p>
                      <p className="text-xs text-gray-400">{ref.phone}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      ref.status === 'active'
                        ? 'bg-green-100 text-green-700'
                        : ref.status === 'pending'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-gray-100 text-gray-500'
                    }`}>
                      {ref.status}
                    </span>
                    <p className="text-xs text-gray-400 mt-1">৳{ref.total_purchases.toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl border p-8 text-center text-gray-400">
              <Gift className="w-10 h-10 mx-auto mb-3" />
              <p className="text-sm font-medium">No referrals yet</p>
              <p className="text-xs mt-1">Share your code to start earning rewards</p>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  )
}
