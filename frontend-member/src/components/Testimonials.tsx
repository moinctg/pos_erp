'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Sparkles, ShoppingBag, Star } from 'lucide-react'

const testimonials = [
  { name: 'Abdul Karim', role: 'Member since 2020', text: 'The member prices alone save our family ৳2,000+ every month. The monthly obligation system keeps us on track with our budget.', rating: 5 },
  { name: 'Fatima Begum', role: 'Member since 2021', text: 'Free delivery and quality products. I can order everything from rice to detergent and get it delivered the same day.', rating: 5 },
  { name: 'Rafiq Hasan', role: 'Member since 2019', text: 'Being part of the cooperative means we own the store. The dividends at year-end are a wonderful bonus for our family.', rating: 5 },
]

export default function Testimonials() {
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
    <div ref={ref} className="relative py-24 bg-gray-50 overflow-hidden">
      <div className="absolute inset-0 bg-glow" />
      <div className="relative max-w-7xl mx-auto px-4">
        <div className={`text-center mb-16 transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-50 text-primary-700 text-sm font-medium mb-4">
            <Sparkles className="w-4 h-4" />
            Member Testimonials
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
            Loved by{' '}
            <span className="text-gradient">500+ Members</span>
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <div
              key={i}
              className={`p-8 rounded-2xl bg-white border border-gray-100 card-hover transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
              style={{ transitionDelay: `${i * 150}ms` }}
            >
              <div className="flex gap-1 mb-4">
                {Array.from({ length: t.rating }).map((_, j) => (
                  <Star key={j} className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                ))}
              </div>
              <p className="text-gray-600 leading-relaxed mb-6">&ldquo;{t.text}&rdquo;</p>
              <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white font-bold text-sm">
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
      </div>
    </div>
  )
}
