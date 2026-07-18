'use client'

import { useEffect, useRef, useState } from 'react'
import { Sparkles, Star, ChevronLeft, ChevronRight, Quote } from 'lucide-react'

const testimonials = [
  { name: 'আব্দুল করিম', role: '২০২০ সাল থেকে সদস্য', text: 'সদস্যদের মূল্য আমাদের পরিবারের প্রতি মাসে ৳২,০০০+ সাশ্রয় করে। মাসিক বাধ্যবাধকতা সিস্টেম আমাদের বাজেটে রাখে।', rating: 5, color: 'from-primary-500 to-primary-600' },
  { name: 'ফাতিমা বেগম', role: '২০২১ সাল থেকে সদস্য', text: 'বিনামূল্যে ডেলিভারি এবং মানসম্মত প্রোডাক্ট। চাল থেকে ডিটারজেন্ট সব কিছু একই দিনে ডেলিভারি পাই।', rating: 5, color: 'from-secondary-500 to-secondary-600' },
  { name: 'রফিক হাসান', role: '২০১৯ সাল থেকে সদস্য', text: 'সহকারীর অংশীদার হওয়ার মানে আমরা দোকানের মালিক। বছরের শেষে ডিভিডেন্ড আমাদের পরিবারের জন্য একটি চমৎকার বোনাস।', rating: 5, color: 'from-purple-500 to-purple-600' },
  { name: 'নাসরিন আক্তার', role: '২০২২ সাল থেকে সদস্য', text: 'অনলাইনে অর্ডার করা খুব সহজ। প্রোডাক্টের মান সবসময় ভালো। ডেলিভারি ম্যানও খুব ভদ্র।', rating: 5, color: 'from-cyan-500 to-cyan-600' },
  { name: 'মোহাম্মদ রাশেদ', role: '২০২৩ সাল থেকে সদস্য', text: 'ক্যাশব্যাক সিস্টেম খুব ভালো। প্রতিটি অর্ডারে টাকা ফিরে পাওয়া যায়। সদস্য হওয়ার সিদ্ধান্ত সঠিক ছিল।', rating: 4, color: 'from-pink-500 to-pink-600' },
  { name: 'সাবরিনা ইসলাম', role: '২০২১ সাল থেকে সদস্য', text: 'প্রতিটি অর্ডারে গুণগত মান নিশ্চিত। যদি কোনো সমস্যা হয়, সাপোর্ট টিম দ্রুত সমাধান করে।', rating: 5, color: 'from-amber-500 to-amber-600' },
]

export default function Testimonials() {
  const [isVisible, setIsVisible] = useState(false)
  const [activePage, setActivePage] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const itemsPerPage = typeof window !== 'undefined' && window.innerWidth < 768 ? 1 : 3
  const totalPages = Math.ceil(testimonials.length / itemsPerPage)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setIsVisible(true) },
      { threshold: 0.1 }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  // Auto rotate
  useEffect(() => {
    const timer = setInterval(() => {
      setActivePage(p => (p + 1) % totalPages)
    }, 6000)
    return () => clearInterval(timer)
  }, [totalPages])

  const scrollToPage = (page: number) => {
    setActivePage(page)
    if (scrollRef.current) {
      const width = scrollRef.current.clientWidth
      scrollRef.current.scrollTo({ left: page * width, behavior: 'smooth' })
    }
  }

  return (
    <div ref={ref} className="relative py-16 md:py-24 bg-gray-50 overflow-hidden">
      <div className="absolute inset-0 bg-glow" />

      <div className="relative max-w-7xl mx-auto px-4">
        <div className={`text-center mb-12 transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-50 text-primary-700 text-sm font-medium mb-4">
            <Sparkles className="w-4 h-4" />
            সদস্যদের মতামত
          </span>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900">
            <span className="text-gradient">৫০০+ সদস্য</span> দ্বারা ভালোবাসা
          </h2>
        </div>

        {/* Testimonials Carousel */}
        <div className="relative">
          <div
            ref={scrollRef}
            className="flex overflow-x-auto scrollbar-hide snap-x snap-mandatory gap-5 pb-4"
          >
            {testimonials.map((t, i) => (
              <div
                key={i}
                className={`flex-none w-full md:w-[calc(33.333%-14px)] snap-start p-6 rounded-2xl bg-white border border-gray-100 card-hover transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
                style={{ transitionDelay: `${i * 100}ms` }}
              >
                {/* Quote Icon */}
                <div className="mb-4">
                  <Quote className="w-8 h-8 text-primary-200" />
                </div>

                {/* Rating */}
                <div className="flex gap-1 mb-3">
                  {Array.from({ length: 5 }).map((_, j) => (
                    <Star key={j} className={`w-4 h-4 ${j < t.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'}`} />
                  ))}
                </div>

                {/* Text */}
                <p className="text-gray-600 leading-relaxed mb-6 text-sm">&ldquo;{t.text}&rdquo;</p>

                {/* Author */}
                <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
                  <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${t.color} flex items-center justify-center text-white font-bold text-xs shadow-md`}>
                    {t.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-center gap-3 mt-6">
            <button
              onClick={() => scrollToPage(Math.max(0, activePage - 1))}
              className="p-2 bg-white border rounded-full shadow hover:bg-gray-50 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex gap-1.5">
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => scrollToPage(i)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    i === activePage ? 'bg-primary-600 w-6' : 'bg-gray-300 w-2 hover:bg-gray-400'
                  }`}
                />
              ))}
            </div>
            <button
              onClick={() => scrollToPage(Math.min(totalPages - 1, activePage + 1))}
              className="p-2 bg-white border rounded-full shadow hover:bg-gray-50 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
