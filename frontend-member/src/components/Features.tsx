'use client'

import { useEffect, useRef, useState } from 'react'
import { ShoppingBag, Truck, BadgePercent, Shield, Users, Gift, Sparkles, Clock, CreditCard } from 'lucide-react'

const features = [
  { icon: BadgePercent, title: 'সদস্য মূল্য', description: 'আপনার সহকারী সদস্যপদের মাধ্যমে হাজার হাজার প্রোডাক্টে বিশেষ ছাড়।', color: 'from-primary-500 to-primary-600' },
  { icon: Gift, title: 'লয়্যালটি রিওয়ার্ড', description: 'প্রতিটি ক্রয়ে পয়েন্ট অর্জন করুন এবং বিনামূল্যে পণ্যে রিডিম করুন।', color: 'from-secondary-500 to-secondary-600' },
  { icon: Truck, title: 'ফ্রি ডেলিভারি', description: '৳১,০০০+ অর্ডারে বিনামূল্যে হোম ডেলিভারি। দুপুর ২টার আগে অর্ডারে একই দিনে ডেলিভারি।', color: 'from-blue-500 to-blue-600' },
  { icon: Shield, title: 'মানের নিশ্চয়তা', description: 'প্রতিটি প্রোডাক্ট মান পরীক্ষিত। ১০০% সন্তুষ্টি নাহলে টাকা ফেরত।', color: 'from-purple-500 to-purple-600' },
  { icon: Clock, title: 'মাসিক বাধ্যবাধকতা', description: 'আপনার মাসিক ক্রয়ের প্রয়োজনীয়তা পূরণ করুন এবং বোনাস পয়েন্ট অর্জন করুন।', color: 'from-cyan-500 to-cyan-600' },
  { icon: CreditCard, title: 'মেম্বার ক্রেডিট', description: 'এখন কিনুন, পরে পেমেন্ট করুন। নমনীয় পরিশোধের বিকল্প।', color: 'from-pink-500 to-pink-600' },
]

export default function Features() {
  const [isVisible, setIsVisible] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setIsVisible(true) },
      { threshold: 0.1 }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className="relative py-16 md:py-24 bg-white overflow-hidden">
      <div className="absolute inset-0 bg-glow" />

      <div className="relative max-w-7xl mx-auto px-4">
        <div className={`text-center mb-12 transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-50 text-primary-700 text-sm font-medium mb-4">
            <Sparkles className="w-4 h-4" />
            কেন আমাদের বেছে নেবেন?
          </span>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900">
            আপনার প্রয়োজনীয় সব কিছু।{' '}
            <span className="text-gradient">কোনো অতিরিক্ত নয়।</span>
          </h2>
          <p className="mt-3 text-gray-500 max-w-xl mx-auto text-sm md:text-base">
            সহকারী সদস্যদের জন্য, সহকারী সদস্যদের দ্বারা তৈরি।
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feature, i) => (
            <div
              key={i}
              className={`group p-6 rounded-2xl border border-gray-100 hover:border-primary-100 bg-white card-hover transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
              style={{ transitionDelay: `${i * 100}ms` }}
            >
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-lg`}>
                <feature.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-base font-semibold text-gray-900 mb-2">{feature.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
