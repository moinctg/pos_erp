'use client'

import Link from 'next/link'
import { ShoppingCart, Heart, Package, Phone, Mail, MapPin, Facebook, Twitter, Instagram } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2 text-white font-bold text-xl">
              <ShoppingCart className="w-6 h-6 text-primary-400" />
              POS Store
            </Link>
            <p className="text-sm leading-relaxed text-gray-400">
              A member-owned cooperative society providing quality products
              at affordable prices since 2020.
            </p>
            <div className="flex gap-3">
              <a href="#" className="w-10 h-10 rounded-xl bg-gray-800 flex items-center justify-center hover:bg-primary-600 transition-colors">
                <Facebook className="w-5 h-5" />
              </a>
              <a href="#" className="w-10 h-10 rounded-xl bg-gray-800 flex items-center justify-center hover:bg-primary-600 transition-colors">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="#" className="w-10 h-10 rounded-xl bg-gray-800 flex items-center justify-center hover:bg-primary-600 transition-colors">
                <Instagram className="w-5 h-5" />
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-white font-semibold">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/" className="hover:text-primary-400 transition-colors">Shop Products</Link></li>
              <li><Link href="/register" className="hover:text-primary-400 transition-colors">Become a Member</Link></li>
              <li><Link href="/orders" className="hover:text-primary-400 transition-colors">Track Order</Link></li>
              <li><Link href="/cart" className="hover:text-primary-400 transition-colors">Shopping Cart</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-white font-semibold">Member Benefits</h4>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2"><Package className="w-4 h-4 text-primary-400" /> Member-Only Prices</li>
              <li className="flex items-center gap-2"><Heart className="w-4 h-4 text-primary-400" /> Loyalty Points</li>
              <li className="flex items-center gap-2"><Package className="w-4 h-4 text-primary-400" /> Free Delivery</li>
              <li className="flex items-center gap-2"><Heart className="w-4 h-4 text-primary-400" /> Monthly Rewards</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-white font-semibold">Contact Us</h4>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2"><MapPin className="w-4 h-4 text-primary-400" /> 123 Cooperative Road, Dhaka</li>
              <li className="flex items-center gap-2"><Phone className="w-4 h-4 text-primary-400" /> +880 1700-000000</li>
              <li className="flex items-center gap-2"><Mail className="w-4 h-4 text-primary-400" /> info@posstore.coop</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-500">
          <p>&copy; {new Date().getFullYear()} POS Store Cooperative. All rights reserved.</p>
          <div className="flex gap-6">
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span>Refund Policy</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
