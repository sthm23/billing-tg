import { initData } from './telegram'
import type { CreatedRequest, CreateRequestBody, ProductDetails, ProductPage, Shop } from './types'

// In production the Mini App and the API share one origin (nginx proxies /api).
const API_URL: string = import.meta.env.VITE_API_URL ?? '/api'

export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly variantIds?: string[]

  constructor(status: number, message: string, code?: string, variantIds?: string[]) {
    super(message)
    this.status = status
    this.code = code
    this.variantIds = variantIds
  }
}

interface ErrorBody {
  message?: string | string[]
  code?: string
  variantIds?: string[]
}

async function request<T>(slug: string, path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_URL}/public/tg/${encodeURIComponent(slug)}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        // The store comes only from the slug in the URL; initData proves the Telegram user.
        Authorization: `tma ${initData}`,
        ...init?.headers,
      },
    })
  } catch {
    throw new ApiError(0, 'Network error')
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as ErrorBody
    const message = Array.isArray(body.message) ? body.message.join(', ') : (body.message ?? res.statusText)
    throw new ApiError(res.status, message, body.code, body.variantIds)
  }
  return (await res.json()) as T
}

export interface ProductQuery {
  search?: string
  categoryId?: string
  currentPage: number
  pageSize: number
}

export const shopApi = {
  shop: (slug: string) => request<Shop>(slug, '/shop'),

  products: (slug: string, q: ProductQuery) => {
    const params = new URLSearchParams({ currentPage: String(q.currentPage), pageSize: String(q.pageSize) })
    if (q.search) params.set('search', q.search)
    if (q.categoryId) params.set('categoryId', q.categoryId)
    return request<ProductPage>(slug, `/products?${params}`)
  },

  product: (slug: string, id: string) => request<ProductDetails>(slug, `/products/${encodeURIComponent(id)}`),

  createRequest: (slug: string, body: CreateRequestBody) =>
    request<CreatedRequest>(slug, '/orders', { method: 'POST', body: JSON.stringify(body) }),
}
