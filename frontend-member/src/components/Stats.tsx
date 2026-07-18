'use client'

import { useEffect, useRef, useState } from 'react'
import { TrendingUp } from 'lucide-react'

const stats = [
  { value: 500, suffix: '+', label: 'সক্রিয় সদস্য', icon: '👥' },
  { value: 10000, suffix: '+', label: 'প্রোডাক্ট', icon: '📦' },
  { value: 5, suffix: 'Cr+', label: 'বার্ষিক বিক্রি', prefix: '৳', icon: '💰' },
  { value: 98, suffix: '%', label: 'সন্তুষ্টির হার', icon: '⭐' },
]

function CircularProgress({ value, max, size = 80, strokeWidth = 4 }: { value: number; max: number; size?: number; strokeWidth?: number }) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const progress = (value / max) * circumference

  return (
    <svg width={size} height={size} className="progress-ring">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="rgba(255,255,255,0.1)"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="white"
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={circumference - progress}
        strokeLinecap="round"
        className="transition-all duration-2000 ease-out"
      />
    </svg>
  )
}

export default function Stats() {
  const [isVisible, setIsVisible] = useState(false)
  const [counts, setCounts] = useState(stats.map(() => 0))
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
        }
      },
      { threshold: 0.3 }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!isVisible) return
    const intervals = stats.map((stat, i) => {
      const max = stat.value
      const step = Math.max(1, Math.floor(max / 60))
      return setInterval(() => {
        setCounts(prev => {
          const next = [...prev]
          if (next[i] < max) next[i] = Math.min(next[i] + step, max)
          return [...next]
        })
      }, 25)
    })
    return () => intervals.forEach(clearInterval)
  }, [isVisible])

  return (
    <div ref={ref} className="relative py-16 md:py-20 bg-gradient-to-r from-primary-800 via-primary-700 to-primary-900 overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-10" />
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-400/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-secondary-400/10 rounded-full blur-3xl" />

      <div className="relative max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
          {stats.map((stat, i) => (
            <div
              key={i}
              className={`text-center transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
              style={{ transitionDelay: `${i * 150}ms` }}
            >
              <div className="relative inline-flex items-center justify-center mb-3">
                <CircularProgress value={counts[i]} max={stat.value} size={90} strokeWidth={3} />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xl">{stat.icon}</span>
                </div>
              </div>
              <div className="text-2xl md:text-3xl font-bold text-white mb-1">
                {stat.prefix || ''}{counts[i].toLocaleString('bn-BD')}{stat.suffix}
              </div>
              <div className="text-white/60 text-xs md:text-sm font-medium flex items-center justify-center gap-1">
                <TrendingUp className="w-3 h-3 text-green-400" />
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
