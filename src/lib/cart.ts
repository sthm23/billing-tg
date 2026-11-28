import { useCallback, useSyncExternalStore } from 'react'

// The cart lives only on the device (per shop). Stored prices are a display snapshot:
// the store re-prices every line from its own catalog when it handles the request.
// Sale and rental have separate carts; a rental line's price is for ONE unit for the whole period
// (the period lives in `rent-period.ts`; changing it empties the rental cart, see `clearCart`).

export type CartMode = 'sale' | 'rent'

export interface CartLine {
  variantId: string
  productId: string
  name: string
  label: string
  price: string
  imageUrl: string | null
  quantity: number
  /** Stock seen when the line was added — only caps the stepper, the server decides. */
  max: number
}

const EMPTY: CartLine[] = []
const listeners = new Set<() => void>()
const cache = new Map<string, CartLine[]>()

const key = (slug: string, mode: CartMode) => (mode === 'rent' ? `rentcart:${slug}` : `cart:${slug}`)

function read(slug: string, mode: CartMode): CartLine[] {
  const k = key(slug, mode)
  const cached = cache.get(k)
  if (cached) return cached
  let lines = EMPTY
  try {
    const raw = localStorage.getItem(k)
    if (raw) lines = JSON.parse(raw) as CartLine[]
  } catch {
    lines = EMPTY
  }
  cache.set(k, lines)
  return lines
}

function write(slug: string, mode: CartMode, lines: CartLine[]): void {
  const k = key(slug, mode)
  cache.set(k, lines)
  try {
    localStorage.setItem(k, JSON.stringify(lines))
  } catch {
    // storage unavailable: the cart still works for this session
  }
  listeners.forEach((l) => l())
}

/** Empties a cart outside a component (the rental period changed: its prices are stale). */
export function clearCart(slug: string, mode: CartMode): void {
  if (read(slug, mode).length > 0) write(slug, mode, EMPTY)
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function useCart(slug: string, mode: CartMode = 'sale') {
  const lines = useSyncExternalStore(subscribe, () => read(slug, mode))

  const add = useCallback(
    (line: Omit<CartLine, 'quantity'>, quantity = 1) => {
      const current = read(slug, mode)
      const existing = current.find((l) => l.variantId === line.variantId)
      if (existing) {
        const next = Math.min(existing.quantity + quantity, line.max)
        write(slug, mode, current.map((l) => (l === existing ? { ...l, ...line, quantity: next } : l)))
      } else {
        write(slug, mode, [...current, { ...line, quantity: Math.min(quantity, line.max) }])
      }
    },
    [slug, mode],
  )

  const setQuantity = useCallback(
    (variantId: string, quantity: number) => {
      const current = read(slug, mode)
      write(
        slug,
        mode,
        quantity <= 0
          ? current.filter((l) => l.variantId !== variantId)
          : current.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(quantity, l.max) } : l)),
      )
    },
    [slug, mode],
  )

  const remove = useCallback((variantIds: string[]) => {
    write(slug, mode, read(slug, mode).filter((l) => !variantIds.includes(l.variantId)))
  }, [slug, mode])

  const clear = useCallback(() => write(slug, mode, EMPTY), [slug, mode])

  const count = lines.reduce((sum, l) => sum + l.quantity, 0)
  return { lines, count, add, setQuantity, remove, clear }
}
