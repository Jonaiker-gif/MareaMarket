import type { CatalogProduct, MerchantOffer, Merchant } from '../catalog/types'

export interface ShoppingEntry { productId: string; quantity: number }
export interface ShoppingLine extends ShoppingEntry {
  product: CatalogProduct | undefined
  offer: MerchantOffer | null
  subtotalCents: number | null
  maxSubtotalCents: number | null
}
export interface MerchantGroup { merchant: Merchant; lines: ShoppingLine[]; totalCents: number }
export const MAX_QUANTITY = 1000
export const MAX_ITEMS = 100
export function validQuantity(quantity: unknown): quantity is number {
  return typeof quantity === 'number' && Number.isFinite(quantity) && quantity >= .001 && quantity <= MAX_QUANTITY
    && Math.abs(quantity * 1000 - Math.round(quantity * 1000)) < 1e-7
}

/** Multiplica centavos por milésimas de libra; redondeo de cada subtotal a medio centavo hacia arriba. */
export function subtotalCents(priceCents: number, quantity: number): number {
  if (!Number.isSafeInteger(priceCents) || priceCents < 0 || !validQuantity(quantity)) throw new Error('Precio o cantidad inválidos')
  return Number((BigInt(priceCents) * BigInt(Math.round(quantity * 1000)) + 500n) / 1000n)
}

export function buildShoppingPlan(entries: ShoppingEntry[], products: CatalogProduct[]) {
  const byId = new Map(products.map((product) => [product.id, product]))
  const lines: ShoppingLine[] = entries.map((entry) => {
    const product = byId.get(entry.productId)
    const available = product?.availableOffers ?? []
    const offer = available[0] ?? null
    const valid = validQuantity(entry.quantity)
    return {
      ...entry, product, offer,
      subtotalCents: valid && offer ? subtotalCents(Math.round(offer.price_per_lb * 100), entry.quantity) : null,
      maxSubtotalCents: valid && available.length ? subtotalCents(Math.round(available[available.length - 1].price_per_lb * 100), entry.quantity) : null,
    }
  })
  const complete = lines.length > 0 && lines.every((line) => line.subtotalCents !== null)
  const availableSubtotalCents = lines.reduce((total, line) => total + (line.subtotalCents ?? 0), 0)
  const minTotalCents = complete ? availableSubtotalCents : null
  const maxTotalCents = complete ? lines.reduce((total, line) => total + (line.maxSubtotalCents ?? 0), 0) : null
  const savingsCents = minTotalCents !== null && maxTotalCents !== null ? maxTotalCents - minTotalCents : null
  const savingsPercent = savingsCents !== null && maxTotalCents !== null ? (maxTotalCents > 0 ? savingsCents / maxTotalCents * 100 : 0) : null
  const groups = new Map<string, MerchantGroup>()
  for (const line of lines) {
    if (!line.offer || line.subtotalCents === null) continue
    const merchant = line.offer.merchant
    const group = groups.get(merchant.id) ?? { merchant, lines: [], totalCents: 0 }
    group.lines.push(line)
    group.totalCents += line.subtotalCents
    groups.set(merchant.id, group)
  }

  const singleOptions: MerchantGroup[] = []
  if (complete) {
    for (const candidate of lines[0].product!.availableOffers) {
      const merchant = candidate.merchant
      const merchantLines: ShoppingLine[] = []
      for (const line of lines) {
        const offer = line.product!.availableOffers.find((row) => row.merchant_id === merchant.id)
        if (!offer) break
        merchantLines.push({ ...line, offer, subtotalCents: subtotalCents(Math.round(offer.price_per_lb * 100), line.quantity) })
      }
      if (merchantLines.length === lines.length) singleOptions.push({ merchant, lines: merchantLines, totalCents: merchantLines.reduce((total, line) => total + line.subtotalCents!, 0) })
    }
  }
  singleOptions.sort((a, b) => a.totalCents - b.totalCents || a.merchant.name.localeCompare(b.merchant.name, 'es'))
  return {
    lines, complete, minTotalCents, maxTotalCents, savingsCents, savingsPercent, availableSubtotalCents,
    missing: lines.filter((line) => line.subtotalCents === null),
    groups: [...groups.values()].sort((a, b) => a.merchant.name.localeCompare(b.merchant.name, 'es')),
    singleMerchant: singleOptions[0] ?? null,
    hasDemoData: lines.some((line) => line.product?.hasDemoData),
  }
}
