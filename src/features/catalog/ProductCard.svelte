<script lang="ts">
  import { ArrowUpRight, Store } from 'lucide-svelte'
  import ProductVisual from './ProductVisual.svelte'
  import { formatPrice } from './model'
  import type { CatalogProduct } from './types'
  import AddToListButton from '../shopping-list/AddToListButton.svelte'
  let { product, oncompare }: { product: CatalogProduct; oncompare: (id: string) => void } = $props()
</script>

<article class="product-card">
  <div class="card-art">
    <ProductVisual {product} />
    <span class="category-badge">{product.category}</span>
    {#if product.hasDemoData}<span class="demo-tag">Demo</span>{/if}
  </div>
  <div class="card-body">
    <div class="product-heading"><h3>{product.name}</h3><span class="stock-dot" class:unavailable={product.minPrice === null} title={product.minPrice === null ? 'Sin disponibilidad' : 'Hay ofertas disponibles'}></span></div>
    <p class="product-description">{product.description || 'Consulta las ofertas y la disponibilidad de los comerciantes.'}</p>
    <p class="merchant-count"><Store size={14} aria-hidden="true" /> {product.merchantCount} {product.merchantCount === 1 ? 'comerciante' : 'comerciantes'} <span>· {product.availableOffers.length} disponibles</span></p>
    <div class="card-bottom">
      <div class="card-price">
        {#if product.minPrice !== null}<span class="price-caption">Desde</span><strong>{formatPrice(product.minPrice)}<small> / lb</small></strong>
        {:else}<strong class="no-price">Sin disponibilidad</strong><span class="price-caption">Consulta las ofertas</span>{/if}
      </div>
      <button class="compare-button" aria-label={`Comparar precios de ${product.name}`} onclick={() => oncompare(product.id)}>Comparar <ArrowUpRight size={17} aria-hidden="true" /></button>
    </div>
    <AddToListButton productId={product.id} name={product.name} />
  </div>
</article>
