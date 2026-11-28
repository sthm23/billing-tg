import { useOutletContext, useParams } from 'react-router-dom'
import type { Shop } from './types'

export function useShop(): Shop {
  return useOutletContext<Shop>()
}

export function useSlug(): string {
  return useParams<{ slug: string }>().slug ?? ''
}
