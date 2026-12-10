<script lang="ts">
  import { Fish } from 'lucide-svelte'
</script>

<span class="brand-mark" aria-hidden="true"><Fish size={26} strokeWidth={1.8} /></span>

<style>
  .brand-mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.75rem;
    height: 2.75rem;
    border-radius: 0.9rem;
    background: var(--color-ocean);
    color: white;
  }
</style>
