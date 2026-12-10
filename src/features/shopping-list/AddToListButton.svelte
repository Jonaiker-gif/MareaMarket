<script lang="ts">
  import { Plus, Check } from 'lucide-svelte'
  import { shoppingList } from './state.svelte.ts'
  let { productId, name }: { productId: string; name: string } = $props()
  const added = $derived(shoppingList.entries.some((entry) => entry.productId === productId))
</script>

<button class="add-list-button" class:added disabled={added} aria-label={added ? `${name} ya está en mi lista` : `Agregar ${name} a mi lista`} onclick={() => shoppingList.add(productId, name)}>
  {#if added}<Check size={15} aria-hidden="true" /> En mi lista{:else}<Plus size={15} aria-hidden="true" /> Agregar a mi lista{/if}
</button>
