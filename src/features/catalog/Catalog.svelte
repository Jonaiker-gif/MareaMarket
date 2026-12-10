<script lang="ts">
  import { onMount } from 'svelte'
  import { Search, X, SlidersHorizontal, Radio, WifiOff, RefreshCw, Info, Fish, Store, Tag, PackageSearch, AlertCircle } from 'lucide-svelte'
  import { getSupabaseClient } from '../../lib/supabase/client'
  import ProductCard from './ProductCard.svelte'
  import PriceComparator from './PriceComparator.svelte'
  import { buildCatalog, filterCatalog } from './model'
  import { startCatalogSync } from './service'
  import type { CatalogSnapshot, ConnectionState, SortOrder } from './types'
  import ShoppingList from '../shopping-list/ShoppingList.svelte'
  import { shoppingList } from '../shopping-list/state.svelte.ts'

  let snapshot = $state<CatalogSnapshot>({ products: [], merchants: [], offers: [] })
  let loaded = $state(false)
  let refreshing = $state(true)
  let error = $state('')
  let connection = $state<ConnectionState>('connecting')
  let lastSync = $state<Date | null>(null)
  let query = $state('')
  let category = $state('')
  let sort = $state<SortOrder>('price-asc')
  let onlyAvailable = $state(false)
  let selectedId = $state<string | null>(null)
  let sync: ReturnType<typeof startCatalogSync> | undefined

  const products = $derived(buildCatalog(snapshot))
  const categories = $derived([...new Set(snapshot.products.map((product) => product.category))].sort((a, b) => a.localeCompare(b, 'es')))
  const filtered = $derived(filterCatalog(products, query, category, onlyAvailable, sort))
  const selected = $derived(products.find((product) => product.id === selectedId))
  const hasDemo = $derived(products.some((product) => product.hasDemoData) || snapshot.merchants.some((merchant) => merchant.is_demo))
  const availableCount = $derived(products.reduce((total, product) => total + product.availableOffers.length, 0))
  const connectionLabel = $derived(connection === 'offline' ? 'Sin conexión' : connection === 'live' ? (error ? 'Conectado · datos pendientes' : refreshing ? 'Sincronizando' : 'En vivo') : connection === 'connecting' ? 'Conectando' : 'Reconectando')
  const stalePrices = $derived(!loaded || !!error || connection !== 'live')

  function resetFilters() { query = ''; category = ''; onlyAvailable = false; sort = 'price-asc' }
  function retry() {
    if (sync) { void sync.refresh(); return }
    initialize()
  }
  function initialize() {
    if (sync) return
    try {
      const client = getSupabaseClient()
      if (!client) throw new Error('Sin conexión configurada')
      sync = startCatalogSync(client, {
        onData: (data) => { snapshot = data; loaded = true; error = ''; lastSync = new Date() },
        onError: (message) => { error = message },
        onRefreshing: (value) => { refreshing = value },
        onConnection: (value) => { connection = value },
      })
    } catch {
      refreshing = false
      connection = 'offline'
      error = 'El catálogo no está disponible en este momento. Inténtalo de nuevo en unos instantes.'
    }
  }
  onMount(() => { shoppingList.load(); initialize(); return () => sync?.stop() })
</script>

<section id="catalogo" aria-labelledby="catalog-title">
  <div class="catalog-intro">
    <div><p class="eyebrow">ELIGE, COMPARA Y AHORRA</p><h2 id="catalog-title">Lo mejor del mar, a tu alcance.</h2></div>
    <div class="connection-chip" class:connected={connection === 'live' && !error} role="status">
      {#if connection === 'offline'}<WifiOff size={14} aria-hidden="true" />{:else}<Radio size={14} aria-hidden="true" />{/if}
      {connectionLabel}
    </div>
  </div>

  {#if hasDemo || !loaded}
    <div class="demo-notice"><Info size={18} aria-hidden="true" /><p><strong>Datos de demostración</strong><span>Precios y comerciantes ficticios para explorar MareaMarket. No son precios reales de Manta.</span></p></div>
  {/if}

  {#if loaded}
    <div class="market-stats"><span><Fish size={16} aria-hidden="true" /> <strong>{products.length}</strong> productos</span><span><Store size={16} aria-hidden="true" /> <strong>{snapshot.merchants.length}</strong> comerciantes</span><span><Tag size={16} aria-hidden="true" /> <strong>{availableCount}</strong> ofertas disponibles</span></div>
  {/if}

  <div class="catalog-toolbar">
    <div class="search-box"><Search size={20} aria-hidden="true" /><input type="search" aria-label="Buscar productos" placeholder="¿Qué llevamos hoy? Busca atún, camarón…" bind:value={query} />{#if query}<button class="icon-button" aria-label="Borrar búsqueda" onclick={() => { query = '' }}><X size={17} aria-hidden="true" /></button>{/if}</div>
    <label class="sort-control"><SlidersHorizontal size={17} aria-hidden="true" /><span class="sr-only">Ordenar productos</span><select aria-label="Ordenar productos" bind:value={sort}><option value="price-asc">Menor precio primero</option><option value="price-desc">Mayor precio primero</option><option value="name-asc">Nombre: A a Z</option><option value="name-desc">Nombre: Z a A</option></select></label>
  </div>
  <div class="filter-row"><div class="category-filters" aria-label="Filtrar por categoría"><button class:active={category === ''} aria-pressed={category === ''} onclick={() => { category = '' }}>Todos</button>{#each categories as item}<button class:active={category === item} aria-pressed={category === item} onclick={() => { category = item }}>{item}</button>{/each}</div><label class="available-filter"><input type="checkbox" bind:checked={onlyAvailable} /> Solo disponibles</label></div>

  {#if error}
    <div class="error-notice" role="alert"><AlertCircle size={20} aria-hidden="true" /><div><strong>{loaded ? 'No pudimos sincronizar los últimos cambios' : 'No pudimos cargar el catálogo'}</strong><p>{error} {loaded ? 'Mostramos la última consulta recibida.' : ''}</p></div><button class="outline-button" disabled={refreshing} onclick={retry}><RefreshCw size={16} class={refreshing ? 'spin' : ''} aria-hidden="true" /> {refreshing ? 'Reintentando…' : 'Reintentar'}</button></div>
  {:else if connection === 'offline' && loaded}
    <p class="offline-notice" role="status">Estás sin conexión. Mostramos los últimos datos recibidos; se actualizarán al reconectar.</p>
  {/if}

  {#if !loaded && refreshing}
    <div class="loading-state" role="status"><RefreshCw size={24} class="spin" aria-hidden="true" /><p>Buscando las ofertas del mar…</p></div>
    <div class="product-grid" aria-hidden="true">{#each Array(4) as _}<div class="skeleton-card"><div></div><span></span><span></span></div>{/each}</div>
  {:else if loaded}
    <div class="results-row"><p role="status">{filtered.length} {filtered.length === 1 ? 'producto encontrado' : 'productos encontrados'}</p><button class="text-button" disabled={refreshing} onclick={retry}><RefreshCw size={14} class={refreshing ? 'spin' : ''} aria-hidden="true" /> {refreshing ? 'Actualizando…' : 'Actualizar'}</button></div>
    {#if filtered.length}
      <div class="product-grid" aria-busy={refreshing}>{#each filtered as product (product.id)}<ProductCard {product} oncompare={(id) => { selectedId = id }} />{/each}</div>
    {:else}
      <div class="empty-state"><PackageSearch size={42} strokeWidth={1.3} aria-hidden="true" /><h3>{products.length ? 'No encontramos productos con esos filtros' : 'El mercado se está preparando'}</h3><p>{products.length ? 'Prueba otro nombre o cambia la categoría y la disponibilidad.' : 'Todavía no hay productos publicados. Vuelve a consultar en unos instantes.'}</p>{#if products.length}<button class="primary-link" onclick={resetFilters}>Limpiar filtros</button>{:else}<button class="primary-link" disabled={refreshing} onclick={retry}>Volver a consultar</button>{/if}</div>
    {/if}
    {#if lastSync}<p class="last-sync">Última consulta: {lastSync.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'America/Guayaquil' })} · Hora de Manta</p>{/if}
  {/if}
</section>

<p class="sr-only" role="status">{shoppingList.message}</p>
{#if selected}<PriceComparator product={selected} stale={stalePrices} onclose={() => { selectedId = null }} />{/if}
{#if shoppingList.open}<ShoppingList {products} {loaded} stale={stalePrices} {refreshing} onretry={retry} />{/if}
