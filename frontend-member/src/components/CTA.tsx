'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Sparkles, ShoppingBag } from 'lucide-react'

export default function CTA() {
  const [isVisible, setIsVisible] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setIsVisible(true) },
      { threshold: 0.3 }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className="relative py-24 overflow-hidden">
      <div className="absolute inset-0 hero-gradient-alt opacity-95" />
      <div className="absolute inset-0 bg-grid opacity-10" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-white/10 rounded-full blur-3xl" />

      <div className={`relative max-w-4xl mx-auto px-4 text-center transition-all duration-1000 ${isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/10 text-white/80 text-sm font-medium mb-6">
          <Sparkles className="w-4 h-4 text-yellow-400" />
          Become a Member Today
        </div>
        <h2 className="text-3xl md:text-5xl font-bold text-white mb-6 leading-tight">
          Ready to Start Saving?<br />
          <span className="text-white/80">Join Your Community Cooperative</span>
        </h2>
        <p className="text-lg text-white/70 max-w-2xl mx-auto mb-10">
          Register online in minutes. Get instant access to member prices, delivery,
          credit, and monthly rewards. No hidden fees, no minimum commitment.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link href="/register" className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-white text-primary-700 font-semibold hover:bg-gray-100 active:scale-95 transition-all duration-200 shadow-xl group">
            <ShoppingBag className="w-5 h-5" />
            Register Free
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link href="/login" className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl border-2 border-white/30 text-white font-semibold hover:bg-white/10 active:scale-95 transition-all duration-200">
            Member Login
          </Link>
        </div>
      </div>
    </div>
  )
}
