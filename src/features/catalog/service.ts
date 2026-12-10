import type { SupabaseClient, RealtimeChannel } from '@supabase/supabase-js'
import type { Database } from '../../lib/supabase/database.types'
import type { CatalogSnapshot, ConnectionState } from './types'

type Client = SupabaseClient<Database>
interface Handlers {
  onData: (snapshot: CatalogSnapshot) => void
  onError: (message: string) => void
  onRefreshing: (refreshing: boolean) => void
  onConnection: (state: ConnectionState) => void
}

export async function fetchCatalog(client: Client, signal: AbortSignal): Promise<CatalogSnapshot> {
  const [products, merchants, offers] = await Promise.all([
    client.from('products').select('*').order('name').abortSignal(signal),
    client.from('merchants').select('*').abortSignal(signal),
    client.from('offers').select('*').abortSignal(signal),
  ])
  if (products.error || merchants.error || offers.error) {
    throw new Error('No pudimos actualizar el catálogo. Revisa tu conexión e inténtalo de nuevo.')
  }
  return { products: products.data ?? [], merchants: merchants.data ?? [], offers: offers.data ?? [] }
}

/** Una suscripción por instancia; cualquier evento dispara una lectura completa y tipada. */
export function startCatalogSync(client: Client, handlers: Handlers) {
  let stopped = false
  let refreshing = false
  let queued = false
  let live = false
  let needsRefresh = false
  let epoch = 0
  let channel: RealtimeChannel | null = null
  let controller: AbortController | null = null
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined
  let eventTimer: ReturnType<typeof setTimeout> | undefined

  async function refresh() {
    if (stopped) return
    if (refreshing) { queued = true; return }
    refreshing = true
    handlers.onRefreshing(true)
    controller = new AbortController()
    const timeout = setTimeout(() => controller?.abort(), 15000)
    try {
      const snapshot = await fetchCatalog(client, controller.signal)
      if (!stopped) { needsRefresh = false; handlers.onData(snapshot) }
    } catch {
      if (!stopped) { needsRefresh = true; handlers.onError('No pudimos actualizar el catálogo. Revisa tu conexión e inténtalo de nuevo.') }
    } finally {
      clearTimeout(timeout)
      refreshing = false
      if (!stopped) {
        handlers.onRefreshing(false)
        if (queued) { queued = false; void refresh() }
      }
    }
  }

  function scheduleReconnect() {
    if (stopped || reconnectTimer || !navigator.onLine) return
    reconnectTimer = setTimeout(() => { reconnectTimer = undefined; void connect() }, 5000)
  }

  async function connect() {
    const currentEpoch = ++epoch
    clearTimeout(reconnectTimer)
    reconnectTimer = undefined
    live = false
    const previous = channel
    channel = null
    if (previous) {
      try { await client.removeChannel(previous) } catch { /* La recuperación continúa si la red ya está caída. */ }
    }
    if (stopped || currentEpoch !== epoch) return
    if (!navigator.onLine) { handlers.onConnection('offline'); return }
    handlers.onConnection(currentEpoch === 1 ? 'connecting' : 'reconnecting')
    channel = client.channel('marea-catalog-offers')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'offers' }, () => {
        if (stopped || currentEpoch !== epoch) return
        clearTimeout(eventTimer)
        eventTimer = setTimeout(() => { void refresh() }, 150)
      })
    channel.subscribe((status) => {
      if (stopped || currentEpoch !== epoch) return
      if (status === 'SUBSCRIBED') {
        live = true
        clearTimeout(reconnectTimer)
        reconnectTimer = undefined
        handlers.onConnection('live')
        // Recupera cambios ocurridos entre la lectura inicial y la suscripción.
        void refresh()
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        live = false
        handlers.onConnection(navigator.onLine ? 'reconnecting' : 'offline')
        scheduleReconnect()
      }
    })
  }

  function online() { if (!stopped) { void connect(); void refresh() } }
  function offline() { if (!stopped) { handlers.onConnection('offline'); void connect() } }
  function visible() {
    if (document.visibilityState === 'visible' && navigator.onLine && !stopped) {
      void refresh()
      if (!live) void connect()
    }
  }
  window.addEventListener('online', online)
  window.addEventListener('offline', offline)
  document.addEventListener('visibilitychange', visible)
  const fallbackTimer = setInterval(() => {
    if ((!live || needsRefresh) && navigator.onLine && document.visibilityState === 'visible') void refresh()
  }, 30000)
  void refresh()
  void connect()

  return {
    refresh,
    stop() {
      stopped = true
      epoch++
      controller?.abort()
      clearTimeout(eventTimer)
      clearTimeout(reconnectTimer)
      clearInterval(fallbackTimer)
      window.removeEventListener('online', online)
      window.removeEventListener('offline', offline)
      document.removeEventListener('visibilitychange', visible)
      if (channel) void client.removeChannel(channel)
      channel = null
    },
  }
}
