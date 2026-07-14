'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { storeAPI } from '@/lib/api'
import { setMemberToken } from '@/lib/utils'
import { User, Phone, CreditCard, ArrowRight } from 'lucide-react'
import { toast } from 'sonner'

export default function LoginPage() {
  const router = useRouter()
  const [phone, setPhone] = useState('')
  const [membershipNumber, setMembershipNumber] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await storeAPI.members.login(phone, membershipNumber)
      setMemberToken(res.data.access_token)
      if (res.data.member) {
        localStorage.setItem('member_data', JSON.stringify(res.data.member))
      }
      toast.success('Welcome back!')
      const params = new URLSearchParams(window.location.search)
      router.push(params.get('redirect') || '/')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Invalid phone or membership number')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Header />
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border shadow-sm p-6 md:p-8">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-8 h-8 text-blue-600" />
            </div>
            <h1 className="text-xl font-bold text-gray-900">Member Login</h1>
            <p className="text-sm text-gray-500 mt-1">Sign in to access member pricing & orders</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="01XXXXXXXXX" required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Membership Number</label>
              <div className="relative">
                <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="text" value={membershipNumber} onChange={e => setMembershipNumber(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter membership number" required />
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition disabled:opacity-50">
              {loading ? 'Signing in...' : 'Sign In'} <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-xs text-gray-400 text-center mt-4">
            Wrong account type?{' '}
            <Link href="/customer/login" className="text-green-600 hover:underline">Customer login</Link>
          </p>

          <p className="text-xs text-gray-400 text-center mt-2">
            Not a member yet?{' '}
            <Link href="/register" className="text-blue-600 hover:underline">Register as member</Link>
          </p>
        </div>
      </div>
      <Footer />
    </div>
  )
}
