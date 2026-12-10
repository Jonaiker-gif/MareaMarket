import type { Tables } from '../../lib/supabase/database.types'

export type Product = Tables<'products'>
export type Merchant = Tables<'merchants'>
export type Offer = Tables<'offers'>
export type MerchantOffer = Offer & { merchant: Merchant }
export interface CatalogSnapshot {
  products: Product[]
  merchants: Merchant[]
  offers: Offer[]
}
export interface CatalogProduct extends Product {
  offers: MerchantOffer[]
  availableOffers: MerchantOffer[]
  merchantCount: number
  minPrice: number | null
  maxPrice: number | null
  difference: number
  savingsPercent: number
  hasDemoData: boolean
}
export type SortOrder = 'price-asc' | 'price-desc' | 'name-asc' | 'name-desc'
export type ConnectionState = 'connecting' | 'live' | 'reconnecting' | 'offline'
