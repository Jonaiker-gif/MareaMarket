# MareaMarket

**Del mar a tu mesa, al mejor precio.**

Catálogo y comparador público de productos del mar para Manta, Ecuador. Svelte 5, Vite, TypeScript estricto, Supabase, Lucide y CSS responsive. Node.js 24 y npm.

- Aplicación: **[mareamarket.vercel.app](https://mareamarket.vercel.app)**.
- GitHub público: [Jonaiker-gif/MareaMarket](https://github.com/Jonaiker-gif/MareaMarket), rama `main`.
- Único proyecto Supabase autorizado: **mareamarket**, referencia `vtolulgzwnozoqacyuxp`.

## Estado: etapa 3

Catálogo conectado a las tablas reales `products`, `merchants` y `offers` mediante `getSupabaseClient()`, tipado con el esquema generado de Supabase. Incluye:

- Tarjetas con nombre, categoría, descripción, imagen HTTPS o ilustración Lucide, menor precio disponible en USD/lb y número de comerciantes.
- Búsqueda instantánea sin distinción de mayúsculas ni tildes, categorías dinámicas, filtro de disponibilidad y orden por nombre o menor precio disponible.
- Comparador con comerciante, mercado, ubicación, disponibilidad y fecha de actualización en hora de Manta. Las ofertas disponibles se ordenan por precio y las agotadas quedan al final. Se destacan todos los empates del mejor precio.
- Diferencia por libra: `mayor precio disponible - menor precio disponible`. Porcentaje: `diferencia / mayor precio disponible × 100`. Se calculan en centavos y excluyen agotados. Sin disponibilidad se muestra un estado explícito; con un solo precio o empate la diferencia es cero.
- Realtime para INSERT, UPDATE y DELETE de offers, con indicador basado en el estado real del canal, recuperación de datos y limpieza al desmontar.
- Estados de carga, error con reintento, datos anteriores sin conexión y resultados vacíos. Interfaz en español, responsive y comparador con dialog nativo accesible.

**Datos de demostración:** los 8 productos, 4 comerciantes ficticios y 32 ofertas iniciales tienen `is_demo=true`. No son precios reales de Manta. Los comerciantes llevan `[DEMO]` en el nombre y `user_id=NULL`. El aviso es visible tanto en catálogo como en comparador; los datos siempre provienen de Supabase.

La lista de compras, autenticación y panel de comerciantes quedan para etapas posteriores. Esta etapa no modifica la base de datos, las migraciones, TradeVisionAI ni la ficha del evento.

## Inicio local

```sh
npm ci
npm run dev
```

Si no existe `.env.local`, copia `.env.example` con `Copy-Item .env.example .env.local` en PowerShell y configura:

```dotenv
VITE_SUPABASE_URL=https://vtolulgzwnozoqacyuxp.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_TU_CLAVE_PUBLICA
```

No sobrescribas una configuración existente. Reinicia Vite si cambias variables. `.env.local` está excluido de Git. Todo valor `VITE_` es visible en el navegador: nunca colocar claves secretas ni `service_role`.

El catálogo inicializa el cliente al montar y maneja errores de configuración. `getSupabaseClient()` reutiliza una instancia, devuelve `null` si faltan variables y rechaza claves sin prefijo público, URL sin HTTPS y hosts distintos de mareamarket. La validación no sustituye la revisión de variables antes de compilar.

## Arquitectura

```text
src/
  App.svelte                       Encabezado comercial y catálogo
  app.css                          Estilos responsive y estados
  main.ts                          Punto de entrada
  vite-env.d.ts                    Variables VITE_ tipadas
  lib/
    components/                    BrandMark y FeatureCard
    supabase/client.ts             Cliente único tipado
    supabase/database.types.ts     Tipos generados del esquema real
  features/
    catalog/
      Catalog.svelte               Carga, estados, filtros y selección
      ProductCard.svelte           Tarjeta reutilizable
      ProductVisual.svelte         Imagen o ilustración alternativa
      PriceComparator.svelte       Comparación por producto
      model.ts                     Búsqueda, orden y cálculos
      service.ts                   Lecturas y ciclo de Realtime
      types.ts                     Tipos derivados de Database
    shopping-list/                 Reservado para lista de compras
    merchants/                     Reservado para panel autenticado
supabase/migrations/               Migraciones YA aplicadas por MCP
supabase/tests/security.sql        Verificaciones SQL de solo lectura
scripts/test-catalog.mjs           Pruebas de lógica y sincronización
scripts/verify-supabase.mjs        Lectura real de Data API y suscripción
.github/workflows/ci.yml           Check, pruebas y build
vercel.json                       Configuración de compilación
```

`CatalogProduct` y sus ofertas pueden reutilizarse para la futura lista de compras. La selección guarda el identificador y deriva los datos vigentes para no dejar precios obsoletos en un comparador abierto.

## Sincronización y recuperación

Un canal por montaje escucha todos los eventos de offers. Agrupa eventos durante 150 ms y reconsulta las tres tablas, sin depender de columnas ausentes en DELETE. Reconsulta después de suscribirse, al recuperar red y al volver a una pestaña visible. Tras fallos reintenta el canal cada 5 segundos; si el canal o una consulta falla, recupera datos cada 30 segundos en primer plano. Las lecturas tienen un límite de 15 segundos.

Al desmontar cancela lecturas y elimina canal, temporizadores y listeners. Conserva los últimos datos ante errores con avisos visibles. “En vivo” depende de SUBSCRIBED y no se muestra durante desconexiones conocidas o consultas fallidas.

## Base de datos y seguridad

Las tablas products, merchants y offers tienen RLS y permisos explícitos para Data API. Lectura pública para anon/authenticated. Las sesiones autenticadas no anónimas solo pueden insertar, actualizar o eliminar sus propias ofertas mediante `merchants.user_id = auth.uid()`, con USING y WITH CHECK. Solo pueden actualizar `price_per_lb` y `available`; un trigger mantiene `updated_at`.

Productos y comerciantes se administran en Supabase. Un administrador debe vincular un comerciante real con Auth; no hay autorregistro en esta etapa. Las filas demo sin user_id no pueden gestionarse desde el navegador. `offers` es la única tabla añadida a la publicación `supabase_realtime`.

Las dos migraciones locales ya están aplicadas y alineadas con el historial remoto. **No volver a aplicarlas** al mismo proyecto.

## Verificación

```sh
npm run check
npm run test:catalog
npm run build
npm run verify:supabase
npm run preview
```

`test:catalog` usa Node.js 24, sin dependencias adicionales. Prueba búsqueda, filtros, orden, centavos, empates, agotados, ausencia de ofertas y eventos Realtime simulados, fallos, recuperación y limpieza. Sus fixtures nunca se usan como datos de la aplicación.

`verify:supabase` requiere `.env.local` y red. Verifica la lectura pública de los 8 productos, 4 comerciantes y 32 ofertas, las marcas de demostración, relaciones y una suscripción Realtime, sin escrituras.

En navegador se comprobaron búsqueda CAMARON, categoría Molusco, orden, disponibilidad, vacío, limpieza de filtros y comparador en escritorio y móvil de 390 px, sin desbordamiento horizontal ni errores de consola. En camarón se comprobó que la oferta agotada más barata queda fuera del mejor precio y del ahorro. No se provocaron cambios INSERT/UPDATE/DELETE en la base de datos; esos eventos se probaron con un cliente simulado.

Las verificaciones de RLS de la etapa 2 inspeccionaron permisos y políticas en modo de solo lectura. Una prueba transaccional de escritura fue rechazada por la herramienta, por lo que no se afirma haber probado escrituras con dos sesiones reales.

## Publicación y límites

GitHub Actions ejecuta `npm ci`, check, pruebas de catálogo y build en cada push/PR. Vercel está conectado a main y tiene las dos variables públicas configuradas para Production y Preview; compila con `npm run build` y publica `dist/`. No se versionan `.env.local`, `dist`, node_modules ni archivos temporales de Supabase.

MareaMarket ya fue aceptado en [Builder Day Manta](https://supabase.com/builderday/city/manta). La ficha del evento permanece intacta; el repositorio y el sitio pueden seguir mejorándose.

Límites del MVP: el catálogo actual cabe en una lectura de la Data API; habrá que paginar para conjuntos grandes. Las imágenes vacías usan ilustraciones. Solo offers tiene Realtime; los cambios de productos/comerciantes se recuperan al actualizar, volver a la pestaña o recibir eventos de ofertas. La lista de compras y el panel quedan pendientes.

Consulta AGENTS.md antes de continuar otra etapa.
