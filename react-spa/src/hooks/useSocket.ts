import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import type { PortalNotification } from '@/types'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:3001'

export function useSocket(
  token: string | null,
  onNotification: (n: PortalNotification) => void
) {
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    if (!token) return

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
      reconnectionAttempts: 5,
    })

    socket.on('notification', (data: PortalNotification) => {
      onNotification(data)
    })

    socket.on('connect_error', (err) => {
      console.warn('[socket] connect error:', err.message)
    })

    socketRef.current = socket

    return () => { socket.disconnect() }
  }, [token]) // eslint-disable-line react-hooks/exhaustive-deps

  return socketRef
}
