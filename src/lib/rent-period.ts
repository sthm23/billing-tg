import { useCallback, useSyncExternalStore } from 'react'
import { clearCart } from './cart'

// The dates the customer wants to rent for (per shop, on the device). Days and prices come from
// the server; here are only the two local dates. Changing them empties the rental cart, because
// its stored prices were for the old period.

export interface RentPeriod {
  startDate: string
  endDate: string
}

const listeners = new Set<() => void>()
const cache = new Map<string, RentPeriod | null>()
const key = (slug: string) => `rentperiod:${slug}`

const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)

/** Today on the device as YYYY-MM-DD (the server checks the salon's own day). */
const localToday = () => new Date().toLocaleDateString('en-CA')

export { localToday }

function read(slug: string): RentPeriod | null {
  if (cache.has(slug)) return cache.get(slug) ?? null
  let period: RentPeriod | null = null
  try {
    const raw = localStorage.getItem(key(slug))
    const parsed = raw ? (JSON.parse(raw) as Partial<RentPeriod>) : null
    // A start date that has passed is dropped: the server would refuse it
    if (parsed && isDate(parsed.startDate) && isDate(parsed.endDate) && parsed.startDate >= localToday()) {
      period = { startDate: parsed.startDate, endDate: parsed.endDate }
    }
  } catch {
    period = null
  }
  cache.set(slug, period)
  return period
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function useRentPeriod(slug: string) {
  const period = useSyncExternalStore(subscribe, () => read(slug))

  const setPeriod = useCallback(
    (next: RentPeriod | null) => {
      const current = read(slug)
      if (current?.startDate === next?.startDate && current?.endDate === next?.endDate) return
      cache.set(slug, next)
      try {
        if (next) localStorage.setItem(key(slug), JSON.stringify(next))
        else localStorage.removeItem(key(slug))
      } catch {
        // storage unavailable: the choice still holds for this session
      }
      clearCart(slug, 'rent')
      listeners.forEach((l) => l())
    },
    [slug],
  )

  return { period, setPeriod }
}
