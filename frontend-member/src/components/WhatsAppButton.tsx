'use client'

import { useState, useEffect } from 'react'
import { MessageCircle, X } from 'lucide-react'

export default function WhatsAppButton() {
  const [visible, setVisible] = useState(false)
  const [showTooltip, setShowTooltip] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 3000)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (visible) {
      const tooltipTimer = setTimeout(() => setShowTooltip(true), 2000)
      const hideTimer = setTimeout(() => setShowTooltip(false), 8000)
      return () => { clearTimeout(tooltipTimer); clearTimeout(hideTimer) }
    }
  }, [visible])

  if (!visible) return null

  return (
    <div className="fixed bottom-24 left-4 z-40">
      {showTooltip && (
        <div className="absolute bottom-full left-0 mb-3 bg-white rounded-xl shadow-xl p-3 w-56 animate-fade-in-down">
          <button onClick={() => setShowTooltip(false)} className="absolute top-1 right-1 text-gray-400 hover:text-gray-600">
            <X className="w-3 h-3" />
          </button>
          <p className="text-xs text-gray-600 font-medium pr-4">
            আমাদের সাথে WhatsApp এ যোগাযোগ করুন
          </p>
          <p className="text-[10px] text-gray-400 mt-1">দ্রুত উত্তর পান!</p>
          <div className="absolute -bottom-1.5 left-6 w-3 h-3 bg-white transform rotate-45 shadow-lg" />
        </div>
      )}
      <a
        href="https://wa.me/8801894657403?text=Hi! I need help with my order."
        target="_blank"
        rel="noopener noreferrer"
        className="whatsapp-btn animate-bounce-in"
        aria-label="Chat on WhatsApp"
      >
        <MessageCircle className="w-7 h-7" />
        <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full animate-ping" />
        <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
          <span className="text-[8px] text-white font-bold">1</span>
        </span>
      </a>
    </div>
  )
}
