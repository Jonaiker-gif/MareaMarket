<script lang="ts">
  import { onMount } from 'svelte'
  import { X, Trash2, ShoppingBag, Store, MapPin, TrendingDown, AlertTriangle, Check, ArrowRight, RefreshCw } from 'lucide-svelte'
  import type { CatalogProduct } from '../catalog/types'
  import { formatPrice } from '../catalog/model'
  import { buildShoppingPlan } from './model'
  import { shoppingList } from './state.svelte.ts'
  import QuantityInput from './QuantityInput.svelte'
  let { products, loaded, stale, refreshing, onretry }: { products: CatalogProduct[]; loaded: boolean; stale: boolean; refreshing: boolean; onretry: () => void } = $props()
  let dialog: HTMLDialogElement
  let confirmClear = $state(false)
  let invalidIds = $state<string[]>([])
  const plan = $derived(buildShoppingPlan(shoppingList.entries, products))
  const invalid = $derived(invalidIds.some((id) => shoppingList.entries.some((entry) => entry.productId === id)))
  const money = (cents: number) => formatPrice(cents / 100)
  onMount(() => {
    dialog.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  })
</script>

<dialog bind:this={dialog} class="comparator shopping-dialog" aria-labelledby="shopping-title" onclose={() => { shoppingList.open = false }}>
  <div class="comparator-top"><div><p class="eyebrow">TU COMPRA, MEJOR PLANIFICADA</p><h2 id="shopping-title"><ShoppingBag size={28} aria-hidden="true" /> Mi lista</h2><p class="muted">{shoppingList.entries.length} {shoppingList.entries.length === 1 ? 'producto' : 'productos'} · Cantidades en libras · USD</p></div><button class="icon-button" aria-label="Cerrar mi lista" onclick={() => dialog.close()}><X size={22} aria-hidden="true" /></button></div>
  <p class="comparison-demo"><strong>Datos de demostración.</strong> Los precios y comerciantes actuales son ficticios; no son precios reales de Manta.</p>
  {#if shoppingList.storageWarning}<p class="offline-notice" role="status">{shoppingList.storageWarning}</p>{/if}
  {#if stale && shoppingList.entries.length}
    <div class="stale-price-notice" role="status"><AlertTriangle size={18} aria-hidden="true" /><p><strong>Precios desactualizados o pendientes de confirmar.</strong> {loaded ? 'Las estimaciones usan la última consulta recibida; pueden haber cambiado.' : 'Esperamos la consulta del catálogo para calcular tu compra.'}</p><button class="text-button" disabled={refreshing} onclick={onretry}><RefreshCw size={15} aria-hidden="true" /> {refreshing ? 'Actualizando…' : 'Actualizar'}</button></div>
  {/if}
  {#if !shoppingList.entries.length}
    <div class="empty-state shopping-empty"><ShoppingBag size={44} strokeWidth={1.3} aria-hidden="true" /><h3>Tu próxima compra empieza aquí</h3><p>Agrega productos del catálogo y encontraremos la combinación más económica para tus cantidades.</p><button class="primary-link" onclick={() => dialog.close()}>Explorar productos <ArrowRight size={16} aria-hidden="true" /></button></div>
  {:else if !loaded}
    <div class="empty-offers"><RefreshCw size={24} class={refreshing ? 'spin' : ''} aria-hidden="true" /><p>Tu lista está guardada. Estamos esperando los precios del catálogo para compararla.</p><button class="outline-button" disabled={refreshing} onclick={onretry}>Reintentar consulta</button></div>
  {:else}
    <div class="shopping-lines">
      {#each plan.lines as line (line.productId)}
        <article class="shopping-line">
          <div class="shopping-product"><h3>{line.product?.name ?? 'Producto ya no publicado'}</h3><p>{line.offer ? `Desde ${formatPrice(line.offer.price_per_lb)} / lb` : 'Sin ofertas disponibles. Este producto impide completar la compra.'}</p></div>
          <QuantityInput quantity={line.quantity} name={line.product?.name ?? 'producto no disponible'} onchange={(quantity) => shoppingList.update(line.productId, quantity)} onvalidity={(valid) => { invalidIds = valid ? invalidIds.filter((id) => id !== line.productId) : [...new Set([...invalidIds, line.productId])] }} />
          <strong class="shopping-subtotal">{line.subtotalCents === null ? 'No disponible' : money(line.subtotalCents)}</strong>
          <button class="icon-button remove-item" aria-label={`Eliminar ${line.product?.name ?? 'producto no disponible'} de mi lista`} onclick={() => shoppingList.remove(line.productId)}><Trash2 size={17} aria-hidden="true" /></button>
        </article>
      {/each}
    </div>
    <div class="list-actions"><span>De 0,001 a 1.000 lb por producto; hasta 3 decimales.</span>{#if confirmClear}<div><span>¿Vaciar toda la lista?</span><button class="text-button danger" onclick={() => { shoppingList.clear(); invalidIds = []; confirmClear = false }}>Sí, vaciar lista</button><button class="text-button" onclick={() => { confirmClear = false }}>Cancelar</button></div>{:else}<button class="text-button danger" onclick={() => { confirmClear = true }}><Trash2 size={14} aria-hidden="true" /> Vaciar lista</button>{/if}</div>
    {#if invalid}
      <p class="offline-notice" role="alert">Corrige las cantidades marcadas para calcular la compra completa. Todavía no se guardaron esos cambios inválidos.</p>
    {:else if !plan.complete}
      <div class="incomplete-list" role="status"><AlertTriangle size={22} aria-hidden="true" /><div><h3>Tu compra está incompleta</h3><p>{plan.missing.length} {plan.missing.length === 1 ? 'producto no tiene' : 'productos no tienen'} ofertas disponibles. No podemos calcular un total ni un ahorro para toda tu lista.</p>{#if plan.groups.length}<strong>Subtotal de productos disponibles: {money(plan.availableSubtotalCents)}</strong><p>Este importe no cubre la compra completa.</p>{/if}</div></div>
    {:else}
      <div class="shopping-summary" aria-live="polite">
        <div><span>{stale ? 'Estimación con últimos precios' : 'Menor costo de tu compra'}</span><strong>{money(plan.minTotalCents!)}</strong><small>Combinando {plan.groups.length} {plan.groups.length === 1 ? 'comerciante' : 'comerciantes'}</small></div>
        <div class="shopping-savings"><TrendingDown size={24} aria-hidden="true" /><div><span>Ahorro potencial</span><strong>{money(plan.savingsCents!)} <small>({plan.savingsPercent!.toLocaleString('es-EC', { maximumFractionDigits: 1 })}%)</small></strong></div></div>
        <p>Mayor costo comparable: <strong>{money(plan.maxTotalCents!)}</strong>. Mismos productos y cantidades, usando el mayor precio disponible de cada uno.</p>
      </div>
    {/if}
    {#if !invalid && plan.groups.length}
      <div class="offers-heading"><h3>{plan.complete ? 'Dónde comprar para ahorrar' : 'Recomendaciones para lo que sí está disponible'}</h3></div>
      <div class="shopping-groups">{#each plan.groups as group (group.merchant.id)}<article class="merchant-group"><div class="merchant-group-heading"><h4><Store size={16} aria-hidden="true" /> {group.merchant.name}</h4><strong>{money(group.totalCents)}</strong></div><p>{group.merchant.market} · {group.merchant.location}</p><ul>{#each group.lines as line (line.productId)}<li><span>{line.product!.name} · {line.quantity.toLocaleString('es-EC', { maximumFractionDigits: 3 })} lb</span><strong>{money(line.subtotalCents!)}</strong></li>{/each}</ul></article>{/each}</div>
    {/if}
    {#if !invalid && plan.complete}
      {#if plan.singleMerchant}
        <section class="single-merchant"><div class="single-title"><Check size={19} aria-hidden="true" /><h3>¿Prefieres comprar todo en un solo lugar?</h3></div><div class="single-price"><strong>{plan.singleMerchant.merchant.name}</strong><strong>{money(plan.singleMerchant.totalCents)}</strong></div><p><MapPin size={13} aria-hidden="true" /> {plan.singleMerchant.merchant.market} · {plan.singleMerchant.merchant.location}</p><p>{plan.singleMerchant.totalCents === plan.minTotalCents ? 'Cubre toda tu lista al mismo costo mínimo.' : `${money(plan.singleMerchant.totalCents - plan.minTotalCents!)} más que la combinación mínima, comprando toda la lista aquí.`}</p></section>
      {:else}<p class="offline-notice">Ningún comerciante tiene disponibles todos los productos de tu lista. Puedes combinar los establecimientos recomendados.</p>{/if}
    {/if}
    <p class="comparison-footnote"><strong>El ahorro no incluye transporte.</strong> Las estimaciones excluyen ofertas agotadas y redondean cada subtotal a centavos. Son comparaciones orientativas; no reservan productos ni generan pedidos.</p>
  {/if}
</dialog>
