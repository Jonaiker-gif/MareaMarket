# MareaMarket

**Del mar a tu mesa, al mejor precio.**

Aplicación web para comparar precios de productos del mar de comerciantes locales en Manta, Ecuador, preparar listas de compras y descubrir la alternativa más económica.

## Estado: etapa 2, base de datos y conexión

Incluye una pantalla pública en español, diseño responsive, iconos Lucide, componentes reutilizables y un cliente de Supabase configurado mediante variables de entorno. El punto de entrada inicializa el cliente público sin consultar ni modificar tablas. La pantalla también funciona sin credenciales.

La base de datos está creada exclusivamente en **mareamarket** (referencia `vtolulgzwnozoqacyuxp`). Incluye 8 productos, 4 comerciantes ficticios y 32 ofertas con disponibilidad y precios variados. **Todos tienen `is_demo=true`: NO son precios reales de Manta.** Los comerciantes también llevan `[DEMO]` en el nombre y tienen `user_id=NULL`.

La interfaz todavía es una pantalla informativa: el catálogo, las listas y el panel de autenticación se desarrollarán en etapas posteriores. No se modificó TradeVisionAI ni ningún otro proyecto.

## Stack

Svelte 5 · Vite · TypeScript · Supabase · Lucide · CSS. Repositorio Git local preparado para GitHub y configuración de compilación para Vercel.

## Inicio local

Requisitos: Node.js 24 LTS, npm y Git.

```sh
npm ci
npm run dev
```

Abre la URL que indique Vite. Si tu instalación no tiene `.env.local`, copia la plantilla con `Copy-Item .env.example .env.local` en PowerShell (o `cp .env.example .env.local` en una shell compatible) y completa las variables. No sobrescribas una configuración existente.

## Supabase y secretos

La conexión autorizada se configura en `.env.local`, excluido de Git. En una instalación nueva, completa estas variables con los valores públicos del proyecto autorizado:

```dotenv
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_TU_CLAVE_PUBLICA
```

Reinicia Vite después de cambiar las variables. Usa exclusivamente la clave pública moderna (`sb_publishable_`). Vite expone el prefijo predeterminado `VITE_`; sus valores son visibles en el navegador: **nunca** colocar claves secretas ni `service_role`.

`getSupabaseClient()` en `src/lib/supabase/client.ts` utiliza `@supabase/supabase-js` e `import.meta.env` para crear un único cliente cuando están presentes ambas variables. `src/main.ts` lo invoca al arrancar. Devuelve `null` si faltan; rechaza claves con otro prefijo o URL sin HTTPS. La validación del prefijo no sustituye la revisión de variables antes de compilar: Vite puede incluir en el bundle cualquier variable pública utilizada.

Las tablas `products`, `merchants` y `offers` tienen RLS y permisos explícitos para la Data API. La lectura es pública. Las sesiones autenticadas no anónimas solo pueden insertar, actualizar o eliminar sus propias ofertas mediante `merchants.user_id = auth.uid()`. Las actualizaciones admiten únicamente `price_per_lb` y `available`; el propietario y el producto no se pueden cambiar. Un trigger mantiene `updated_at`.

Los productos y comerciantes se administran desde Supabase. Para incorporar un comerciante real, un administrador debe vincular su fila con un usuario de Auth; no existe autorregistro de comerciantes en esta etapa. Las filas demo sin `user_id` quedan fuera de las políticas de escritura del navegador.

`offers` está incluida en la publicación `supabase_realtime`. No se habilitó Realtime para otras tablas. Las migraciones en `supabase/migrations/` ya fueron aplicadas mediante MCP y sus versiones coinciden con el historial remoto; no volver a ejecutarlas contra este mismo proyecto.

Referencia: [inicialización del cliente](https://supabase.com/docs/reference/javascript/initializing) y [claves públicas de Supabase](https://supabase.com/docs/guides/api/api-keys).

## Estructura

```text
src/
  App.svelte                 Pantalla inicial
  app.css                    Estilos globales responsive
  main.ts                    Punto de entrada
  vite-env.d.ts              Tipos de variables de entorno
  lib/
    components/              BrandMark y FeatureCard
    supabase/client.ts       Cliente público diferido
    supabase/database.types.ts Tipos generados desde Supabase
  features/
    catalog/                 Reservado para catálogo y comparación
    shopping-list/           Reservado para lista, total y ahorro
    merchants/               Reservado para el panel autenticado
public/favicon.svg           Identidad visual
AGENTS.md                    Contexto y reglas para futuras etapas
vercel.json                  Compilación de Vite para Vercel
supabase/migrations/         Esquema, RLS, seed demo y Realtime
supabase/tests/security.sql  Verificaciones SQL de solo lectura
scripts/verify-supabase.mjs  Verificación Data API y suscripción Realtime
```

## Verificación

```sh
npm run check
npm run build
npm run verify:supabase
npm run preview
```

`check` ejecuta Svelte Check y TypeScript; `build` genera `dist/`. El archivo `package-lock.json` permite instalaciones reproducibles. `node_modules/`, `dist/`, `.vercel/` y los archivos de entorno privados están excluidos de Git.

`verify:supabase` requiere `.env.local` y red. Comprueba la lectura pública, las marcas de demostración, las relaciones y una suscripción a Realtime para `offers`, sin modificar datos. `supabase/tests/security.sql` inspecciona permisos y políticas en modo de solo lectura. La herramienta rechazó una prueba transaccional de escritura; no se ejecutó una prueba integral con dos sesiones reales de comerciantes.

## GitHub y Vercel

Aplicación pública: **[mareamarket.vercel.app](https://mareamarket.vercel.app)**.

Repositorio público: [Jonaiker-gif/MareaMarket](https://github.com/Jonaiker-gif/MareaMarket), rama `main`. GitHub Actions ejecuta instalación reproducible, check y build en cada push/PR. Vercel está conectado al repositorio y tiene configuradas `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` para Production y Preview. La compilación usa `npm run build` y el directorio `dist` (incluidos en `vercel.json`). Nunca subir `.env.local` a GitHub.

**MareaMarket fue enviado y aceptado en [Builder Day Manta](https://supabase.com/builderday/city/manta).** El portal confirmó los cinco controles: aplicación accesible, repositorio propio y nuevo, captura y video, fair-play y aparición en el ranking. El código y el sitio desplegado pueden seguir mejorándose; el portal conserva la vista previa capturada al enviar.

## Reglas del MVP

- Español, dólares estadounidenses y precios por libra.
- Consumidores con acceso público; comerciantes autenticados.
- Ningún dato ficticio se presenta como precio real de Manta.
- Escrituras protegidas por RLS y pertenencia del registro.
- Funcionalidad, seguridad y rapidez, sin frameworks adicionales innecesarios.

Consulta `AGENTS.md` antes de continuar con la siguiente etapa.
