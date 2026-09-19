export const OFFER_TTL_MS = 15 * 60 * 1000
export const OFFER_LOCK_STORAGE_KEY = 'naall-offer-locked-at'
export const OFFER_EXPIRED_MESSAGE =
  'This fare has expired. Airline prices change often — search again for the live price.'

export function stampOfferLock(now = Date.now()) {
  try {
    sessionStorage.setItem(OFFER_LOCK_STORAGE_KEY, String(now))
  } catch {
    /* ignore */
  }
  return now
}

export function readOfferLock() {
  try {
    const raw = sessionStorage.getItem(OFFER_LOCK_STORAGE_KEY)
    if (!raw) return null
    const value = Number(raw)
    return Number.isFinite(value) ? value : null
  } catch {
    return null
  }
}

export function clearOfferLock() {
  try {
    sessionStorage.removeItem(OFFER_LOCK_STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

export function getOfferRemainingMs(lockedAt: number | null | undefined, now = Date.now()) {
  if (!lockedAt || !Number.isFinite(lockedAt)) return 0
  return Math.max(0, lockedAt + OFFER_TTL_MS - now)
}

export function isOfferExpired(lockedAt: number | null | undefined, now = Date.now()) {
  if (!lockedAt || !Number.isFinite(lockedAt)) return false
  return getOfferRemainingMs(lockedAt, now) <= 0
}

export function formatOfferCountdown(remainingMs: number) {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000))
  return `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, '0')}`
}
