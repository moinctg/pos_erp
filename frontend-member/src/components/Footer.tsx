'use client'

import Link from 'next/link'
import { Facebook, Twitter, Youtube, Instagram, Mail, Phone, MapPin, ChevronRight } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 mt-12">
      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">P</div>
              <span className="text-xl font-bold text-white">POS Store</span>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed mb-4">
              Bangladesh&apos;s leading cooperative super shop. Member-exclusive pricing, fresh groceries, 
              electronics, household essentials — delivered to your doorstep.
            </p>
            <div className="flex gap-3">
              {[Facebook, Twitter, Youtube, Instagram].map((Icon, i) => (
                <a key={i} href="#" className="w-9 h-9 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-blue-600 transition">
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
                <MapPin className="w-4 h-4 mt-0.5 text-blue-400 shrink-0" />
                <p className="text-sm text-gray-400">123 Main Street, Gulshan-1, Dhaka 1212, Bangladesh</p>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-blue-400 shrink-0" />
                <p className="text-sm text-gray-400">+880-2-1234567, +880-1700-000000</p>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                <p className="text-sm text-gray-400">support@posstore.com</p>
              </div>
              <div className="mt-4">
                <p className="text-xs text-gray-500 mb-2">We Accept</p>
                <div className="flex gap-2 text-2xl">
                  <span title="bKash">💳</span>
                  <span title="Nagad">📱</span>
                  <span title="Rocket">🚀</span>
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
          <p>© {new Date().getFullYear()} POS Cooperative Society Ltd. All rights reserved.</p>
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
