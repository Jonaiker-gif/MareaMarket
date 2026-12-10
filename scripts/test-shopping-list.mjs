import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCatalog } from '../src/features/catalog/model.ts'
import { buildShoppingPlan, subtotalCents, validQuantity } from '../src/features/shopping-list/model.ts'
import { parseStoredList, saveStoredList, STORAGE_KEY } from '../src/features/shopping-list/storage.ts'

// Datos aislados de prueba; no se publican como ofertas ni sustituyen Supabase.
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const product = (n) => ({ id: id(n), name: `Producto ${n}`, category: 'Pescado', description: '', image_url: null, created_at: '', is_demo: true })
const merchant = (n) => ({ id: id(n + 10), name: `Comerciante ${n}`, market: 'Prueba', location: 'Prueba', created_at: '', user_id: null, is_demo: true })
const offer = (n, p, m, price, available = true) => ({ id: id(n + 30), product_id: id(p), merchant_id: id(m + 10), price_per_lb: price, available, updated_at: '', is_demo: true })
const snapshot = { products: [product(1), product(2)], merchants: [merchant(1), merchant(2), merchant(3)], offers: [offer(1,1,1,3.15), offer(2,1,2,4), offer(3,2,1,5), offer(4,2,2,4.8), offer(5,2,3,1,false)] }
const entries = [{ productId: id(1), quantity: 1.5 }, { productId: id(2), quantity: 2 }]

test('cantidades positivas enteras y decimales con límites explícitos', () => {
  for (const value of [.001, .125, 1, 1.5, 1000]) assert.equal(validQuantity(value), true)
  for (const value of [0, -.1, .0001, 1.0001, 1000.001, NaN, Infinity, '1.5', null]) assert.equal(validQuantity(value), false)
})
test('subtotales en centavos: redondeo exacto por línea y medio centavo hacia arriba', () => {
  assert.equal(subtotalCents(315, 1.5), 473)
  assert.equal(subtotalCents(480, .125), 60)
  assert.equal(subtotalCents(1, .5), 1)
  assert.equal(subtotalCents(1, .001), 0)
  assert.throws(() => subtotalCents(100, 0))
})
test('compra completa: mínimos, máximos comparables y ahorro respecto al mayor', () => {
  const plan = buildShoppingPlan(entries, buildCatalog(snapshot))
  assert.equal(plan.complete, true)
  assert.equal(plan.minTotalCents, 1433)
  assert.equal(plan.maxTotalCents, 1600)
  assert.equal(plan.savingsCents, 167)
  assert.equal(plan.savingsPercent, 167 / 1600 * 100)
  assert.equal(plan.groups.length, 2)
  assert.equal(plan.groups.reduce((sum, group) => sum + group.totalCents, 0), 1433)
  assert.equal(plan.singleMerchant.merchant.id, id(11))
  assert.equal(plan.singleMerchant.totalCents, 1473)
})
test('agotados y productos borrados impiden presentar el subtotal como compra completa', () => {
  const products = buildCatalog({ ...snapshot, offers: snapshot.offers.map((row) => row.product_id === id(2) ? { ...row, available: false } : row) })
  const plan = buildShoppingPlan(entries, products)
  assert.equal(plan.complete, false)
  assert.equal(plan.minTotalCents, null)
  assert.equal(plan.maxTotalCents, null)
  assert.equal(plan.savingsCents, null)
  assert.equal(plan.singleMerchant, null)
  assert.equal(plan.availableSubtotalCents, 473)
  assert.equal(plan.missing.length, 1)
  assert.equal(buildShoppingPlan(entries, products.filter((p) => p.id !== id(2))).missing.length, 1)
})
test('empates deterministas y ausencia de un comerciante que cubra toda la lista', () => {
  const tied = buildCatalog({ ...snapshot, offers: [offer(1,1,1,3), offer(2,1,2,3), offer(3,2,1,4), offer(4,2,2,4)] })
  const plan = buildShoppingPlan(entries, tied)
  assert.equal(plan.savingsCents, 0)
  assert.equal(plan.savingsPercent, 0)
  assert.equal(plan.singleMerchant.totalCents, plan.minTotalCents)
  const separate = buildCatalog({ ...snapshot, offers: [offer(1,1,1,3), offer(2,2,2,4)] })
  assert.equal(buildShoppingPlan(entries, separate).complete, true)
  assert.equal(buildShoppingPlan(entries, separate).singleMerchant, null)
})
test('recalcula recomendaciones y totales al recibir precios nuevos, sin precios persistidos', () => {
  const before = buildShoppingPlan(entries, buildCatalog(snapshot))
  const after = buildShoppingPlan(entries, buildCatalog({ ...snapshot, offers: snapshot.offers.map((row) => row.id === id(32) ? { ...row, price_per_lb: 2 } : row) }))
  assert.equal(before.minTotalCents, 1433)
  assert.equal(after.minTotalCents, 1260)
  assert.equal(after.groups.length, 1)
  assert.equal(after.singleMerchant.totalCents, 1260)
  assert.deepEqual(Object.keys(entries[0]), ['productId', 'quantity'])
})
test('lista vacía y subtotales redondeados a cero no causan divisiones inválidas', () => {
  const empty = buildShoppingPlan([], buildCatalog(snapshot))
  assert.equal(empty.complete, false)
  assert.equal(empty.minTotalCents, null)
  assert.equal(empty.groups.length, 0)
  const tiny = buildShoppingPlan([{ productId:id(1), quantity:.001 }], buildCatalog({ ...snapshot, offers:[offer(1,1,1,.01)] }))
  assert.equal(tiny.complete, true)
  assert.equal(tiny.minTotalCents, 0)
  assert.equal(tiny.savingsPercent, 0)
})
test('persistencia: solo identificadores y cantidades; validación y recuperación de datos corruptos', () => {
  const values = new Map()
  const storage = { setItem: (key, value) => values.set(key,value), getItem: (key) => values.get(key) ?? null }
  saveStoredList(storage, entries)
  assert.deepEqual(parseStoredList(storage.getItem(STORAGE_KEY)).entries, entries)
  assert.equal(parseStoredList(null).repaired, false)
  assert.equal(parseStoredList('{roto').repaired, true)
  assert.equal(parseStoredList('{}').repaired, true)
  const recovered = parseStoredList(JSON.stringify([{ productId:id(1), quantity:1, price:999 }, { productId:id(2), quantity:-1 }, { productId:'invalido', quantity:2 }, { productId:id(1), quantity:2 }]))
  assert.equal(recovered.repaired, true)
  assert.deepEqual(recovered.entries, [{ productId:id(1), quantity:2 }])
  saveStoredList(storage, [{ ...entries[0], price: 999 }])
  assert.deepEqual(Object.keys(JSON.parse(storage.getItem(STORAGE_KEY))[0]), ['productId','quantity'])
  assert.throws(() => saveStoredList(storage, [{ productId:id(1), quantity:Infinity }]))
  assert.throws(() => saveStoredList({setItem(){throw new Error('Almacenamiento bloqueado')}}, entries))
})
