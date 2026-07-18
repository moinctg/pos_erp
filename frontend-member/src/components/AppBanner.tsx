'use client'

import { Smartphone, Download, Star } from 'lucide-react'

export default function AppBanner() {
  return (
    <div className="bg-gradient-to-r from-primary-600 via-primary-700 to-primary-800 rounded-2xl p-6 md:p-8 text-white relative overflow-hidden">
      {/* Background Decorations */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
      <div className="absolute top-10 right-20 text-6xl opacity-10 animate-float">📱</div>

      <div className="relative flex flex-col md:flex-row items-center gap-6">
        {/* Content */}
        <div className="flex-1 text-center md:text-left">
          <h3 className="text-xl md:text-2xl font-bold mb-2">
            বারাকাহ মোবাইল অ্যাপ ডাউনলোড করুন
          </h3>
          <p className="text-sm text-white/70 mb-4 max-w-md">
            আমাদের অ্যাপ দিয়ে সহজেই অর্ডার করুন, ট্র্যাক করুন এবং বিশেষ অ্যাপ-এক্সক্লুসিভ ডিল পান!
          </p>

          {/* Rating */}
          <div className="flex items-center gap-2 justify-center md:justify-start mb-4">
            <div className="flex gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
              ))}
            </div>
            <span className="text-xs text-white/60">৪.৮/৫ (১০,০০০+ ডাউনলোড)</span>
          </div>

          {/* Download Buttons */}
          <div className="flex gap-3 justify-center md:justify-start">
            <button className="flex items-center gap-2 px-4 py-2.5 bg-black/30 backdrop-blur-sm rounded-xl hover:bg-black/50 transition">
              <span className="text-xl">▶️</span>
              <div className="text-left">
                <p className="text-[8px] text-white/60 leading-none">GET IT ON</p>
                <p className="text-sm font-semibold">Google Play</p>
              </div>
            </button>
            <button className="flex items-center gap-2 px-4 py-2.5 bg-black/30 backdrop-blur-sm rounded-xl hover:bg-black/50 transition">
              <span className="text-xl">🍎</span>
              <div className="text-left">
                <p className="text-[8px] text-white/60 leading-none">Download on the</p>
                <p className="text-sm font-semibold">App Store</p>
              </div>
            </button>
          </div>
        </div>

        {/* Phone Mockup */}
        <div className="hidden md:flex flex-shrink-0">
          <div className="relative">
            <div className="w-40 h-72 bg-gray-900 rounded-3xl border-4 border-gray-700 shadow-2xl flex items-center justify-center overflow-hidden">
              <div className="w-36 h-64 bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl flex flex-col items-center justify-center text-center p-4">
                <Smartphone className="w-10 h-10 text-white/80 mb-2" />
                <p className="text-xs font-bold text-white">Barakah</p>
                <p className="text-[8px] text-white/60">Cloud Mart</p>
                <div className="mt-3 flex gap-1">
                  <div className="w-6 h-6 bg-white/20 rounded" />
                  <div className="w-6 h-6 bg-white/20 rounded" />
                  <div className="w-6 h-6 bg-white/20 rounded" />
                </div>
              </div>
            </div>
            {/* Floating Elements */}
            <div className="absolute -top-2 -right-2 w-8 h-8 bg-secondary-500 rounded-full flex items-center justify-center text-xs animate-float shadow-lg">🎁</div>
            <div className="absolute -bottom-2 -left-2 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-xs animate-float floating-delay-2 shadow-lg">✓</div>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="relative mt-6 grid grid-cols-3 gap-4">
        {[
          { icon: '🚚', label: 'দ্রুত ডেলিভারি' },
          { icon: '💳', label: 'নিরাপদ পেমেন্ট' },
          { icon: '🎁', label: 'এক্সক্লুসিভ ডিল' },
        ].map(f => (
          <div key={f.label} className="text-center">
            <span className="text-2xl block mb-1">{f.icon}</span>
            <span className="text-[10px] text-white/70">{f.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
