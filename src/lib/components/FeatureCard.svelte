<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    title: string
    description: string
    children: Snippet
  }

  let { title, description, children }: Props = $props()
</script>

<article class="feature-card">
  <div class="feature-icon">{@render children()}</div>
  <h3>{title}</h3>
  <p>{description}</p>
</article>

<style>
  .feature-card { padding: 1.75rem; background: white; border: 1px solid var(--color-line); border-radius: 1rem; }
  .feature-icon { color: var(--color-ocean); margin-bottom: 1.5rem; }
  h3 { margin: 0 0 0.65rem; font-size: 1.1rem; letter-spacing: -0.025em; }
  p { margin: 0; color: var(--color-muted); font-size: 0.95rem; line-height: 1.7; }
</style>
