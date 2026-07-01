'use client'

import { useState } from 'react'
import Link from 'next/link'
import api from '@/lib/api'
import { toast } from 'sonner'
import { ArrowLeft, User, Phone, Fingerprint, MapPin, Calendar, DollarSign } from 'lucide-react'

export default function RegisterPage() {
  const [form, setForm] = useState({
    full_name: '', phone: '', email: '', nid_number: '',
    date_of_birth: '', gender: '', occupation: '',
    present_address: '', permanent_address: '',
    division: '', district: '', upazila: '',
    monthly_contribution: '',
  })
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/members/register', {
        ...form,
        monthly_contribution: parseFloat(form.monthly_contribution) || 0,
      })
      setDone(true)
      toast.success('Registration submitted for approval')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Registration failed')
    }
    setLoading(false)
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-500 to-primary-900 p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <User className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Registration Submitted!</h1>
          <p className="text-gray-500 mb-6">Your membership application is being reviewed. You will be notified once approved.</p>
          <Link href="/" className="text-primary-600 hover:underline text-sm">Back to store</Link>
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
            <p className="text-sm text-gray-500 mt-1">Join our cooperative society</p>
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
