import type { ShoppingEntry } from './model'
import { MAX_ITEMS, validQuantity } from './model'
import { parseStoredList, saveStoredList, STORAGE_KEY, validProductId } from './storage'

class ShoppingListState {
  entries = $state<ShoppingEntry[]>([])
  open = $state(false)
  message = $state('')
  storageWarning = $state('')
  private initialized = false

  load() {
    if (this.initialized) return
    this.initialized = true
    try {
      const result = parseStoredList(localStorage.getItem(STORAGE_KEY))
      this.entries = result.entries
      if (result.repaired) this.storageWarning = 'Recuperamos los datos válidos de tu lista. Algunos registros guardados no eran válidos.'
    } catch { this.storageWarning = 'El navegador no permite recuperar la lista. Puedes usarla durante esta visita.' }
  }
  private persist() {
    try { saveStoredList(localStorage, this.entries) }
    catch { this.storageWarning = 'No se pudo guardar la lista en este navegador. Los cambios podrían perderse al recargar.' }
  }
  add(productId: string, name: string) {
    if (!validProductId(productId)) return
    if (this.entries.some((entry) => entry.productId === productId)) return
    if (this.entries.length >= MAX_ITEMS) { this.message = 'Tu lista admite hasta 100 productos.'; return }
    this.entries = [...this.entries, { productId, quantity: 1 }]
    this.persist()
    this.message = `${name} se agregó a tu lista con 1 lb.`
  }
  update(productId: string, quantity: number) {
    if (!validQuantity(quantity)) return
    this.entries = this.entries.map((entry) => entry.productId === productId ? { productId, quantity } : entry)
    this.persist()
  }
  remove(productId: string) { this.entries = this.entries.filter((entry) => entry.productId !== productId); this.persist(); this.message = 'Producto eliminado de tu lista.' }
  clear() { this.entries = []; this.persist(); this.message = 'Tu lista está vacía.' }
}

export const shoppingList = new ShoppingListState()
