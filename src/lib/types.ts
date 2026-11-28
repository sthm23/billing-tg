// Contract of the public shop API: billing/src/telegram/public-shop.*.
// Money values are Decimal strings; the server is the only source of prices and stock.

export interface ShopCategory {
  id: string
  name: string
  nameUz: string | null
  nameEn: string | null
  count: number
}

export interface Region {
  code: string
  ru: string
  uz: string
}

export interface Shop {
  name: string
  slug: string
  categories: ShopCategory[]
  regions: Region[]
}

export interface ProductListItem {
  id: string
  name: string
  brand: string | null
  category: { name: string; nameUz: string | null; nameEn: string | null } | null
  imageUrl: string | null
  priceFrom: string | null
  priceTo: string | null
  quantity: number
  inStock: boolean
}

export interface ProductPage {
  currentPage: number
  pageSize: number
  total: number
  data: ProductListItem[]
}

export interface VariantAttribute {
  attributeId: string
  name: string
  nameUz: string | null
  nameEn: string | null
  unit: string | null
  value: string
}

export interface ProductVariant {
  id: string
  price: string
  quantity: number
  inStock: boolean
  attributes: VariantAttribute[]
}

export interface ProductDetails {
  id: string
  name: string
  brand: string | null
  category: { name: string; nameUz: string | null; nameEn: string | null } | null
  description: string | null
  images: string[]
  variants: ProductVariant[]
}

export interface CreateRequestBody {
  items: { variantId: string; quantity: number }[]
  fullName: string
  phone: string
  region: string
  district: string
  comment?: string
}

export interface CreatedRequest {
  id: string
  number: number
  status: 'NEW'
  total: string
  createdAt: string
}
