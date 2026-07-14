'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ShoppingCart, TrendingUp, Truck, Shield, ArrowRight, Sparkles, Star, Zap, ChevronRight } from 'lucide-react'

export default function Hero() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const [isVisible, setIsVisible] = useState(false)
  const heroRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setIsVisible(true)
    const handleMouseMove = (e: MouseEvent) => {
      if (heroRef.current) {
        const rect = heroRef.current.getBoundingClientRect()
        setMousePos({ x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height })
      }
    }
    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [])

  return (
    <div ref={heroRef} className="relative min-h-[90vh] flex items-center overflow-hidden bg-gradient-to-br from-green-900 via-green-800 to-emerald-900">
      {/* Animated background grid */}
      <div className="absolute inset-0 bg-grid opacity-20" />

      {/* Gradient orbs */}
      <div
        className="absolute w-[600px] h-[600px] rounded-full bg-green-400/20 blur-3xl transition-all duration-1000"
        style={{ left: `${mousePos.x * 30}%`, top: `${mousePos.y * 30}%` }}
      />
      <div
        className="absolute w-[400px] h-[400px] rounded-full bg-emerald-400/15 blur-3xl transition-all duration-1000"
        style={{ right: `${(1 - mousePos.x) * 20}%`, bottom: `${(1 - mousePos.y) * 20}%` }}
      />

      {/* Floating shapes */}
      <div className="absolute top-20 left-10 w-20 h-20 border border-white/10 rounded-2xl rotate-45 animate-float opacity-30" />
      <div className="absolute bottom-32 right-16 w-32 h-32 border border-white/10 rounded-full animate-float opacity-20" style={{ animationDelay: '2s' }} />

      <div className="relative max-w-7xl mx-auto px-4 py-20 w-full">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left content */}
          <div className={`space-y-8 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'}`}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/10 text-white/80 text-sm font-medium animate-fade-in-down">
              <Sparkles className="w-4 h-4 text-yellow-400" />
              <span>বারাকাহ কনজ্যুমার্স ক্লাউড মার্ট</span>
            </div>

            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white leading-tight">
              Your
              <span className="text-gradient block mt-2">Community Shop,</span>
              Reimagined
            </h1>

            <p className="text-lg md:text-xl text-white/70 max-w-lg leading-relaxed text-balance">
              বারাকাহ কনজ্যুমার্স ক্লাউড মার্ট থেকে উন্নত মুল্যে উন্নত পণ্য ক্রয় করুন। বারাকাহ আপনাকে ন্যায়্য মূল্যে উন্নত মানের, নিশ্চয়তা, ডেলিভারি এবং সেরা পণ্য সরবরাহ করে।
            </p>

            <div className="flex flex-wrap gap-4">
              <Link href="/register" className="btn-primary text-base px-8 py-3 group">
                সদস্যতা নিন
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link href="/" className="btn-secondary border-white/30 text-white hover:bg-white hover:text-green-800 text-base px-8 py-3">
                এখনই কেনাকাটা শুরু করুন
              </Link>
            </div>

            <div className="flex items-center gap-8 text-white/60 text-sm">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                <span>উন্নত পণ্য</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-green-400" />
                <span>ফ্রি ডেলিভারি</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                <span>100% ফ্রেশ</span>
              </div>
            </div>
          </div>

          {/* Right - animated illustration */}
          <div className={`hidden lg:flex items-center justify-center transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10'}`}>
            <div className="relative w-full max-w-lg">
              {/* Main card */}
              <div className="glass rounded-3xl p-8 space-y-6 animate-float">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
                      <ShoppingCart className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <p className="text-gray-900 font-semibold">বারাকাহ কার্ট</p>
                      <p className="text-gray-500 text-sm">3 পণ্য</p>
                    </div>
                  </div>
                  <span className="text-green-600 font-bold text-lg">৳1,247</span>
                </div>

                <div className="space-y-3">
                  {
                    [
                      { name: 'জৈব চাল - 5kg', price: '৳375', status: 'সদস্য মূল্য' },
                      { name: 'সবজি প্যাক', price: '৳180', status: 'স্টকে আছে' },
                      { name: 'রান্নার তেল - 2L', price: '৳692', status: 'ডিসকাউন্ট' },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-gray-50/50 hover:bg-gray-100/50 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-2 h-2 rounded-full bg-green-500" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">{item.name}</p>
                            <p className="text-xs text-gray-400">{item.status}</p>
                          </div>
                        </div>
                        <span className="text-sm font-semibold text-gray-900">{item.price}</span>
                      </div>
                    ))
                  }
                </div>

                <button className="w-full btn-primary">
                  <ShoppingCart className="w-4 h-4" />
                  Checkout · ৳1,247
                </button>
              </div>

              {/* Floating badges */}
              <div className="absolute -top-4 -right-4 glass rounded-2xl px-4 py-3 animate-float" style={{ animationDelay: '1s' }}>
                <div className="flex items-center gap-2">
                  <Truck className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="text-xs text-gray-400">ডেলিভারি</p>
                    <p className="text-sm font-semibold text-gray-900">আজই ফ্রি</p>
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-4 -left-4 glass rounded-2xl px-4 py-3 animate-float" style={{ animationDelay: '2s' }}>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                  <div>
                    <p className="text-xs text-gray-400">সদস্য সংরক্ষণ</p>
                    <p className="text-sm font-semibold text-gray-900"></p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}