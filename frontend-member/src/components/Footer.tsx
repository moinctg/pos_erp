'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Facebook, Twitter, Youtube, Instagram, Mail, Phone, MapPin, ChevronRight, MessageCircle } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 mt-12">
      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Image src="/logo.png" alt="Barakah Cloud Mart Logo" width={150} height={150} className="rounded-full" />
              <span className="text-xl font-bold text-white">Barakah Cloud Mart</span>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed mb-4">
              {"Barakah Consumers Cloud Mart — ন্যায্য মূল্যে উন্নত পণ্য, ক্রয় করে হোন ধন্য। উন্নত মানের নিশ্চয়তা, ন্যায্য মূল্যে সেরা পণ্য, দ্রুত ডেলিভারি, বিশ্বস্ত কেনাকাটার নির্ভরযোগ্য ঠিকানা।"}
            </p>
            <div className="flex gap-3">
              {[Facebook, Twitter, Youtube, Instagram].map((Icon, i) => (
                <a key={i} href="#" className="w-9 h-9 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-green-600 transition">
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wide">Quick Links</h3>
            <div className="space-y-2.5">
              {['About Us', 'Contact Us', 'Careers', 'Terms & Conditions', 'Privacy Policy', 'Refund Policy', 'FAQ'].map(link => (
                <Link key={link} href="#" className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition">
                  <ChevronRight className="w-3 h-3" /> {link}
                </Link>
              ))}
            </div>  
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wide">Categories</h3>
            <div className="space-y-2.5">
              {['Grocery', 'Fresh Vegetables', 'Fish & Meat', 'Dairy & Eggs', 'Fruits', 'Household', 'Pharmacy', 'Electronics', 'Fashion', 'Member Offers'].map(cat => (
                <Link key={cat} href={`/?cat=${cat.toLowerCase().replace(/\s+/g, '-')}`}
                  className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition">
                  <ChevronRight className="w-3 h-3" /> {cat}
                </Link>
              ))}
            </div>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wide">Contact Us</h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 mt-0.5 text-green-400 shrink-0" />
                <p className="text-sm text-gray-400">{"প্যারেড ময়দান পূর্ব পাশে, টাকশাহ মিয়া জামে মসজিদ সংলগ্ন, চকবাজার, চট্টগ্রাম"}</p>
              </div>
              <div className="flex items-center gap-3">
                <MessageCircle className="w-4 h-4 text-green-400 shrink-0" />
                <a href="https://wa.me/8801894657403" className="text-sm text-gray-400 hover:text-white">WhatsApp: 01894657403</a>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-green-400 shrink-0" />
                <a href="mailto:info@barakahcloudmart.com" className="text-sm text-gray-400 hover:text-white">info@barakahcloudmart.com</a>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-green-400 shrink-0" />
                <a href="tel:+8801894657403" className="text-sm text-gray-400 hover:text-white">+880 1894-657403</a>
              </div>
              <div className="mt-4">
                <p className="text-xs text-gray-500 mb-2">We Accept</p>
                <div className="flex gap-2 text-2xl">
                  <span title="SSLCommerz">💳</span>
                  <span title="bKash">📱</span>
                  <span title="Nagad">💳</span>
                  <span title="Cash on Delivery">💵</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-gray-500">
          <p>© {new Date().getFullYear()} Barakah Consumers Cloud Mart. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="#" className="hover:text-white">Privacy</Link>
            <Link href="#" className="hover:text-white">Terms</Link>
            <Link href="#" className="hover:text-white">Refund</Link>
            <Link href="#" className="hover:text-white">Sitemap</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
