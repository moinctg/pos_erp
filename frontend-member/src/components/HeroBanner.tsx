'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, ShoppingCart } from 'lucide-react'

const SLIDES = [
  {
    title: 'বারাকাহ সদস্য মূল্য',
    subtitle: 'প্রতিটি ক্রয়ে ৩০% পর্যন্ত সাশ্রয়ী',
    cta: 'এখনই কিনুন',
    link: '/?cat=member-offers',
    bg: 'from-primary-600 to-primary-800',
    accent: 'from-secondary-400 to-secondary-600',
    emoji: '🛍️',
    decorEmoji: ['🎯', '💎', '✨'],
  },
  {
    title: 'তাজা সবজি সরাসরি খামার থেকে',
    subtitle: '১০০% অর্গানিক, ফার্ম থেকে সরাসরি আপনার দোরগোড়ায়',
    cta: 'সবজি অর্ডার করুন',
    link: '/?cat=vegetables',
    bg: 'from-emerald-500 to-green-700',
    accent: 'from-lime-400 to-green-500',
    emoji: '🥦',
    decorEmoji: ['🌿', '🥗', '🌱'],
  },
  {
    title: 'প্রিমিয়াম মাছ ও মাংস',
    subtitle: 'স্বাস্থ্যসম্মত প্যাকিং, দ্রুত ডেলিভারি',
    cta: 'অর্ডার করুন',
    link: '/?cat=meat-fish',
    bg: 'from-blue-500 to-indigo-700',
    accent: 'from-cyan-400 to-blue-500',
    emoji: '🍗',
    decorEmoji: ['🐟', '🥩', '🍖'],
  },
  {
    title: 'বিশেষ দাওয়াতি অফার',
    subtitle: 'প্রয়োজনীয় পণ্যে ৪০% পর্যন্ত ছাড়',
    cta: 'ডিল দেখুন',
    link: '/?cat=member-offers',
    bg: 'from-purple-500 to-pink-600',
    accent: 'from-pink-400 to-rose-500',
    emoji: '🌙',
    decorEmoji: ['⭐', '🎁', '💫'],
  },
]

export default function HeroBanner() {
  const [current, setCurrent] = useState(0)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const [progress, setProgress] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<NodeJS.Timeout | null>(null)
  const [slides, setSlides] = useState<any[]>(SLIDES)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const { storeAPI } = await import('@/lib/api')
        const res = await storeAPI.storefront.banners()
        const data = Array.isArray(res.data) ? res.data.filter((b: any) => b.section === 'hero') : []
        if (!cancelled && data.length > 0) {
          setSlides(data.map((b: any) => ({
            title: b.title,
            subtitle: b.subtitle || '',
            cta: b.cta_text || 'Shop Now',
            link: b.link || '/',
            bg: b.bg || 'from-primary-600 to-primary-800',
            accent: b.accent || 'from-secondary-400 to-secondary-600',
            emoji: b.emoji || '🛍️',
            decorEmoji: Array.isArray(b.decor_emojis) && b.decor_emojis.length ? b.decor_emojis : ['🎯', '💎', '✨'],
          })))
        }
      } catch { /* fall back to defaults */ }
    })()
    return () => { cancelled = true }
  }, [])

  const next = useCallback(() => setCurrent(c => (c + 1) % slides.length), [slides.length])
  const prev = useCallback(() => setCurrent(c => (c - 1 + slides.length) % slides.length), [slides.length])

  // Auto rotate
  useEffect(() => {
    setProgress(0)
    const duration = 5000
    const interval = 50
    let elapsed = 0

    progressRef.current = setInterval(() => {
      elapsed += interval
      setProgress((elapsed / duration) * 100)
      if (elapsed >= duration) {
        next()
      }
    }, interval)

    return () => { if (progressRef.current) clearInterval(progressRef.current) }
  }, [current, next])

  // Parallax on mouse move
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 20
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 20
    setMousePos({ x, y })
  }

  const handleMouseLeave = () => setMousePos({ x: 0, y: 0 })

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden rounded-2xl mx-auto max-w-7xl mt-4 group"
    >
      <div className="relative h-52 md:h-80 lg:h-96">
        {slides.map((slide, i) => (
          <div
            key={i}
            className={`absolute inset-0 transition-all duration-700 ease-out ${
              i === current
                ? 'opacity-100 scale-100 z-10'
                : i < current || (i === slides.length - 1 && current === 0)
                  ? 'opacity-0 scale-95 -z-10'
                  : 'opacity-0 scale-95 -z-10'
            }`}
          >
            <Link href={slide.link} className="block w-full h-full">
              <div className={`w-full h-full bg-gradient-to-r ${slide.bg} p-6 md:p-12 lg:p-16 flex items-center relative overflow-hidden`}>
                {/* Animated Background Pattern */}
                <div className="absolute inset-0 opacity-10">
                  <div
                    className="absolute top-10 right-20 text-8xl md:text-[12rem] transition-transform duration-1000"
                    style={{ transform: `translate(${mousePos.x * 0.5}px, ${mousePos.y * 0.5}px)` }}
                  >
                    {slide.emoji}
                  </div>
                </div>

                {/* Floating Decorative Elements */}
                {slide.decorEmoji.map((emoji: string, j: number) => (
                  <div
                    key={j}
                    className={`absolute text-2xl md:text-4xl opacity-20 floating floating-delay-${j + 1}`}
                    style={{
                      top: `${20 + j * 25}%`,
                      right: `${10 + j * 15}%`,
                      transform: `translate(${mousePos.x * (0.3 + j * 0.2)}px, ${mousePos.y * (0.3 + j * 0.2)}px)`,
                    }}
                  >
                    {emoji}
                  </div>
                ))}

                {/* Content */}
                <div className="flex-1 relative z-10">
                  <div className={`transition-all duration-700 delay-100 ${i === current ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
                    <h2 className="text-xl md:text-3xl lg:text-4xl font-bold text-white mb-3 leading-tight">
                      {slide.title}
                    </h2>
                    <p className="text-sm md:text-base text-white/80 mb-5 max-w-md leading-relaxed">
                      {slide.subtitle}
                    </p>
                    <span className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/20 backdrop-blur-sm rounded-xl text-sm font-medium text-white hover:bg-white/30 transition-all duration-300 group/btn">
                      <ShoppingCart className="w-4 h-4" />
                      {slide.cta}
                      <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </div>

                {/* Gradient Overlay */}
                <div className={`absolute inset-0 bg-gradient-to-l from-transparent via-transparent to-black/20`} />
              </div>
            </Link>
          </div>
        ))}
      </div>

      {/* Navigation Arrows */}
      <button
        onClick={(e) => { e.preventDefault(); prev() }}
        className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-white/80 backdrop-blur-sm rounded-full shadow-lg hover:bg-white transition-all opacity-0 group-hover:opacity-100 z-20"
      >
        <ChevronLeft className="w-5 h-5 text-gray-700" />
      </button>
      <button
        onClick={(e) => { e.preventDefault(); next() }}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white/80 backdrop-blur-sm rounded-full shadow-lg hover:bg-white transition-all opacity-0 group-hover:opacity-100 z-20"
      >
        <ChevronRight className="w-5 h-5 text-gray-700" />
      </button>

      {/* Dots + Progress */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={(e) => { e.preventDefault(); setCurrent(i) }}
            className="relative h-2 rounded-full overflow-hidden transition-all duration-300"
            style={{ width: i === current ? 40 : 10 }}
          >
            <div className="absolute inset-0 bg-white/30 rounded-full" />
            {i === current && (
              <div
                className="absolute inset-0 bg-white rounded-full origin-left"
                style={{ transform: `scaleX(${progress / 100})`, transformOrigin: 'left' }}
              />
            )}
          </button>
        ))}
      </div>
    </div>
  )
}
