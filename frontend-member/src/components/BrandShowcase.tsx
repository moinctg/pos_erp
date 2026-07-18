'use client'

import { useRef, useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

function PranLogo() {
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10">
      <rect width="120" height="40" rx="4" fill="#E31837"/>
      <text x="60" y="27" textAnchor="middle" fontFamily="Arial Black, sans-serif" fontSize="22" fontWeight="900" fill="white" letterSpacing="2">PRAN</text>
    </svg>
  )
}

function RflLogo() {
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10">
      <rect width="120" height="40" rx="4" fill="#003DA5"/>
      <text x="60" y="18" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="10" fontWeight="700" fill="white">Radhuli</text>
      <text x="60" y="32" textAnchor="middle" fontFamily="Arial Black, sans-serif" fontSize="16" fontWeight="900" fill="#FFD700" letterSpacing="1">RFL</text>
    </svg>
  )
}

function AciLogo() {
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10">
      <rect width="120" height="40" rx="4" fill="#00843D"/>
      <text x="60" y="28" textAnchor="middle" fontFamily="Arial Black, sans-serif" fontSize="24" fontWeight="900" fill="white" letterSpacing="3">ACI</text>
    </svg>
  )
}

function SquareLogo() {
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10">
      <rect width="120" height="40" rx="4" fill="#1A1F71"/>
      <rect x="8" y="8" width="24" height="24" rx="3" fill="none" stroke="white" strokeWidth="2.5"/>
      <text x="78" y="27" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" fontWeight="700" fill="white" letterSpacing="1">Square</text>
    </svg>
  )
}

function MaricoLogo() {
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10">
      <rect width="120" height="40" rx="4" fill="#F47920"/>
      <text x="60" y="27" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="16" fontWeight="700" fill="white" letterSpacing="2">MARICO</text>
    </svg>
  )
}

function NestleLogo() {
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10">
      <rect width="120" height="40" rx="4" fill="#8B0000"/>
      <text x="60" y="27" textAnchor="middle" fontFamily="Georgia, serif" fontSize="17" fontWeight="700" fill="white" letterSpacing="1">Nestlé</text>
    </svg>
  )
}

function UnileverLogo() {
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10">
      <rect width="120" height="40" rx="4" fill="#1F36C7"/>
      <text x="60" y="16" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="8" fill="white">★</text>
      <text x="60" y="30" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="12" fontWeight="700" fill="white" letterSpacing="1">Unilever</text>
    </svg>
  )
}

function CocacolaLogo() {
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10">
      <rect width="120" height="40" rx="4" fill="#F40009"/>
      <text x="60" y="27" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize="15" fontWeight="700" fontStyle="italic" fill="white" letterSpacing="0.5">Coca-Cola</text>
    </svg>
  )
}

function PepsicoLogo() {
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10">
      <rect width="120" height="40" rx="4" fill="#004B93"/>
      <circle cx="60" cy="20" r="14" fill="none" stroke="white" strokeWidth="1.5"/>
      <path d="M46 14 Q60 8 74 14 Q68 20 74 26 Q60 32 46 26 Q52 20 46 14Z" fill="#E32934" opacity="0.9"/>
      <text x="60" y="38" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="6" fill="white" letterSpacing="2">PEPSICO</text>
    </svg>
  )
}

function BashundharaLogo() {
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10">
      <rect width="120" height="40" rx="4" fill="#8B0000"/>
      <text x="60" y="17" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="7" fill="#FFD700" letterSpacing="3">BASHUNDHARA</text>
      <text x="60" y="32" textAnchor="middle" fontFamily="Arial Black, sans-serif" fontSize="11" fontWeight="900" fill="white">GROUP</text>
    </svg>
  )
}

function OlympicLogo() {
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10">
      <rect width="120" height="40" rx="4" fill="#006B3F"/>
      <circle cx="35" cy="20" r="8" fill="none" stroke="#FFD700" strokeWidth="2"/>
      <circle cx="50" cy="20" r="8" fill="none" stroke="#FFD700" strokeWidth="2"/>
      <text x="88" y="25" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="10" fontWeight="700" fill="white" letterSpacing="1">OLYMPIC</text>
    </svg>
  )
}

function AarongLogo() {
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10">
      <rect width="120" height="40" rx="4" fill="#8B4513"/>
      <text x="60" y="16" textAnchor="middle" fontFamily="Georgia, serif" fontSize="8" fill="#FFD700">✂</text>
      <text x="60" y="30" textAnchor="middle" fontFamily="Georgia, serif" fontSize="14" fontWeight="700" fill="white" letterSpacing="2">Aarong</text>
    </svg>
  )
}

function TeletalkLogo() {
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10">
      <rect width="120" height="40" rx="4" fill="#00A651"/>
      <text x="60" y="27" textAnchor="middle" fontFamily="Arial Black, sans-serif" fontSize="14" fontWeight="900" fill="white" letterSpacing="1">TELETALK</text>
    </svg>
  )
}

function WaltonLogo() {
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10">
      <rect width="120" height="40" rx="4" fill="#003366"/>
      <text x="60" y="16" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="7" fill="#00BFFF" letterSpacing="4">★</text>
      <text x="60" y="30" textAnchor="middle" fontFamily="Arial Black, sans-serif" fontSize="13" fontWeight="900" fill="white" letterSpacing="2">WALTON</text>
    </svg>
  )
}

function PolarLogo() {
  return (
    <svg viewBox="0 0 120 40" className="w-full h-10">
      <rect width="120" height="40" rx="4" fill="#0054A6"/>
      <circle cx="30" cy="20" r="10" fill="white" opacity="0.2"/>
      <text x="72" y="27" textAnchor="middle" fontFamily="Arial Black, sans-serif" fontSize="16" fontWeight="900" fill="white" letterSpacing="1">POLAR</text>
    </svg>
  )
}

const BRANDS = [
  { name: 'PRAN', Component: PranLogo, color: 'hover:shadow-red-200' },
  { name: 'RFL', Component: RflLogo, color: 'hover:shadow-blue-200' },
  { name: 'ACI', Component: AciLogo, color: 'hover:shadow-green-200' },
  { name: 'Square', Component: SquareLogo, color: 'hover:shadow-indigo-200' },
  { name: 'Marico', Component: MaricoLogo, color: 'hover:shadow-orange-200' },
  { name: 'Nestlé', Component: NestleLogo, color: 'hover:shadow-red-200' },
  { name: 'Unilever', Component: UnileverLogo, color: 'hover:shadow-blue-200' },
  { name: 'Coca-Cola', Component: CocacolaLogo, color: 'hover:shadow-red-200' },
  { name: 'PepsiCo', Component: PepsicoLogo, color: 'hover:shadow-blue-200' },
  { name: 'Bashundhara', Component: BashundharaLogo, color: 'hover:shadow-amber-200' },
  { name: 'Olympic', Component: OlympicLogo, color: 'hover:shadow-green-200' },
  { name: 'Aarong', Component: AarongLogo, color: 'hover:shadow-amber-200' },
  { name: 'Teletalk', Component: TeletalkLogo, color: 'hover:shadow-green-200' },
  { name: 'Walton', Component: WaltonLogo, color: 'hover:shadow-blue-200' },
  { name: 'Polar', Component: PolarLogo, color: 'hover:shadow-blue-200' },
]

export default function BrandShowcase() {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)
  const [isPaused, setIsPaused] = useState(false)

  const checkScroll = () => {
    if (!scrollRef.current) return
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current
    setCanScrollLeft(scrollLeft > 0)
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 10)
  }

  useEffect(() => { checkScroll() }, [])

  // Infinite auto-scroll
  useEffect(() => {
    if (isPaused) return
    const el = scrollRef.current
    if (!el) return

    const interval = setInterval(() => {
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 5) {
        el.scrollLeft = 0
      } else {
        el.scrollLeft += 1
      }
    }, 30)

    return () => clearInterval(interval)
  }, [isPaused])

  const scroll = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return
    scrollRef.current.scrollBy({ left: dir === 'left' ? -250 : 250, behavior: 'smooth' })
    setTimeout(checkScroll, 400)
  }

  return (
    <div className="bg-white rounded-2xl border p-4 md:p-6 overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <span className="text-xl">🏷️</span> জনপ্রিয় ব্র্যান্ড
        </h2>
        <span className="text-xs text-primary-600 font-medium cursor-pointer hover:underline">সব ব্র্যান্ড →</span>
      </div>

      <div
        className="relative group"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {canScrollLeft && (
          <button onClick={() => scroll('left')}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-white/95 rounded-full shadow-lg hover:bg-white transition-all opacity-0 group-hover:opacity-100 -translate-x-2 border">
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        <div ref={scrollRef} onScroll={checkScroll}
          className="flex gap-3 overflow-x-auto scrollbar-hide pb-2"
        >
          {BRANDS.map((brand) => (
            <div
              key={brand.name}
              className={`flex-none w-[130px] md:w-[160px] bg-white rounded-xl border border-gray-100 p-2 flex items-center justify-center hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 cursor-pointer ${brand.color}`}
            >
              <brand.Component />
            </div>
          ))}
        </div>

        {canScrollRight && (
          <button onClick={() => scroll('right')}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-white/95 rounded-full shadow-lg hover:bg-white transition-all opacity-0 group-hover:opacity-100 translate-x-2 border">
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  )
}
