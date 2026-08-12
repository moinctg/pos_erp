'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Flame, Info, ChevronRight } from 'lucide-react'

export default function PromoStrip() {
  const [banners, setBanners] = useState<any[]>([])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const { storeAPI } = await import('@/lib/api')
        const res = await storeAPI.storefront.banners()
        const all = Array.isArray(res.data) ? res.data : []
        if (!cancelled) setBanners(all.filter((b: any) => b.section === 'hot_sale' || b.section === 'info'))
      } catch { /* ignore */ }
    })()
    return () => { cancelled = true }
  }, [])

  if (banners.length === 0) return null

  return (
    <div className="space-y-3">
      {banners.map((b, i) => (
        <Link
          key={b.id || i}
          href={b.link || '/'}
          className={`block rounded-2xl bg-gradient-to-r ${b.bg || 'from-orange-500 to-red-500'} p-4 md:p-5 text-white relative overflow-hidden group`}
        >
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-1 right-6 text-6xl">{b.emoji || (b.section === 'hot_sale' ? '🔥' : '💡')}</div>
          </div>
          {(b.decor_emojis || []).map((emoji: string, j: number) => (
            <div key={j} className={`absolute text-xl opacity-20 floating floating-delay-${(j % 3) + 1}`}
              style={{ top: `${20 + j * 20}%`, right: `${12 + j * 12}%` }}>
              {emoji}
            </div>
          ))}
          <div className="relative flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm shrink-0">
                {b.section === 'hot_sale'
                  ? <Flame className="w-5 h-5" />
                  : <Info className="w-5 h-5" />}
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm md:text-base">{b.title}</p>
              {b.subtitle && <p className="text-xs text-white/80 line-clamp-1">{b.subtitle}</p>}
            </div>
            {b.cta_text && (
              <span className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 bg-white/20 backdrop-blur-sm rounded-lg text-xs font-medium group-hover:bg-white/30 transition">
                {b.cta_text}
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            )}
          </div>
        </Link>
      ))}
    </div>
  )
}