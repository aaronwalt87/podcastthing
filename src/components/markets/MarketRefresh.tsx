'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

// Refresh server-rendered quotes together, keeping the current channel and player.
export default function MarketRefresh() {
  const router = useRouter()
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden && navigator.onLine) router.refresh()
    }
    const timer = window.setInterval(refresh, 61000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [router])
  return null
}
