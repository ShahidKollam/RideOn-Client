import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'

import { CHRISTMAS_BANNER_CONFIG } from '@/config/christmasBanner'
import './christmasBanner.css'

/**
 * Parse config wall-time string as IST and return UTC epoch ms.
 * IST is always UTC+5:30 (no DST) — avoids browser-local skew.
 */
function istWallTimeToUtcMs(wallIso) {
  const [datePart, timePart = '00:00:00'] = wallIso.split('T')
  const [y, m, d] = datePart.split('-').map(Number)
  const [hh, mm, ss] = timePart.split(':').map(Number)
  return Date.UTC(y, m - 1, d, hh, mm, ss || 0) - (5 * 60 + 30) * 60 * 1000
}

function isWithinSeason(now = Date.now()) {
  const { ENABLED, START_IST, END_IST } = CHRISTMAS_BANNER_CONFIG
  if (!ENABLED) return false
  const start = istWallTimeToUtcMs(START_IST)
  const end = istWallTimeToUtcMs(END_IST)
  return now >= start && now <= end
}

function wasDismissed() {
  try {
    return sessionStorage.getItem(CHRISTMAS_BANNER_CONFIG.DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

/** Deterministic flake layout — no random on each render */
const FLAKES = [
  { left: '6%', delay: '0s', duration: '7s', size: '0.5rem' },
  { left: '18%', delay: '1.2s', duration: '8.5s', size: '0.65rem' },
  { left: '32%', delay: '0.4s', duration: '6.5s', size: '0.45rem' },
  { left: '48%', delay: '2.1s', duration: '9s', size: '0.55rem' },
  { left: '62%', delay: '0.8s', duration: '7.2s', size: '0.5rem' },
  { left: '74%', delay: '1.6s', duration: '8s', size: '0.7rem' },
  { left: '86%', delay: '0.3s', duration: '6.8s', size: '0.48rem' },
  { left: '94%', delay: '2.4s', duration: '9.5s', size: '0.58rem' },
]

const NAV_OFFSET_STYLE_ID = 'rideon-xmas-nav-offset'

/**
 * Premium, temporary Christmas greeting banner.
 * Isolated seasonal component — when disabled / expired / dismissed renders nothing.
 * Injects a tiny style tag to offset the fixed Navbar without modifying Navbar.jsx.
 */
export default function ChristmasBanner() {
  const [visible, setVisible] = useState(false)
  const bannerRef = useRef(null)

  useEffect(() => {
    const show = isWithinSeason() && !wasDismissed()
    setVisible(show)
  }, [])

  /* Fixed banner + dynamic Navbar offset via injected stylesheet (no Navbar edits) */
  useEffect(() => {
    if (!visible) {
      document.getElementById(NAV_OFFSET_STYLE_ID)?.remove()
      document.documentElement.style.removeProperty('--rideon-xmas-offset')
      return undefined
    }

    const el = bannerRef.current
    if (!el) return undefined

    const publish = () => {
      const h = Math.ceil(el.getBoundingClientRect().height)
      document.documentElement.style.setProperty('--rideon-xmas-offset', `${h}px`)
      let styleEl = document.getElementById(NAV_OFFSET_STYLE_ID)
      if (!styleEl) {
        styleEl = document.createElement('style')
        styleEl.id = NAV_OFFSET_STYLE_ID
        document.head.appendChild(styleEl)
      }
      // Offset fixed site header so it sits below the banner
      styleEl.textContent = `
        header.fixed,
        header[class*="fixed"] {
          top: var(--rideon-xmas-offset, 0px) !important;
        }
      `
    }

    publish()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(publish) : null
    ro?.observe(el)
    window.addEventListener('resize', publish)

    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', publish)
      document.getElementById(NAV_OFFSET_STYLE_ID)?.remove()
      document.documentElement.style.removeProperty('--rideon-xmas-offset')
    }
  }, [visible])

  const handleDismiss = useCallback(() => {
    try {
      sessionStorage.setItem(CHRISTMAS_BANNER_CONFIG.DISMISS_KEY, '1')
    } catch {
      /* private mode — still hide for this mount */
    }
    setVisible(false)
  }, [])

  const flakes = useMemo(() => FLAKES, [])

  if (!visible) return null

  const { HEADING, MESSAGE } = CHRISTMAS_BANNER_CONFIG

  return (
    <aside
      ref={bannerRef}
      className="xmas-banner xmas-banner--fixed"
      role="region"
      aria-label="Christmas greeting"
    >
      <div className="xmas-banner__decor" aria-hidden="true">
        <span className="xmas-banner__sprite xmas-banner__sprite--left-tree">🎄</span>
        <span className="xmas-banner__sprite xmas-banner__sprite--left-gift">🎁</span>
        <span className="xmas-banner__sprite xmas-banner__sprite--snowman">⛄</span>
        <span className="xmas-banner__sprite xmas-banner__sprite--right-gift">🎁</span>
        <span className="xmas-banner__sprite xmas-banner__sprite--right-tree">🎄</span>

        <div className="xmas-banner__snow">
          {flakes.map((f, i) => (
            <span
              key={i}
              className="xmas-banner__flake"
              style={{
                left: f.left,
                animationDelay: f.delay,
                animationDuration: f.duration,
                fontSize: f.size,
              }}
            >
              ❄
            </span>
          ))}
        </div>
      </div>

      <div className="xmas-banner__inner">
        <div className="xmas-banner__content">
          <p className="xmas-banner__heading">
            <span className="xmas-banner__heading-accent" aria-hidden="true">
              ✨
            </span>
            {HEADING}
            <span className="xmas-banner__heading-accent" aria-hidden="true">
              {' '}
              ✨
            </span>
          </p>
          <span className="xmas-banner__divider" aria-hidden="true" />
          <p className={'xmas-banner__message'}>{MESSAGE}</p>
        </div>

        <button
          type="button"
          className="xmas-banner__close"
          onClick={handleDismiss}
          aria-label="Dismiss Christmas banner"
        >
          <X size={14} strokeWidth={2.5} />
        </button>
      </div>
    </aside>
  )
}
