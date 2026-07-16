'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { storeAPI } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { Bell, Gift, AlertTriangle, ShoppingBag, Info, CheckCheck, Mail } from 'lucide-react'
import { toast } from 'sonner'

const TYPE_ICONS: Record<string, any> = {
  promo: Gift, alert: AlertTriangle, order: ShoppingBag, info: Info, birthday: Gift, renewal: AlertTriangle,
}

const TYPE_COLORS: Record<string, string> = {
  promo: 'bg-pink-100 text-pink-600', alert: 'bg-red-100 text-red-600',
  order: 'bg-blue-100 text-blue-600', info: 'bg-gray-100 text-gray-600',
  birthday: 'bg-purple-100 text-purple-600', renewal: 'bg-orange-100 text-orange-600',
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    storeAPI.notifications.list({ limit: 50 }).then(r => {
      setNotifications(r.data?.items || r.data || [])
    }).catch(() => setNotifications([])).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const markAsRead = async (id: string) => {
    try {
      await storeAPI.notifications.markRead(id)
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
    } catch { toast.error('Failed to mark as read') }
  }

  const markAllRead = async () => {
    try {
      const unread = notifications.filter(n => !n.is_read)
      await Promise.all(unread.map(n => storeAPI.notifications.markRead(n.id).catch(() => {})))
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
      toast.success('All marked as read')
    } catch { toast.error('Failed') }
  }

  const unreadCount = notifications.filter(n => !n.is_read).length

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
            {unreadCount > 0 && <p className="text-sm text-gray-500 mt-1">{unreadCount} unread</p>}
          </div>
          {unreadCount > 0 && (
            <button onClick={markAllRead}
              className="flex items-center gap-1 px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded-lg">
              <CheckCheck className="w-4 h-4" /> Mark all read
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl border p-4 animate-pulse flex gap-3">
                <div className="w-10 h-10 bg-gray-100 rounded-full shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-gray-100 rounded w-3/4" />
                  <div className="h-3 bg-gray-100 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Bell className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <p className="text-lg font-medium">No notifications</p>
            <p className="text-sm mt-1">You're all caught up!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((n: any) => {
              const Icon = TYPE_ICONS[n.type as string] || Bell
              const colorClass = TYPE_COLORS[n.type as string] || 'bg-gray-100 text-gray-600'
              return (
                <div key={n.id}
                  className={`bg-white rounded-xl border p-4 flex gap-3 hover:shadow-sm transition ${!n.is_read ? 'border-l-4 border-l-blue-500 bg-blue-50/30' : ''}`}>
                  <div className={`w-10 h-10 rounded-full ${colorClass} flex items-center justify-center shrink-0`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm ${!n.is_read ? 'font-semibold' : 'text-gray-700'}`}>{n.subject || n.title || 'Notification'}</p>
                      {!n.is_read && (
                        <button onClick={() => markAsRead(n.id)} className="p-1 text-blue-500 hover:bg-blue-50 rounded shrink-0">
                          <Mail className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{n.message || n.body}</p>
                    <p className="text-xs text-gray-400 mt-1">{formatDate(n.created_at)}</p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
      <Footer />
    </div>
  )
}
