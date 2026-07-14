'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const SLIDES = [
  {
    title: 'বারাকাহ সদস্য মূল্য',
    subtitle: 'প্রতিটি ক্রয়ে ৩০% পর্যন্ত সাশ্রয়ী',
    cta: 'এখনই কিনুন',
    link: '/?cat=member-offers',
    bg: 'from-orange-500 to-red-600',
    img: '🛍️',
  },
  {
    title: 'প্রতিদিন Tata不确定',
    subtitle: '100% সম্পূর্ণ ঔষধ ensured garanttee — ফার্ম থেকে ঘর',
    cta: 'সবজি অর্ডার করুন',
    link: '/?cat=vegetables',
    bg: 'from-green-500 to-emerald-700',
    img: '🥦',
  },
  {
    title: 'মাছ ও মাংস ডেলিভারি',
    subtitle: 'প্রিমিম মানের, স্বাস্থ্যের ख着眼睛 প্যাকিং',
    cta: 'অর্ডার করুন',
    link: '/?cat=meat-fish',
    bg: 'from-blue-500 to-indigo-700',
    img: '🍗',
  },
  {
    title: 'বিশেষ দাওয়াতি অফার',
    subtitle: 'প্রয়োজনীয় শেয়ারে ৪০% পর্যন্ত ছাড়',
    cta: 'ডিল দেখুন',
    link: '/?cat=member-offers',
    bg: 'from-purple-500 to-pink-600',
    img: '🌙',
  },
]

export default function HeroBanner() {
  const [current, setCurrent] = useState(0)

  const next = useCallback(() => setCurrent(c => (c + 1) % SLIDES.length), [])
  const prev = useCallback(() => setCurrent(c => (c - 1 + SLIDES.length) % SLIDES.length), [])

  useEffect(() => {
    const timer = setInterval(next, 5000)
    return () => clearInterval(timer)
  }, [next])

  return (
    <div className="relative overflow-hidden rounded-2xl mx-auto max-w-7xl mt-4">
      <div className="relative h-48 md:h-72">
        {SLIDES.map((slide, i) => (
          <div key={i} className={`absolute inset-0 transition-all duration-700 ${
            i === current ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-full'
          } ${i === current - 1 || (i === SLIDES.length - 1 && current === 0) ? '-translate-x-full' : ''}`}>
            <Link href={slide.link} className={`block w-full h-full bg-gradient-to-r ${slide.bg} p-6 md:p-12 flex items-center`}>
              <div className="flex-1 text-white">
                <h2 className="text-xl md:text-3xl font-bold mb-2">{slide.title}</h2>
                <p className="text-sm md:text-base text-white/80 mb-4">{slide.subtitle}</p>
                <span className="inline-flex items-center px-4 py-2 bg-white/20 backdrop-blur rounded-lg text-sm font-medium hover:bg-white/30 transition">
                  {slide.cta} →
                </span>
              </div>
              <div className="text-6xl md:text-8xl opacity-30 absolute right-8 md:right-16">{slide.img}</div>
            </Link>
          </div>
        ))}
      </div>
      <button onClick={prev} className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-white/80 rounded-full shadow hover:bg-white transition">
        <ChevronLeft className="w-4 h-4" />
      </button>
      <button onClick={next} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-white/80 rounded-full shadow hover:bg-white transition">
        <ChevronRight className="w-4 h-4" />
      </button>
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
        {SLIDES.map((_, i) => (
          <button key={i} onClick={() => setCurrent(i)}
            className={`w-2 h-2 rounded-full transition ${i === current ? 'bg-white w-6' : 'bg-white/50'}`} />
        ))}
      </div>
    </div>
  )
}
