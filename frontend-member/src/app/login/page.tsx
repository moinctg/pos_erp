'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { storeAPI } from '@/lib/api'
import { setMemberToken } from '@/lib/utils'
import { toast } from 'sonner'
import { User, Phone, Fingerprint, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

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
      localStorage.setItem('member_data', JSON.stringify(res.data.member))
      toast.success('Login successful')
      router.push('/')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Login failed')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-500 to-primary-900 p-4">
      <div className="w-full max-w-sm">
        <Link href="/" className="inline-flex items-center gap-1 text-white/80 hover:text-white mb-6 text-sm">
          <ArrowLeft className="w-4 h-4" /> Back to store
        </Link>
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <User className="w-8 h-8 text-primary-600" />
            </div>
            <h1 className="text-xl font-bold text-gray-900">Member Login</h1>
            <p className="text-sm text-gray-500 mt-1">Enter your credentials to shop</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="01XXXXXXXXX" required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Membership Number</label>
              <div className="relative">
                <Fingerprint className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="text" value={membershipNumber} onChange={e => setMembershipNumber(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="M-XXXXX" required />
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition disabled:opacity-50">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
          <p className="text-center text-xs text-gray-400 mt-4">
            New member? <Link href="/register" className="text-primary-600 hover:underline">Register here</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
