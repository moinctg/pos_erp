'use client'

import { useState } from 'react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SEOHead from '@/components/SEOHead'
import { Mail, Phone, MapPin, MessageCircle, Send } from 'lucide-react'
import { toast } from 'sonner'

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })
  const [sending, setSending] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSending(true)
    await new Promise(r => setTimeout(r, 1000))
    toast.success('আপনার বার্তা পাঠানো হয়েছে! আমরা শীঘ্রই যোগাযোগ করব।')
    setForm({ name: '', email: '', subject: '', message: '' })
    setSending(false)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <SEOHead title="যোগাযোগ" description="বারাকাহ ক্লাউড মার্টের সাথে যোগাযোগ করুন" />
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
        <h1 className="text-3xl font-bold text-gray-900">যোগাযোগ</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: MapPin, title: 'ঠিকানা', desc: 'প্যারেড ময়দান পূর্ব পাশে, চকবাজার, চট্টগ্রাম' },
            { icon: Phone, title: 'ফোন', desc: '+880 1894-657403' },
            { icon: Mail, title: 'ইমেইল', desc: 'info@barakahcloudmart.com' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-white rounded-xl border p-6 text-center hover:shadow-lg transition">
              <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center mx-auto mb-3">
                <Icon className="w-6 h-6 text-primary-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
              <p className="text-sm text-gray-500">{desc}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white rounded-xl border p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">আমাদের বার্তা পাঠান</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="text" placeholder="আপনার নাম" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-200" />
              <input type="email" placeholder="আপনার ইমেইল" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-200" />
              <input type="text" placeholder="বিষয়" value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} required className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-200" />
              <textarea placeholder="আপনার বার্তা" value={form.message} onChange={e => setForm({...form, message: e.target.value})} required rows={4} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-200" />
              <button type="submit" disabled={sending} className="btn-primary flex items-center gap-2">
                <Send className="w-4 h-4" /> {sending ? 'পাঠানো হচ্ছে...' : 'বার্তা পাঠান'}
              </button>
            </form>
          </div>

          <div className="bg-gradient-to-br from-primary-50 to-secondary-50 rounded-xl border p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">WhatsApp</h2>
            <p className="text-gray-600 mb-4">তাৎক্ষণিক যোগাযোগের জন্য WhatsApp এ মেসেজ দিন:</p>
            <a href="https://wa.me/8801894657403" target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-green-500 text-white rounded-xl font-medium hover:bg-green-600 transition">
              <MessageCircle className="w-5 h-5" /> WhatsApp: 01894657403
            </a>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}
