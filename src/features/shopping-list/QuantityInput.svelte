<script lang="ts">
  import { validQuantity } from './model'
  let { quantity, name, onchange, onvalidity }: { quantity: number; name: string; onchange: (quantity: number) => void; onvalidity: (valid: boolean) => void } = $props()
  let draft = $state('')
  let error = $state(false)
  $effect(() => { draft = String(quantity) })
  function edit(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    draft = input.value
    const value = input.valueAsNumber
    error = !validQuantity(value)
    onvalidity(!error)
    if (!error) onchange(value)
  }
</script>

<div class="quantity-field">
  <label><span class="sr-only">Libras de {name}</span><input type="number" min="0.001" max="1000" step="0.001" inputmode="decimal" value={draft} oninput={edit} aria-invalid={error} aria-label={`Libras de ${name}`} /><span>lb</span></label>
  {#if error}<small role="alert">Usa de 0,001 a 1.000 lb, con hasta 3 decimales.</small>{/if}
</div>
