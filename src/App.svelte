<script lang="ts">
  import { ArrowDown, ListChecks, MapPin, Scale, Store } from 'lucide-svelte'
  import BrandMark from './lib/components/BrandMark.svelte'
  import FeatureCard from './lib/components/FeatureCard.svelte'
</script>

<svelte:head>
  <meta name="description" content="MareaMarket: compara precios de productos del mar de comerciantes locales en Manta, Ecuador. Del mar a tu mesa, al mejor precio." />
</svelte:head>

<a class="skip-link" href="#contenido">Saltar al contenido</a>

<div class="page-shell">
  <header class="site-header">
    <a class="brand" href="#contenido" aria-label="MareaMarket, inicio">
      <BrandMark />
      <span>Marea<span class="brand-accent">Market</span></span>
    </a>
    <span class="location"><MapPin size={16} aria-hidden="true" /> Manta, Ecuador</span>
  </header>

  <main id="contenido">
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <span class="eyebrow"><span class="status-dot"></span> UNA NUEVA MAREA ESTÁ LLEGANDO</span>
        <h1 id="hero-title">Del mar a tu mesa,<br /><span>al mejor precio.</span></h1>
        <p class="hero-description">Los sabores de nuestra costa, con más opciones para tu bolsillo. Pronto podrás comparar productos del mar de comerciantes locales y planificar tus compras en Manta.</p>
        <a class="primary-link" href="#propuesta">Conoce MareaMarket <ArrowDown size={18} aria-hidden="true" /></a>
        <p class="hero-note">Hecho para quienes compran y venden en nuestra ciudad.</p>
      </div>

      <div class="sea-art" aria-hidden="true">
        <div class="sun"></div>
        <svg viewBox="0 0 440 420" fill="none">
          <path d="M0 235C80 165 140 290 225 225S365 190 440 230V420H0Z" fill="currentColor" opacity=".12" />
          <path d="M0 285C80 215 140 340 225 275S365 240 440 280V420H0Z" fill="currentColor" opacity=".23" />
          <path d="M0 335C80 265 140 390 225 325S365 290 440 330V420H0Z" fill="currentColor" opacity=".45" />
          <path d="M126 166C170 115 237 117 284 166C237 215 170 217 126 166Z" stroke="currentColor" stroke-width="6" stroke-linejoin="round" />
          <path d="M284 166L319 134V198L284 166Z" stroke="currentColor" stroke-width="6" stroke-linejoin="round" />
          <circle cx="165" cy="161" r="5" fill="currentColor" />
          <path d="M213 129L231 108L243 138M206 204L227 222L241 195" stroke="currentColor" stroke-width="5" stroke-linejoin="round" />
        </svg>
        <span class="sea-caption">NUESTRA COSTA. NUESTRO MERCADO.</span>
      </div>
    </section>

    <section class="proposal" id="propuesta" aria-labelledby="proposal-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">COMPRAR MEJOR EMPIEZA AQUÍ</p>
          <h2 id="proposal-title">Más claridad en cada compra.</h2>
        </div>
        <span class="stage-badge">En preparación</span>
      </div>
      <div class="feature-grid">
        <FeatureCard title="Compara precios" description="Encuentra las ofertas de comerciantes locales y compara precios en dólares por libra.">
          <Scale size={24} strokeWidth={1.7} aria-hidden="true" />
        </FeatureCard>
        <FeatureCard title="Planifica y ahorra" description="Prepara tu lista con cantidades y descubre el costo total y el ahorro de tu compra.">
          <ListChecks size={24} strokeWidth={1.7} aria-hidden="true" />
        </FeatureCard>
        <FeatureCard title="Conecta con lo local" description="Los comerciantes podrán publicar sus precios y mantener su disponibilidad al día.">
          <Store size={24} strokeWidth={1.7} aria-hidden="true" />
        </FeatureCard>
      </div>
      <p class="availability-note">Estamos preparando la plataforma. Aún no hay catálogo ni precios publicados.</p>
    </section>
  </main>

  <footer class="site-footer">
    <span>MareaMarket · Del mar a tu mesa, al mejor precio.</span>
    <span>Manta, Ecuador <span aria-hidden="true">↗</span></span>
  </footer>
</div>
