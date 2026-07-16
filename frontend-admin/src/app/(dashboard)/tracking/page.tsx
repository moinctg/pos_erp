'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { trackingAPI } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { Navigation, MapPin, Clock, Search } from 'lucide-react'

export default function TrackingPage() {
  const [orderId, setOrderId] = useState('')
  const [searchId, setSearchId] = useState('')

  const { data: tracking } = useQuery({
    queryKey: ['tracking', searchId],
    queryFn: () => trackingAPI.get(searchId).then(r => r.data),
    enabled: !!searchId,
  })

  const handleSearch = () => {
    if (orderId.trim()) setSearchId(orderId.trim())
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Delivery Tracking</h1>

      <Card className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Navigation className="w-5 h-5 text-blue-600" />
          Track Delivery
        </h3>
        <div className="flex gap-3">
          <input type="text" placeholder="Enter Order ID to track..." value={orderId}
            onChange={e => setOrderId(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSearch()}
            className="flex-1 px-3 py-2 border rounded-lg text-sm outline-none" />
          <button onClick={handleSearch} disabled={!orderId.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
            <Search className="w-4 h-4" />
          </button>
        </div>
      </Card>

      {tracking && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-red-500" />
              Current Location
            </h3>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-gray-500">Latitude:</span>
                <span className="font-mono">{tracking.latitude}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-gray-500">Longitude:</span>
                <span className="font-mono">{tracking.longitude}</span>
              </div>
              {tracking.accuracy && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-gray-500">Accuracy:</span>
                  <span>{tracking.accuracy}m</span>
                </div>
              )}
              {tracking.speed && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-gray-500">Speed:</span>
                  <span>{tracking.speed} m/s</span>
                </div>
              )}
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-gray-400" />
                <span>{formatDate(tracking.recorded_at)}</span>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Delivery Info</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-gray-500">Order:</span>
                <span className="font-mono text-xs">{searchId}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-gray-500">Delivery Boy:</span>
                <span>{tracking.delivery_boy_name || 'N/A'}</span>
              </div>
            </div>
            <div className="mt-4">
              <a href={`https://www.google.com/maps?q=${tracking.latitude},${tracking.longitude}`}
                target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">
                <MapPin className="w-4 h-4" /> Open in Google Maps
              </a>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
