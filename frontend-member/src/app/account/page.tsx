'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { storeAPI } from '@/lib/api'
import { getCustomerToken, getMemberToken } from '@/lib/utils'
import { User, Package, Heart, MapPin, LogOut, ChevronRight, ShoppingBag } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

export default function CustomerAccount() {
  const router = useRouter()
  const token = getCustomerToken() || getMemberToken()
  const [orders, setOrders] = useState<any[]>([])
  const [wishlistCount, setWishlistCount] = useState(0)
  const [addressesCount, setAddressesCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<any>(null)

  useEffect(() => {
    if (!token) { router.push('/customer/login'); return }
    storeAPI.customers.me().then(r => setProfile(r.data)).catch(() => {})
    storeAPI.orders.list({ limit: 5 }).then(r => {
      setOrders(r.data?.items || r.data || [])
    }).catch(() => {})
    storeAPI.wishlist.list().then(r => setWishlistCount((r.data || []).length)).catch(() => setWishlistCount(0))
    storeAPI.addresses.list().then(r => setAddressesCount((r.data || []).length)).catch(() => setAddressesCount(0))
    setLoading(false)
  }, [token])

  const handleLogout = () => {
    localStorage.removeItem('customer_token')
    toast.success('Logged out')
    router.push('/')
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">My Account</h1>
        {loading ? (
          <div className="space-y-4">
            {[1,2,3].map(i => <div key={i} className="bg-white rounded-xl border p-6 animate-pulse space-y-3">
              <div className="h-4 bg-gray-100 rounded w-1/3" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
            </div>)}
          </div>
        ) : (
          <div className="grid gap-4">
            <Link href="/orders" className="bg-white rounded-xl border p-4 flex items-center justify-between hover:shadow-md transition">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-50 rounded-lg"><Package className="w-5 h-5 text-blue-600" /></div>
                <div>
                  <p className="text-sm font-medium text-gray-900">My Orders</p>
                  <p className="text-xs text-gray-500">{orders.length} recent orders</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-300" />
            </Link>
            <Link href="/wishlist" className="bg-white rounded-xl border p-4 flex items-center justify-between hover:shadow-md transition">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-50 rounded-lg"><Heart className="w-5 h-5 text-red-500" /></div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Wishlist</p>
                  <p className="text-xs text-gray-500">{wishlistCount} items saved</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-300" />
            </Link>
            <Link href="/addresses" className="bg-white rounded-xl border p-4 flex items-center justify-between hover:shadow-md transition">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-50 rounded-lg"><MapPin className="w-5 h-5 text-green-600" /></div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Addresses</p>
                  <p className="text-xs text-gray-500">{addressesCount} addresses</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-300" />
            </Link>
            {profile && (
              <div className="bg-white rounded-xl border p-4">
                <p className="text-sm font-medium text-gray-900">Account Info</p>
                <p className="text-xs text-gray-500 mt-1">Name: {profile.full_name || profile.username}</p>
                <p className="text-xs text-gray-500">Email: {profile.email}</p>
              </div>
            )}
            <button onClick={handleLogout} className="w-full bg-white rounded-xl border p-4 flex items-center justify-between hover:shadow-md transition text-left">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-50 rounded-lg"><LogOut className="w-5 h-5 text-red-600" /></div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Logout</p>
                  <p className="text-xs text-gray-500">Sign out of your account</p>
                </div>
              </div>
            </button>
          </div>
        )}
      </div>
      <Footer />
    </div>
  )
}
