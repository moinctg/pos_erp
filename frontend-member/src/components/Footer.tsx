'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Facebook, Twitter, Youtube, Instagram, Mail, Phone, MapPin, ChevronRight, MessageCircle, ArrowUp, Shield, Truck, RotateCcw, CreditCard } from 'lucide-react'

const FOOTER_LINKS = {
  about: [
    { label: 'আমাদের সম্পর্কে', href: '#' },
    { label: 'যোগাযোগ', href: '#' },
    { label: 'ক্যারিয়ার', href: '#' },
    { label: 'ব্লগ', href: '#' },
  ],
  help: [
    { label: 'শিপিং তথ্য', href: '#' },
    { label: 'রিফান্ড পলিসি', href: '#' },
    { label: 'প্রাইভেসি পলিসি', href: '#' },
    { label: 'শর্তাবলী', href: '#' },
    { label: 'FAQ', href: '#' },
  ],
  categories: [
    { label: 'গ্রোসারি', href: '/?cat=grocery' },
    { label: 'সবজি', href: '/?cat=vegetables' },
    { label: 'মাছ ও মাংস', href: '/?cat=meat-fish' },
    { label: 'দুগ্ধ ও ডিম', href: '/?cat=dairy' },
    { label: 'ফলমূল', href: '/?cat=fruits' },
    { label: 'হাউসহোল্ড', href: '/?cat=household' },
    { label: 'ফার্মেসি', href: '/?cat=pharmacy' },
    { label: 'ইলেকট্রনিক্স', href: '/?cat=electronics' },
  ],
}

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 mt-12 pb-20 md:pb-0">
      {/* Trust Bar */}
      <div className="bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { icon: Truck, label: 'ফ্রি ডেলিভারি', sub: '৳১,০০০+ অর্ডারে' },
              { icon: RotateCcw, label: '৭ দিনের রিফান্ড', sub: 'সহজ রিটার্ন' },
              { icon: Shield, label: 'নিরাপদ পেমেন্ট', sub: 'SSLCommerz সিকিউর্ড' },
              { icon: CreditCard, label: 'EMI সুবিধা', sub: 'সকল কার্ডে' },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-700 rounded-lg flex items-center justify-center shrink-0">
                  <item.icon className="w-5 h-5 text-primary-400" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">{item.label}</p>
                  <p className="text-[10px] text-gray-400">{item.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <Image src="/logo.png" alt="Barakah Cloud Mart Logo" width={150} height={150} className="h-12 w-auto rounded-lg" />
            </div>
            <p className="text-sm text-gray-400 leading-relaxed mb-4">
              বারাকাহ কনজ্যুমার্স ক্লাউড মার্ট — ন্যায্য মূল্যে উন্নত পণ্য, ক্রয় করে হোন ধন্য। উন্নত মানের নিশ্চয়তা, ন্যায্য মূল্যে সেরা পণ্য, দ্রুত ডেলিভারি, বিশ্বস্ত কেনাকাটার নির্ভরযোগ্য ঠিকানা।
            </p>

            {/* Social */}
            <div className="flex gap-2 mb-4">
              {[Facebook, Twitter, Youtube, Instagram].map((Icon, i) => (
                <a key={i} href="#" className="w-9 h-9 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-primary-600 transition-all duration-300 hover:scale-110 hover:shadow-lg">
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>

            {/* Newsletter */}
            <div>
              <p className="text-xs font-semibold text-white mb-2">নিউজলেটার সাবস্ক্রাইব করুন</p>
              <div className="flex gap-2">
                <input
                  type="email"
                  placeholder="আপনার ইমেইল"
                  className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white placeholder-gray-500 outline-none focus:border-primary-500 transition"
                />
                <button className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition">
                  সাবস্ক্রাইব
                </button>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wide">দ্রুত লিংক</h3>
            <div className="space-y-2.5">
              {FOOTER_LINKS.about.map(link => (
                <Link key={link.label} href={link.href} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition animated-underline">
                  <ChevronRight className="w-3 h-3" /> {link.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Help */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wide">সাহায্য</h3>
            <div className="space-y-2.5">
              {FOOTER_LINKS.help.map(link => (
                <Link key={link.label} href={link.href} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition animated-underline">
                  <ChevronRight className="w-3 h-3" /> {link.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wide">যোগাযোগ</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 mt-0.5 text-primary-400 shrink-0" />
                <p className="text-sm text-gray-400">প্যারেড ময়দান পূর্ব পাশে, চকবাজার, চট্টগ্রাম</p>
              </div>
              <div className="flex items-center gap-2.5">
                <MessageCircle className="w-4 h-4 text-green-400 shrink-0" />
                <a href="https://wa.me/8801894657403" className="text-sm text-gray-400 hover:text-white transition">WhatsApp: 01894657403</a>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-primary-400 shrink-0" />
                <a href="mailto:info@barakahcloudmart.com" className="text-sm text-gray-400 hover:text-white transition">info@barakahcloudmart.com</a>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-primary-400 shrink-0" />
                <a href="tel:+8801894657403" className="text-sm text-gray-400 hover:text-white transition">+880 1894-657403</a>
              </div>

              {/* Payment Methods */}
              <div className="mt-4">
                <p className="text-xs text-gray-500 mb-2 font-medium">আমরা গ্রহণ করি</p>
                <div className="flex flex-wrap gap-2">
                  {['bKash', 'Nagad', 'Rocket', 'SSLCommerz', 'VISA'].map(method => (
                    <span key={method} className="px-2.5 py-1 bg-gray-800 rounded text-[10px] font-medium text-gray-300 border border-gray-700">
                      {method}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-gray-500">
          <p>© {new Date().getFullYear()} বারাকাহ কনজ্যুমার্স ক্লাউড মার্ট। সর্বস্বত্ব সংরক্ষিত।</p>
          <div className="flex gap-4">
            <Link href="#" className="hover:text-white transition">প্রাইভেসি</Link>
            <Link href="#" className="hover:text-white transition">শর্তাবলী</Link>
            <Link href="#" className="hover:text-white transition">রিফান্ড</Link>
            <Link href="#" className="hover:text-white transition">সাইটম্যাপ</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
