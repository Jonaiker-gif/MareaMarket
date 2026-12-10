import type { CatalogProduct, CatalogSnapshot, SortOrder } from './types'

export const normalizeSearch = (value: string): string =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').trim()

export const toCents = (price: number): number => Math.round(price * 100)
export const formatPrice = (value: number): string =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(value)

export function buildCatalog(snapshot: CatalogSnapshot): CatalogProduct[] {
  const merchants = new Map(snapshot.merchants.map((merchant) => [merchant.id, merchant]))
  return snapshot.products.map((product) => {
    const offers = snapshot.offers.flatMap((offer) => {
      const merchant = merchants.get(offer.merchant_id)
      if (offer.product_id !== product.id || !merchant || !Number.isFinite(offer.price_per_lb) || offer.price_per_lb <= 0) return []
      return [{ ...offer, merchant }]
    }).sort((a, b) => Number(b.available) - Number(a.available)
      || toCents(a.price_per_lb) - toCents(b.price_per_lb)
      || a.merchant.name.localeCompare(b.merchant.name, 'es'))
    const availableOffers = offers.filter((offer) => offer.available)
    const min = availableOffers.length ? toCents(availableOffers[0].price_per_lb) : null
    const max = availableOffers.length ? toCents(availableOffers[availableOffers.length - 1].price_per_lb) : null
    const difference = min !== null && max !== null ? max - min : 0
    return {
      ...product, offers, availableOffers,
      merchantCount: new Set(offers.map((offer) => offer.merchant_id)).size,
      minPrice: min === null ? null : min / 100,
      maxPrice: max === null ? null : max / 100,
      difference: difference / 100,
      savingsPercent: max !== null && max > 0 ? difference / max * 100 : 0,
      hasDemoData: product.is_demo || offers.some((offer) => offer.is_demo || offer.merchant.is_demo),
    }
  })
}

export function filterCatalog(products: CatalogProduct[], query: string, category: string, onlyAvailable: boolean, sort: SortOrder): CatalogProduct[] {
  const search = normalizeSearch(query)
  return products.filter((product) => normalizeSearch(product.name).includes(search)
    && (!category || product.category === category)
    && (!onlyAvailable || product.availableOffers.length > 0))
    .sort((a, b) => {
      if (sort === 'name-asc') return a.name.localeCompare(b.name, 'es')
      if (sort === 'name-desc') return b.name.localeCompare(a.name, 'es')
      // Sin disponibilidad al final, también al ordenar de mayor a menor.
      if (a.minPrice === null) return b.minPrice === null ? a.name.localeCompare(b.name, 'es') : 1
      if (b.minPrice === null) return -1
      return (sort === 'price-desc' ? b.minPrice - a.minPrice : a.minPrice - b.minPrice)
        || a.name.localeCompare(b.name, 'es')
    })
}
