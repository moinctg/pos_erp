'use client'

import { useEffect, useRef, useState } from 'react'
import { TrendingUp } from 'lucide-react'

const stats = [
  { value: '500+', label: 'Active Members' },
  { value: '10,000+', label: 'Products' },
  { value: '৳5Cr+', label: 'Annual Sales' },
  { value: '98%', label: 'Satisfaction Rate' },
]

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
      { threshold: 0.5 }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!isVisible) return
    const intervals = stats.map((stat, i) => {
      const max = parseInt(stat.value.replace(/[^0-9]/g, ''))
      const step = Math.max(1, Math.floor(max / 50))
      return setInterval(() => {
        setCounts(prev => {
          const next = [...prev]
          if (next[i] < max) next[i] = Math.min(next[i] + step, max)
          return [...next]
        })
      }, 30)
    })
    return () => intervals.forEach(clearInterval)
  }, [isVisible])

  return (
    <div ref={ref} className="relative py-20 bg-gradient-to-r from-primary-900 via-primary-800 to-accent-900 overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-10" />

      <div className="relative max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, i) => (
            <div
              key={i}
              className={`text-center transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
              style={{ transitionDelay: `${i * 150}ms` }}
            >
              <div className="text-4xl md:text-5xl font-bold text-white mb-2">
                {stat.value.includes('+') ? `${counts[i]}+` : stat.value.includes('%') ? `${counts[i]}%` : stat.value.includes('Cr') ? `৳${counts[i]}Cr+` : stat.value}
              </div>
              <div className="text-white/60 text-sm font-medium flex items-center justify-center gap-1">
                <TrendingUp className="w-4 h-4 text-green-400" />
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
