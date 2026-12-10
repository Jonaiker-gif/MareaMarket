import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCatalog, filterCatalog, normalizeSearch } from '../src/features/catalog/model.ts'
import { startCatalogSync } from '../src/features/catalog/service.ts'

// Fixtures exclusivamente para pruebas; nunca se usan como datos de la aplicación.
const product = (id, name, category = 'Pescado') => ({ id, name, category, description: '', image_url: null, created_at: '', is_demo: true })
const merchant = (id) => ({ id, name: `Comerciante de prueba ${id}`, market: '', location: '', user_id: null, created_at: '', is_demo: true })
const offer = (id, product_id, merchant_id, price_per_lb, available = true) => ({ id, product_id, merchant_id, price_per_lb, available, updated_at: '', is_demo: true })
const snapshot = {
  products: [product('a', 'Atún'), product('b', 'Camarón', 'Crustáceo'), product('c', 'Pargo')],
  merchants: [merchant('m1'), merchant('m2'), merchant('m3')],
  offers: [offer('o1', 'a', 'm1', 3), offer('o2', 'a', 'm2', 4), offer('o3', 'a', 'm3', .5, false), offer('o4', 'b', 'm1', 6), offer('o5', 'c', 'm1', 2, false)],
}

test('búsqueda ignora mayúsculas, espacios y tildes', () => {
  assert.equal(normalizeSearch('  CAMARÓN '), 'camaron')
  assert.equal(filterCatalog(buildCatalog(snapshot), 'ATUN', '', false, 'price-asc')[0].name, 'Atún')
  assert.equal(filterCatalog(buildCatalog(snapshot), 'camaron', '', false, 'price-asc')[0].name, 'Camarón')
})
test('el mejor precio y el ahorro excluyen agotados y se calculan respecto al mayor', () => {
  const item = buildCatalog(snapshot)[0]
  assert.equal(item.minPrice, 3)
  assert.equal(item.maxPrice, 4)
  assert.equal(item.difference, 1)
  assert.equal(item.savingsPercent, 25)
  assert.equal(item.merchantCount, 3)
  assert.deepEqual(item.offers.map((row) => row.id), ['o1', 'o2', 'o3'])
})
test('sin disponibilidad, sin ofertas y con un solo precio no hay ahorros inventados', () => {
  const rows = buildCatalog({ ...snapshot, products: [...snapshot.products, product('d', 'Sin ofertas')] })
  assert.equal(rows[2].minPrice, null)
  assert.equal(rows[2].savingsPercent, 0)
  assert.equal(rows[3].merchantCount, 0)
  assert.equal(rows[3].minPrice, null)
  assert.equal(rows[1].difference, 0)
})
test('filtros combinados, orden por nombre/precio y resultados vacíos', () => {
  const rows = buildCatalog(snapshot)
  assert.equal(filterCatalog(rows, '', 'Crustáceo', true, 'name-asc').length, 1)
  assert.equal(filterCatalog(rows, '', '', true, 'price-asc').length, 2)
  assert.deepEqual(filterCatalog(rows, '', '', false, 'price-desc').map((p) => p.name), ['Camarón', 'Atún', 'Pargo'])
  assert.deepEqual(filterCatalog(rows, '', '', false, 'name-desc').map((p) => p.name), ['Pargo', 'Camarón', 'Atún'])
  assert.equal(filterCatalog(rows, 'inexistente', '', false, 'name-asc').length, 0)
})
test('centavos exactos, empates e importes inválidos', () => {
  const rows = buildCatalog({ ...snapshot, offers: [offer('x', 'a', 'm1', .1), offer('y', 'a', 'm2', .3), offer('z', 'a', 'm3', NaN)] })
  assert.equal(rows[0].difference, .2)
  assert.equal(rows[0].offers.length, 2)
  const tied = buildCatalog({ ...snapshot, offers: [offer('x', 'a', 'm1', 2), offer('y', 'a', 'm2', 2)] })[0]
  assert.equal(tied.difference, 0)
  assert.equal(tied.availableOffers.filter((row) => row.price_per_lb === tied.minPrice).length, 2)
})

const tick = () => new Promise((resolve) => setTimeout(resolve, 20))
test('Realtime refresca los tres eventos, recupera conexión y limpia canales y listeners', async () => {
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  const originalWindow = globalThis.window
  const originalDocument = globalThis.document
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true })
  globalThis.window = new EventTarget()
  globalThis.document = Object.assign(new EventTarget(), { visibilityState: 'visible' })
  const channels = []
  let reads = 0
  let active = 0
  let failReads = false
  let errors = 0
  const states = []
  const client = {
    from(table) {
      const builder = {
        select: () => builder, order: () => builder,
        abortSignal: async () => { reads++; return failReads ? { data: null, error: { message: 'Fallo de red simulado' } } : { data: snapshot[table], error: null } },
      }
      return builder
    },
    channel() {
      active++
      const channel = {
        on(event, filter, listener) { assert.equal(event, 'postgres_changes'); assert.equal(filter.event, '*'); assert.equal(filter.table, 'offers'); this.event = listener; return this },
        subscribe(listener) { this.status = listener; listener('SUBSCRIBED'); return this },
      }
      channels.push(channel)
      return channel
    },
    async removeChannel(channel) { active--; channel.status('CLOSED'); return 'ok' },
  }
  let dataCount = 0
  const sync = startCatalogSync(client, {
    onData: () => { dataCount++ }, onError: () => { errors++ },
    onRefreshing: () => {}, onConnection: (state) => states.push(state),
  })
  try {
    await tick()
    assert.equal(active, 1)
    assert.equal(states.at(-1), 'live')
    assert.equal(errors, 0)
    for (const eventType of ['INSERT', 'UPDATE', 'DELETE']) {
      const before = reads
      channels.at(-1).event({ eventType })
      await new Promise((resolve) => setTimeout(resolve, 180))
      assert.ok(reads >= before + 3, `${eventType} no volvió a consultar las tres tablas`)
    }
    navigator.onLine = false
    window.dispatchEvent(new Event('offline'))
    await tick()
    assert.equal(states.at(-1), 'offline')
    navigator.onLine = true
    window.dispatchEvent(new Event('online'))
    await tick()
    assert.equal(active, 1)
    assert.equal(states.at(-1), 'live')
    const beforeFailure = dataCount
    failReads = true
    await sync.refresh()
    assert.equal(errors, 1)
    assert.equal(dataCount, beforeFailure, 'Un fallo no debe sustituir la última lectura correcta')
    failReads = false
    await sync.refresh()
    assert.equal(dataCount, beforeFailure + 1, 'El reintento debe recuperar los datos')
    sync.stop()
    await tick()
    assert.equal(active, 0)
    const before = dataCount
    channels.at(-1).event({ eventType: 'UPDATE' })
    window.dispatchEvent(new Event('online'))
    document.dispatchEvent(new Event('visibilitychange'))
    await tick()
    assert.equal(dataCount, before)
  } finally {
    sync.stop()
    if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator)
    else delete globalThis.navigator
    if (originalWindow === undefined) delete globalThis.window
    else globalThis.window = originalWindow
    if (originalDocument === undefined) delete globalThis.document
    else globalThis.document = originalDocument
  }
})
