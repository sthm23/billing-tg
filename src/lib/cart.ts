import { useCallback, useSyncExternalStore } from 'react'

// The cart lives only on the device (per shop). Stored prices are a display snapshot:
// the store re-prices every line from its own catalog when it handles the request.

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

const key = (slug: string) => `cart:${slug}`

function read(slug: string): CartLine[] {
  const cached = cache.get(slug)
  if (cached) return cached
  let lines = EMPTY
  try {
    const raw = localStorage.getItem(key(slug))
    if (raw) lines = JSON.parse(raw) as CartLine[]
  } catch {
    lines = EMPTY
  }
  cache.set(slug, lines)
  return lines
}

function write(slug: string, lines: CartLine[]): void {
  cache.set(slug, lines)
  try {
    localStorage.setItem(key(slug), JSON.stringify(lines))
  } catch {
    // storage unavailable: the cart still works for this session
  }
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function useCart(slug: string) {
  const lines = useSyncExternalStore(subscribe, () => read(slug))

  const add = useCallback(
    (line: Omit<CartLine, 'quantity'>, quantity = 1) => {
      const current = read(slug)
      const existing = current.find((l) => l.variantId === line.variantId)
      if (existing) {
        const next = Math.min(existing.quantity + quantity, line.max)
        write(slug, current.map((l) => (l === existing ? { ...l, ...line, quantity: next } : l)))
      } else {
        write(slug, [...current, { ...line, quantity: Math.min(quantity, line.max) }])
      }
    },
    [slug],
  )

  const setQuantity = useCallback(
    (variantId: string, quantity: number) => {
      const current = read(slug)
      write(
        slug,
        quantity <= 0
          ? current.filter((l) => l.variantId !== variantId)
          : current.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(quantity, l.max) } : l)),
      )
    },
    [slug],
  )

  const remove = useCallback((variantIds: string[]) => {
    write(slug, read(slug).filter((l) => !variantIds.includes(l.variantId)))
  }, [slug])

  const clear = useCallback(() => write(slug, EMPTY), [slug])

  const count = lines.reduce((sum, l) => sum + l.quantity, 0)
  return { lines, count, add, setQuantity, remove, clear }
}
