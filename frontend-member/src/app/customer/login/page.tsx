'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, User, Mail, Lock, UserPlus, ShoppingBag } from 'lucide-react'
import { storeAPI } from '@/lib/api'
import { toast } from 'sonner'

export default function CustomerLogin() {
  const [form, setForm] = useState({ username: '', password: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await storeAPI.customers.login(form.username, form.password)
      localStorage.setItem('customer_token', res.data.access_token)
      localStorage.removeItem('member_token')
      toast.success('Welcome back!')
      window.location.href = '/'
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Invalid username or password')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border shadow-sm p-6 md:p-8">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="w-8 h-8 text-green-600" />
            </div>
            <h1 className="text-xl font-bold text-gray-900">Customer Login</h1>
            <p className="text-sm text-gray-500 mt-1">Sign in to your customer account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Username</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="text" value={form.username} onChange={e => setForm({...form, username: e.target.value})}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-green-500" required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-green-500" required />
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 transition disabled:opacity-50">
              {loading ? 'Signing in...' : 'Sign In'} <ShoppingBag className="w-4 h-4" />
            </button>
          </form>

          <p className="text-xs text-gray-400 text-center mt-6">
            Not a customer? <Link href="/customer/register" className="text-green-600 hover:underline">Create account</Link>
            <br />
            Member? <Link href="/login" className="text-blue-600 hover:underline">Member login</Link>
          </p>
          <p className="text-center mt-4">
            <Link href="/" className="text-sm text-gray-500 hover:text-green-600">← Back to store</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
