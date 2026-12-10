<script lang="ts">
  import { onMount } from 'svelte'
  import { X, MapPin, Store, Check, TrendingDown, Clock, PackageOpen, AlertTriangle } from 'lucide-svelte'
  import { formatPrice, toCents } from './model'
  import type { CatalogProduct } from './types'
  import AddToListButton from '../shopping-list/AddToListButton.svelte'
  let { product, onclose, stale }: { product: CatalogProduct; onclose: () => void; stale: boolean } = $props()
  let dialog: HTMLDialogElement
  const updatedAt = (date: string) => {
    const value = new Date(date)
    return Number.isNaN(value.getTime()) ? 'Fecha no disponible' : new Intl.DateTimeFormat('es-EC', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Guayaquil' }).format(value)
  }
  onMount(() => {
    dialog.showModal()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previousOverflow }
  })
</script>

<dialog bind:this={dialog} class="comparator" aria-labelledby="comparison-title" onclose={onclose}>
  <div class="comparator-top">
    <div><p class="eyebrow">COMPARA ANTES DE COMPRAR</p><h2 id="comparison-title">{product.name}</h2><p class="muted">{product.category} · Precios en USD por libra</p></div>
    <button class="icon-button" aria-label="Cerrar comparador" onclick={() => dialog.close()}><X size={22} aria-hidden="true" /></button>
  </div>
  {#if product.hasDemoData}<p class="comparison-demo"><strong>Datos de demostración.</strong> Precios y comerciantes ficticios; no representan precios reales de Manta.</p>{/if}
  {#if stale}<div class="stale-price-notice" role="status"><AlertTriangle size={18} aria-hidden="true" /><p><strong>Precios desactualizados o pendientes de confirmar.</strong> El comparador usa los últimos datos recibidos. Las ofertas pueden haber cambiado.</p></div>{/if}
  {#if product.minPrice !== null}
    <div class="savings-panel">
      <div><span>Mejor precio disponible</span><strong>{formatPrice(product.minPrice)}<small> / lb</small></strong></div>
      <div class="savings-detail"><TrendingDown size={22} aria-hidden="true" /><div><strong>{formatPrice(product.difference)} de diferencia por lb</strong><span>{product.savingsPercent.toLocaleString('es-EC', { maximumFractionDigits: 1 })}% menos que el mayor precio disponible ({formatPrice(product.maxPrice!)}).</span></div></div>
    </div>
  {:else}
    <div class="empty-offers"><PackageOpen size={30} aria-hidden="true" /><h3>Por ahora no hay ofertas disponibles</h3><p>El mejor precio aparecerá cuando un comerciante tenga disponibilidad.</p></div>
  {/if}
  <div class="comparison-add"><AddToListButton productId={product.id} name={product.name} /><small>Se agrega con 1 lb. Puedes cambiar la cantidad en Mi lista.</small></div>
  <div class="offers-heading"><h3>Ofertas por comerciante</h3><span>{product.offers.length} {product.offers.length === 1 ? 'oferta' : 'ofertas'}</span></div>
  <div class="offer-list">
    {#each product.offers as offer (offer.id)}
      {@const best = offer.available && product.minPrice !== null && toCents(offer.price_per_lb) === toCents(product.minPrice)}
      <article class="offer-row" class:best class:sold-out={!offer.available}>
        <div class="offer-main">
          <div class="offer-name"><h4>{offer.merchant.name}</h4>{#if best}<span class="best-badge"><Check size={12} aria-hidden="true" /> Mejor precio</span>{/if}</div>
          <p><Store size={13} aria-hidden="true" /> {offer.merchant.market}</p>
          <p><MapPin size={13} aria-hidden="true" /> {offer.merchant.location}</p>
          <p class="offer-date"><Clock size={12} aria-hidden="true" /> Actualizado: <time datetime={offer.updated_at}>{updatedAt(offer.updated_at)}</time></p>
          {#if offer.is_demo || offer.merchant.is_demo}<span class="offer-demo">Datos de demostración</span>{/if}
        </div>
        <div class="offer-price"><strong>{formatPrice(offer.price_per_lb)}<small> / lb</small></strong><span class:in-stock={offer.available}>{offer.available ? 'Disponible' : 'Agotado'}</span></div>
      </article>
    {:else}<p class="empty-offers">Este producto todavía no tiene ofertas publicadas.</p>{/each}
  </div>
  <p class="comparison-footnote">La diferencia compara la misma libra entre ofertas disponibles. Las ofertas agotadas no se incluyen en los cálculos. Los datos se actualizan automáticamente al recibir cambios.</p>
</dialog>
