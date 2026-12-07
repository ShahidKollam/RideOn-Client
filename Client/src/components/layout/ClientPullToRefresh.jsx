import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'

const THRESHOLD = 72
const MAX_PULL = 110

/**
 * Document-level pull-to-refresh for Client PWA / mobile browser.
 * Mount once near the app root (e.g. inside AppLayout).
 */
export default function ClientPullToRefresh() {
  const startY = useRef(0)
  const pulling = useRef(false)
  const [pull, setPull] = useState(0)
  const [refreshing, setRefreshing] = useState(false)

  const runRefresh = useCallback(async () => {
    setRefreshing(true)
    setPull(56)
    await new Promise((r) => setTimeout(r, 280))
    window.location.reload()
  }, [])

  useEffect(() => {
    const getScrollTop = () =>
      window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0

    const onTouchStart = (e) => {
      if (refreshing) return
      if (getScrollTop() > 1) return
      startY.current = e.touches[0].clientY
      pulling.current = true
    }

    const onTouchMove = (e) => {
      if (!pulling.current || refreshing) return
      if (getScrollTop() > 1) {
        pulling.current = false
        setPull(0)
        return
      }
      const dy = e.touches[0].clientY - startY.current
      if (dy > 8) {
        setPull(Math.min(dy * 0.42, MAX_PULL))
      } else if (dy < 0) {
        setPull(0)
      }
    }

    const onTouchEnd = () => {
      if (!pulling.current) return
      pulling.current = false
      setPull((current) => {
        if (current >= THRESHOLD && !refreshing) {
          runRefresh()
          return 56
        }
        return 0
      })
    }

    document.addEventListener('touchstart', onTouchStart, { passive: true })
    document.addEventListener('touchmove', onTouchMove, { passive: true })
    document.addEventListener('touchend', onTouchEnd)
    document.addEventListener('touchcancel', onTouchEnd)
    return () => {
      document.removeEventListener('touchstart', onTouchStart)
      document.removeEventListener('touchmove', onTouchMove)
      document.removeEventListener('touchend', onTouchEnd)
      document.removeEventListener('touchcancel', onTouchEnd)
    }
  }, [refreshing, runRefresh])

  const progress = Math.min(pull / THRESHOLD, 1)
  const show = pull > 4 || refreshing
  if (!show) return null

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[200] flex justify-center pt-[max(0.75rem,env(safe-area-inset-top))]"
      style={{ height: Math.max(pull, refreshing ? 52 : 0) }}
      aria-live="polite"
    >
      <div
        className={`mt-1 flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-md ${
          refreshing || progress >= 1
            ? 'bg-rideon-blue text-white'
            : 'bg-white text-slate-600 ring-1 ring-slate-200'
        }`}
      >
        {refreshing ? (
          <>
            <Loader2 className="size-3.5 animate-spin" />
            Refreshing…
          </>
        ) : (
          <>
            <RefreshCw
              className="size-3.5 transition-transform"
              style={{ transform: `rotate(${progress * 180}deg)` }}
            />
            {progress >= 1 ? 'Release to refresh' : 'Pull to refresh'}
          </>
        )}
      </div>
    </div>
  )
}
