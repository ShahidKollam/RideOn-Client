/**
 * Short-lived list filter persistence (sessionStorage).
 * Default TTL: 30 minutes. Survives in-tab navigation; expires after TTL.
 */

const PREFIX = 'rideon.admin.filters.'
const DEFAULT_TTL_MS = 30 * 60 * 1000 // 30 minutes

function storageKey(pageKey) {
  return `${PREFIX}${pageKey}`
}

/**
 * @param {string} pageKey e.g. 'bookings'
 * @param {number} [ttlMs]
 * @returns {object|null} saved filters or null if missing/expired
 */
export function loadFilters(pageKey, ttlMs = DEFAULT_TTL_MS) {
  try {
    const raw = sessionStorage.getItem(storageKey(pageKey))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    const savedAt = Number(parsed.__savedAt)
    if (!Number.isFinite(savedAt)) return null
    if (Date.now() - savedAt > ttlMs) {
      sessionStorage.removeItem(storageKey(pageKey))
      return null
    }
    const { __savedAt, ...filters } = parsed
    return filters
  } catch {
    return null
  }
}

/**
 * @param {string} pageKey
 * @param {object} filters plain serializable filter bag
 */
export function saveFilters(pageKey, filters) {
  try {
    sessionStorage.setItem(
      storageKey(pageKey),
      JSON.stringify({ ...filters, __savedAt: Date.now() })
    )
  } catch {
    /* quota / private mode — ignore */
  }
}

/**
 * @param {string} pageKey
 */
export function clearFilters(pageKey) {
  try {
    sessionStorage.removeItem(storageKey(pageKey))
  } catch {
    /* ignore */
  }
}

export const FILTER_TTL_MS = DEFAULT_TTL_MS
