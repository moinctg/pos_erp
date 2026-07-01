'use client'

import { useEffect, useRef, useState } from 'react'
import { ShoppingBag, Truck, BadgePercent, Shield, Users, Gift, Sparkles, Clock, CreditCard } from 'lucide-react'

const features = [
  { icon: BadgePercent, title: 'Member Prices', description: 'Exclusive discounts on thousands of products with your cooperative membership.' },
  { icon: Gift, title: 'Loyalty Rewards', description: 'Earn points on every purchase and redeem them for free products and special offers.' },
  { icon: Truck, title: 'Free Delivery', description: 'Free home delivery on orders over ৳1,000. Same-day delivery for orders before 2 PM.' },
  { icon: Shield, title: 'Quality Guaranteed', description: 'Every product is quality-checked. 100% satisfaction or your money back.' },
  { icon: Clock, title: 'Monthly Obligation', description: 'Meet your monthly purchase requirement and earn bonus loyalty points.' },
  { icon: CreditCard, title: 'Member Credit', description: 'Shop now, pay later with your member credit limit. Flexible repayment options.' },
]

export default function Features() {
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
    <div ref={ref} className="relative py-24 bg-white overflow-hidden">
      <div className="absolute inset-0 bg-glow" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-primary-400/5 rounded-full blur-3xl" />

      <div className="relative max-w-7xl mx-auto px-4">
        <div className={`text-center mb-16 transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-50 text-primary-700 text-sm font-medium mb-4">
            <Sparkles className="w-4 h-4" />
            Why Choose Us
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
            Everything You Need.{' '}
            <span className="text-gradient">Nothing You Don't.</span>
          </h2>
          <p className="mt-4 text-gray-500 max-w-2xl mx-auto text-lg">
            Built for cooperative members, by cooperative members. Our platform combines
            the best of modern eCommerce with community values.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <div
              key={i}
              className={`group p-8 rounded-2xl border border-gray-100 hover:border-primary-100 bg-white card-hover transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
              style={{ transitionDelay: `${i * 100}ms` }}
            >
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300">
                <feature.icon className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">{feature.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
