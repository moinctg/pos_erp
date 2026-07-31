'use client'

import { useState } from 'react'
import Link from 'next/link'
import api from '@/lib/api'
import { toast } from 'sonner'
import { ArrowLeft, User, Phone, Fingerprint, MapPin, Calendar, DollarSign, Copy, CheckCircle2, Users } from 'lucide-react'

export default function RegisterPage() {
  const [form, setForm] = useState({
    full_name: '', phone: '', email: '', nid_number: '',
    date_of_birth: '', gender: '', occupation: '',
    present_address: '', permanent_address: '',
    division: '', district: '', upazila: '',
    monthly_contribution: '', referral_code: '',
  })
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [data, setData] = useState<any>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const payload: any = { ...form }
      payload.monthly_contribution = parseFloat(form.monthly_contribution) || 0
      if (!form.referral_code) delete payload.referral_code
      const res = await api.post('/members/register', payload)
      setData(res.data)
      setDone(true)
      toast.success('Registration submitted for approval')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Registration failed')
    }
    setLoading(false)
  }

  const membership = data?.membership_number || ''
  const memberId = data?.member_id || ''

  const copy = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success('Copied')
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-500 to-primary-900 p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md text-center space-y-4">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Registration Submitted!</h1>
          <p className="text-gray-500">{"আপনার সদস্যতা নিবন্ধন Bàibert হয়েছে। অ্যাডমিন অনুমোদনের পর লগইন করতে পারবেন।"}</p>

          <div className="bg-gray-50 rounded-xl p-4 text-left space-y-2 text-sm">
            <p className="text-xs text-gray-500 uppercase">Your Credentials (required for login)</p>
            <div className="flex items-center justify-between">
              <span className="text-gray-700">Membership Number</span>
              <button onClick={() => copy(membership)} className="flex items-center gap-1 text-green-700 font-medium">
                {membership} <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700">Phone</span>
              <span className="text-gray-900 font-medium">{form.phone}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700">Member ID</span>
              <span className="text-gray-500 text-xs">{memberId}</span>
            </div>
          </div>

          <Link href="/login" className="inline-block w-full py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition">Go to Login</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-500 to-primary-900 p-4">
      <div className="max-w-2xl mx-auto">
        <Link href="/" className="inline-flex items-center gap-1 text-white/80 hover:text-white mb-4 text-sm">
          <ArrowLeft className="w-4 h-4" /> Back to store
        </Link>
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-gray-900">Member Registration</h1>
            <p className="text-sm text-gray-500 mt-1">{"বারাকাহ কনজ্যুমার্স ক্লাউড মার্ট — সদস্যতা"}</p>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
              <input type="text" value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})}
                className="w-full px-3 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
              <input type="tel" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})}
                className="w-full px-3 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})}
                className="w-full px-3 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">NID Number</label>
              <input type="text" value={form.nid_number} onChange={e => setForm({...form, nid_number: e.target.value})}
                className="w-full px-3 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
              <input type="date" value={form.date_of_birth} onChange={e => setForm({...form, date_of_birth: e.target.value})}
                className="w-full px-3 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
              <select value={form.gender} onChange={e => setForm({...form, gender: e.target.value})}
                className="w-full px-3 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500">
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Occupation</label>
              <input type="text" value={form.occupation} onChange={e => setForm({...form, occupation: e.target.value})}
                className="w-full px-3 py-2.5 border rounded-xl text-sm outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Contribution (৳)</label>
              <input type="number" value={form.monthly_contribution} onChange={e => setForm({...form, monthly_contribution: e.target.value})}
                className="w-full px-3 py-2.5 border rounded-xl text-sm outline-none" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Present Address</label>
              <textarea value={form.present_address} onChange={e => setForm({...form, present_address: e.target.value})}
                className="w-full px-3 py-2.5 border rounded-xl text-sm outline-none" rows={2} />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Permanent Address</label>
              <textarea value={form.permanent_address} onChange={e => setForm({...form, permanent_address: e.target.value})}
                className="w-full px-3 py-2.5 border rounded-xl text-sm outline-none" rows={2} />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Referral Code (optional)</label>
              <div className="flex items-center gap-2">
                <input type="text" value={form.referral_code} onChange={e => setForm({...form, referral_code: e.target.value})}
                  placeholder="Enter referral code from a friend"
                  className="flex-1 px-3 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500" />
                <Users className="w-5 h-5 text-gray-300" />
              </div>
              <p className="text-xs text-gray-400 mt-1">If you were referred by an existing member, enter their code</p>
            </div>
            <button type="submit" disabled={loading}
              className="md:col-span-2 py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition disabled:opacity-50">
              {loading ? 'Submitting...' : 'Submit Registration'}
            </button>
          </form>
          <p className="text-center text-xs text-gray-400 mt-4">
            Already a member? <Link href="/login" className="text-primary-600 hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
