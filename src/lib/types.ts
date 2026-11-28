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
  /** Store modes: the «buy» / «rent» tabs are shown by them */
  salesEnabled: boolean
  rentalEnabled: boolean
  categories: ShopCategory[]
  /** Categories of rentable products (empty unless rental is enabled) */
  rentalCategories: ShopCategory[]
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

/** Period of a rental request as the server priced it (`days` come from the server). */
export interface RentalPeriodInfo {
  startDate: string
  endDate: string
  days: number
}

export interface RentalProductListItem {
  id: string
  name: string
  brand: string | null
  category: { name: string; nameUz: string | null; nameEn: string | null } | null
  imageUrl: string | null
  pricePerDayFrom: string
  pricePerDayTo: string
  /** Price of one unit for the whole period; null without a period */
  periodPriceFrom: string | null
  periodPriceTo: string | null
  /** Free units on the period over all warehouses; null without a period */
  available: number | null
  isAvailable: boolean | null
}

export interface RentalProductPage {
  currentPage: number
  pageSize: number
  total: number
  period: RentalPeriodInfo | null
  data: RentalProductListItem[]
}

export interface RentalVariant {
  id: string
  pricePerDay: string
  periodPrice: string | null
  available: number | null
  isAvailable: boolean | null
  attributes: VariantAttribute[]
}

export interface RentalProductDetails {
  id: string
  name: string
  brand: string | null
  category: { name: string; nameUz: string | null; nameEn: string | null } | null
  description: string | null
  images: string[]
  period: RentalPeriodInfo | null
  variants: RentalVariant[]
}

export interface CreateRequestBody {
  /** Default SALE; RENTAL needs both dates (YYYY-MM-DD) */
  kind?: 'SALE' | 'RENTAL'
  startDate?: string
  endDate?: string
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
  kind: 'SALE' | 'RENTAL'
  startDate?: string
  endDate?: string
  plannedDays?: number
}
