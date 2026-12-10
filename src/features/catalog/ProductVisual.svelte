<script lang="ts">
  import { Fish, Shell, Shrimp } from 'lucide-svelte'
  import { normalizeSearch } from './model'
  import type { Product } from './types'
  let { product }: { product: Product } = $props()
  let brokenUrl = $state<string | null>(null)
  const image = $derived(product.image_url?.startsWith('https://') ? product.image_url : null)
  const category = $derived(normalizeSearch(product.category))
</script>

<div class="product-visual" class:crustaceo={category === 'crustaceo'} class:molusco={category === 'molusco'}>
  {#if image && brokenUrl !== image}
    <img src={image} alt={product.name} loading="lazy" onerror={() => { brokenUrl = image }} />
  {:else}
    <span class="visual-sun" aria-hidden="true"></span>
    <div class="sea-creature" aria-hidden="true">
      {#if category === 'crustaceo'}<Shrimp size={84} strokeWidth={1.1} />
      {:else if category === 'molusco'}<Shell size={80} strokeWidth={1.1} />
      {:else}<Fish size={92} strokeWidth={1.1} />{/if}
    </div>
    <span class="visual-wave" aria-hidden="true"></span>
  {/if}
</div>
