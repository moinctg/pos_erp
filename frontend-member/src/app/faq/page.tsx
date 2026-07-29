'use client'

import { useState } from 'react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SEOHead from '@/components/SEOHead'
import { ChevronDown, Search } from 'lucide-react'

const FAQS = [
  { q: 'কিভাবে অর্ডার করব?', a: 'পণ্য ব্রাউজ করুন, কার্টে যোগ করুন, চেকআউটে গিয়ে ডেলিভারি ঠিকানা ও পেমেন্ট মেথড নির্বাচন করে অর্ডার কনফার্ম করুন।' },
  { q: 'পেমেন্ট অপশন কী কী?', a: 'আমরা bKash, Nagad, Rocket, SSL Commerz, Bangla QR, মেম্বার ক্রেডিট ও ক্যাশ অন ডেলিভারি সুবিধা প্রদান করি।' },
  { q: 'ডেলিভারি চার্জ কত?', a: '১,০০০ টাকার উপরে অর্ডারে ফ্রি ডেলিভারি। এর নিচে ৫০ টাকা চার্জ প্রযোজ্য (৫০০ টাকার বেশি অর্ডারে ৫%)।' },
  { q: 'কতদিনে ডেলিভারি পাব?', a: 'চট্টগ্রাম শহরে একই দিনে ডেলিভারি। শহরতলিতে ২৪-৪৮ ঘন্টা। দেশের অন্যান্য স্থানে ৩-৫ কার্যদিবস।' },
  { q: 'প্রোডাক্ট রিটার্ন নীতি কী?', a: 'পণ্য হাতে পেয়ে ক্ষতিগ্রস্ত বা ভুল পণ্য পেলে ৭ দিনের মধ্যে রিটার্ন করতে পারবেন।' },
  { q: 'মেম্বারশিপ কিভাবে নেব?', a: 'রেজিস্ট্রেশন পেজে গিয়ে আপনার তথ্য দিয়ে মেম্বারশিপ নিন। মেম্বারদের জন্য বিশেষ মূল্য, ক্যাশব্যাক ও প্রফিট শেয়ারিং সুবিধা রয়েছে।' },
  { q: 'ক্যাশ অন ডেলিভারি কি সম্ভব?', a: 'হ্যাঁ, আমরা ক্যাশ অন ডেলিভারি সুবিধা প্রদান করি। পণ্য হাতে পেয়ে পেমেন্ট করুন।' },
  { q: 'কুপন কোড কিভাবে ব্যবহার করব?', a: 'কার্ট পৃষ্ঠায় কুপন কোড ইনপুট করে Apply বাটনে ক্লিক করুন। বৈধ কুপন হলে ডিসকাউন্ট স্বয়ংক্রিয়ভাবে প্রয়োগ হবে।' },
  { q: 'অর্ডার বাতিল করতে চাইলে কী করব?', a: 'আমার অর্ডার পৃষ্ঠায় গিয়ে পেন্ডিং বা কনফার্মড অর্ডার বাতিল করতে পারবেন। অর্ডার ডেলিভারি শুরু হয়ে গেলে বাতিল করা সম্ভব নয়।' },
  { q: 'লয়ালটি পয়েন্ট কি কাজে লাগে?', a: 'প্রতি ১০ টাকা কেন্দ্রে ১ পয়েন্ট জমা হয়। পয়েন্ট ভবিষ্যতে বিশেষ ছাড় ও এক্সক্লুসিভ অফারে ব্যবহার করতে পারবেন।' },
]

export default function FAQPage() {
  const [open, setOpen] = useState<number | null>(null)
  const [search, setSearch] = useState('')

  const filtered = FAQS.filter(f =>
    f.q.toLowerCase().includes(search.toLowerCase()) ||
    f.a.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <SEOHead title="FAQ - সচরাচর জিজ্ঞাসা" description="বারাকাহ ক্লাউড মার্ট সম্পর্কে সচরাচর জিজ্ঞাসা ও উত্তর" />
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">সচরাচর জিজ্ঞাসা</h1>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="প্রশ্ন খুঁজুন..." className="w-full pl-10 pr-4 py-3 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-200" />
        </div>

        <div className="space-y-2">
          {filtered.map((faq, i) => (
            <div key={i} className="bg-white rounded-xl border overflow-hidden transition-all">
              <button onClick={() => setOpen(open === i ? null : i)}
                className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-gray-50 transition">
                <span className="font-medium text-gray-900 text-sm">{faq.q}</span>
                <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${open === i ? 'rotate-180' : ''}`} />
              </button>
              {open === i && (
                <div className="px-5 pb-4 text-sm text-gray-600 leading-relaxed animate-fade-in-down">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <Footer />
    </div>
  )
}
