import type { ShoppingEntry } from './model'
import { MAX_ITEMS, validQuantity } from './model.ts'

export const STORAGE_KEY = 'mareamarket.shopping-list.v1'
export const validProductId = (id: unknown): id is string => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)

export function parseStoredList(raw: string | null): { entries: ShoppingEntry[]; repaired: boolean } {
  if (raw === null) return { entries: [], repaired: false }
  try {
    const data: unknown = JSON.parse(raw)
    if (!Array.isArray(data)) return { entries: [], repaired: true }
    let repaired = data.length > MAX_ITEMS
    const entries = new Map<string, ShoppingEntry>()
    for (const row of data.slice(0, MAX_ITEMS)) {
      if (!row || typeof row !== 'object' || !validProductId(row.productId) || !validQuantity(row.quantity)) { repaired = true; continue }
      const productId = row.productId.toLowerCase()
      if (entries.has(productId) || Object.keys(row).some((key) => !['productId', 'quantity'].includes(key))) repaired = true
      entries.set(productId, { productId, quantity: row.quantity })
    }
    return { entries: [...entries.values()], repaired }
  } catch { return { entries: [], repaired: true } }
}

export function saveStoredList(storage: Pick<Storage, 'setItem'>, entries: ShoppingEntry[]): void {
  if (entries.length > MAX_ITEMS || entries.some((row) => !validProductId(row.productId) || !validQuantity(row.quantity))) throw new Error('Lista inválida')
  storage.setItem(STORAGE_KEY, JSON.stringify(entries.map(({ productId, quantity }) => ({ productId, quantity }))))
}
