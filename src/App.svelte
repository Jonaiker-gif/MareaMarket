<script lang="ts">
  import { ArrowDown, Fish, MapPin, Waves, ShoppingBag } from 'lucide-svelte'
  import BrandMark from './lib/components/BrandMark.svelte'
  import Catalog from './features/catalog/Catalog.svelte'
  import { shoppingList } from './features/shopping-list/state.svelte.ts'
</script>

<svelte:head>
  <meta name="description" content="Explora y compara productos del mar en MareaMarket, Manta. Encuentra el menor precio disponible por libra. Precios y comerciantes de demostración." />
</svelte:head>

<a class="skip-link" href="#contenido">Saltar al contenido</a>
<div class="page-shell">
  <header class="site-header">
    <a class="brand" href="#contenido" aria-label="MareaMarket, inicio"><BrandMark /><span>Marea<span class="brand-accent">Market</span></span></a>
    <div class="header-links"><span class="location"><MapPin size={15} aria-hidden="true" /> Manta, Ecuador</span><a href="#catalogo">Explorar mercado <ArrowDown size={15} aria-hidden="true" /></a><button class="shopping-access" aria-label={`Mi lista, ${shoppingList.entries.length} ${shoppingList.entries.length === 1 ? 'producto' : 'productos'}`} onclick={() => { shoppingList.open = true }}><ShoppingBag size={18} aria-hidden="true" /> Mi lista <span>{shoppingList.entries.length}</span></button></div>
  </header>
  <main id="contenido">
    <section class="market-hero" aria-labelledby="hero-title">
      <div class="hero-copy"><p class="eyebrow">EL MERCADO DE NUESTRA COSTA</p><h1 id="hero-title">Del mar a tu mesa,<br /><span>al mejor precio.</span></h1><p>Compara las ofertas en un solo lugar. Elige tu producto y descubre qué comerciante tiene el mejor precio por libra.</p></div>
      <div class="hero-sea" aria-hidden="true"><span class="hero-sun"></span><Fish size={124} strokeWidth={1.1} /><Waves size={132} strokeWidth={1} /><span>Más opciones. Mejores compras.</span></div>
    </section>
    <Catalog />
  </main>
  <footer class="site-footer"><span><strong>MareaMarket</strong> · Del mar a tu mesa, al mejor precio.</span><span>Hecho para Manta, Ecuador <Waves size={16} aria-hidden="true" /></span></footer>
</div>
