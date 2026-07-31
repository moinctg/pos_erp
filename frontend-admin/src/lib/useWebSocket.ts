'use client'

import { useEffect, useRef, useState, useCallback } from 'react'

interface Notification {
  id: string
  type: string
  notification_type: string
  title: string
  message: string
  data?: any
  timestamp: string
}

interface WebSocketOptions {
  onNotification?: (notification: Notification) => void
  onStatusChange?: (connected: boolean) => void
  enabled?: boolean
}

export function useWebSocket(options: WebSocketOptions = {}) {
  const { onNotification, onStatusChange, enabled = true } = options
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimerRef = useRef<any>(null)
  const [connected, setConnected] = useState(false)
  const [lastNotification, setLastNotification] = useState<Notification | null>(null)

  const connect = useCallback(() => {
    if (typeof window === 'undefined') return
    const token = localStorage.getItem('access_token')
    if (!token) return

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = process.env.NEXT_PUBLIC_WS_URL || (window.location.hostname === 'localhost' ? 'localhost:8000' : window.location.host)
    const url = `${protocol}//${host}/api/v1/ws/notifications`

    try {
      const ws = new WebSocket(url)
      wsRef.current = ws

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'auth', token }))
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data.type === 'connected') {
            setConnected(true)
            onStatusChange?.(true)
          } else if (data.type === 'notification') {
            const notif: Notification = data
            setLastNotification(notif)
            onNotification?.(notif)
          } else if (data.type === 'error') {
            console.error('WebSocket auth error:', data.message)
            ws.close()
          }
        } catch { /* ignore */ }
      }

      ws.onclose = () => {
        setConnected(false)
        onStatusChange?.(false)
        reconnectTimerRef.current = setTimeout(connect, 5000)
      }

      ws.onerror = () => {
        ws.close()
      }
    } catch { /* ignore */ }
  }, [onNotification, onStatusChange])

  useEffect(() => {
    if (!enabled) return
    connect()
    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current)
      if (wsRef.current) wsRef.current.close()
    }
  }, [enabled, connect])

  const send = useCallback((data: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data))
    }
  }, [])

  return { connected, lastNotification, send }
}
