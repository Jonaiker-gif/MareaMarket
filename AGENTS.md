# MareaMarket

Plataforma para Manta, Ecuador, que permitirá comparar precios de productos del mar publicados por comerciantes locales, preparar listas de compras y encontrar la alternativa más económica.

Eslogan: **Del mar a tu mesa, al mejor precio.**

## Etapa actual: lista de compras inteligente (etapa 4)

El catálogo y comparador de la etapa 3 están completados. El único proyecto autorizado es **mareamarket**, referencia **vtolulgzwnozoqacyuxp**. La etapa 4 añade lista persistente con cantidades y comparación de compra completa reutilizando los datos y el único canal del catálogo. No modificar Supabase ni migraciones, TradeVisionAI, autenticación, pagos, pedidos, panel de comerciantes ni la ficha de Builder Day.

El usuario también autorizó crear un repositorio público en GitHub y desplegar en Vercel. Mantener .env.local fuera de Git y configurar solo las dos variables públicas en Vercel.

Repositorio publicado: https://github.com/Jonaiker-gif/MareaMarket (main). Producción en Vercel: https://mareamarket.vercel.app. Ambos entornos Production/Preview tienen las variables VITE_ públicas del proyecto correcto.

El usuario autorizó enviar la versión actual a Builder Day Manta. La entrega fue aceptada y el portal confirmó sus cinco controles y la aparición en el ranking. Se puede continuar mejorando el repositorio y el sitio desplegado; no borrar ni volver a enviar la ficha sin petición explícita, porque se perderían los votos.

## Stack y organización

- Svelte 5 con runas y snippets, Vite y TypeScript estricto.
- Supabase Database y Realtime configurados; Auth aporta auth.users y la identidad para las políticas. La interfaz de autenticación queda pendiente.
- Lucide (`lucide-svelte`) para iconos y CSS moderno responsive sin frameworks adicionales.
- Git/GitHub para control de versiones y Vercel para despliegue.
- `src/lib/components/`: componentes compartidos.
- `src/lib/supabase/client.ts`: único punto de creación del cliente público.
- `.env.local`: conexión pública autorizada; el catálogo inicializa getSupabaseClient() al montar y maneja sus errores de configuración.
- `src/lib/supabase/database.types.ts`: tipos generados por MCP desde el esquema real.
- `supabase/migrations/`: migraciones aplicadas por MCP, con versiones alineadas con el historial remoto. No volver a aplicarlas al mismo proyecto.
- `supabase/tests/security.sql`: verificaciones de permisos y políticas de solo lectura.
- `scripts/verify-supabase.mjs`: lectura real de la Data API y suscripción a Realtime sin escrituras.
- `src/features/catalog/`: catálogo implementado, con Catalog.svelte, ProductCard, ProductVisual, PriceComparator, model.ts, service.ts y types.ts.
- `src/features/shopping-list/`: model.ts (cálculos), storage.ts (validación/persistencia), state.svelte.ts (estado compartido), ShoppingList, QuantityInput y AddToListButton.
- `src/features/merchants/`: reservado para una etapa posterior.

## Lista de compras

- Guardar solo productId y quantity en localStorage (mareamarket.shopping-list.v1). Validar UUID, cantidades finitas, duplicados y estructura; nunca persistir precios ni comerciantes.
- Límites del MVP: 100 productos, de 0,001 a 1.000 lb y hasta 3 decimales. Cantidades inválidas no se guardan y suspenden el resumen hasta corregirlas.
- Reutilizar CatalogProduct reactivo y el único canal existente. No crear otra suscripción o consulta periódica para la lista.
- Multiplicar centavos por milésimas con enteros/BigInt, redondear cada subtotal a centavos y luego sumar. Ahorro = mayor costo comparable menos mínimo; porcentaje respecto al mayor. Excluir agotados.
- Si falta cualquier producto/oferta, min/max/ahorro completos son null. Mostrar compra incompleta; el subtotal disponible nunca se etiqueta como total completo.
- Agrupar mínimos por comerciante. La alternativa de un establecimiento exige disponibilidad de todos los productos con los mismos pesos.
- Avisar de precios desactualizados en la lista y comparador cuando falle la sincronización. El ahorro excluye transporte y no crea reservas/pedidos.

## Catálogo y comparación

- Consultar siempre products, merchants y offers mediante el cliente tipado; no sustituir respuestas por fixtures.
- model.ts concentra normalización sin tildes, filtros, orden y cálculos en centavos. El ahorro por libra es mayor menos menor precio disponible, y el porcentaje usa el mayor precio como denominador. Excluir agotados, valores inválidos y ofertas sin comerciante.
- Sin ofertas disponibles, mostrar el estado correspondiente y no inventar precios. Mostrar todos los empates del mejor precio.
- service.ts mantiene un canal por montaje para todos los eventos de offers, agrupa notificaciones y reconsulta el catálogo completo. Al suscribirse/reconectarse y al volver a primer plano, recuperar datos. Conservar la última consulta ante fallos, con indicador real del canal y avisos.
- Al desmontar, cancelar peticiones y limpiar canal, timers y listeners. No añadir suscripciones en efectos que reaccionen a filtros o selección.
- Comparador y lista con dialog nativo, cierre por botón/Escape y datos derivados de las selecciones vigentes; no almacenar copias obsoletas de precios.
- Los image_url vacíos o fallidos usan ilustraciones Lucide; no son fotos verificadas de productos locales.
- La etapa 3 no altera tablas, RLS, migraciones ni la ficha de Builder Day.

## Reglas de producto

- Toda la interfaz en español; moneda USD y precios por libra para el MVP.
- Acceso público para consumidores y autenticado para comerciantes.
- MVP futuro: catálogo, búsqueda y filtros, comparación, lista con cantidades, total y ahorro, panel de precios y disponibilidad.
- Nunca presentar datos de demostración como precios reales de Manta. Identificarlos explícitamente si se autorizan.
- Priorizar funcionalidad, seguridad y rapidez. Componentes reutilizables, accesibilidad y código simple.
- Evitar dependencias innecesarias y sobreingeniería.

## Seguridad

- Vite expone las variables `VITE_` al navegador. La conexión usa `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`: exclusivamente URL pública y clave `sb_publishable_` de Supabase.
- Nunca incluir claves secretas, `service_role`, contraseñas o tokens privados en código, logs, documentación ni Git.
- `.env.local` y demás archivos `.env*` se ignoran; solo versionar `.env.example` con valores vacíos.
- RLS está habilitado en las tres tablas. Lectura pública para anon/authenticated; escritura de ofertas solo para propietarios autenticados no anónimos mediante la relación merchants.user_id = auth.uid(). Mantener políticas USING/WITH CHECK.
- Las actualizaciones de ofertas solo admiten price_per_lb y available; merchant_id, product_id, id, is_demo y updated_at no son editables desde el navegador. La fecha se actualiza mediante trigger.
- Los productos y comerciantes se administran en Supabase. Los comerciantes demo no tienen user_id; ninguna sesión pública puede apropiarse de ellos.
- Los 8 productos, 4 comerciantes y 32 ofertas iniciales tienen is_demo=true. Mostrar siempre una advertencia visible si se presentan sus precios; no son precios reales de Manta.
- La autorización debe aplicarse en la base de datos, no solo en la UI. No confiar en `user_metadata` para otorgar permisos.
- Mantener versiones exactas para Supabase y versionar `package-lock.json`.
- Sin credenciales, `getSupabaseClient()` devuelve `null`; los consumidores deben manejar este estado. No sustituirlo por datos ficticios ni conexiones implícitas.

## Comandos y entrega

- Node.js 24 LTS y npm; `npm ci` para instalar desde el lockfile.
- Desarrollo: `npm run dev`.
- Antes de entregar: `npm run check` y `npm run build`.
- `npm run test:catalog`: pruebas de búsqueda, filtros, comparaciones, empates, estados sin ofertas y Realtime simulado, incluidos fallos y limpieza. Requiere Node 24; sin dependencias adicionales.
- `npm test`: las 6 pruebas de catálogo y 8 de compras; `npm run test:shopping-list` comprueba compras. CI ejecuta ambas suites.
- Con .env.local y acceso de red: `npm run verify:supabase` verifica Data API y suscripción Realtime. No genera cambios para probar eventos.
- Vista previa de producción: `npm run preview`.
- Documentar cambios, comandos, errores y limitaciones. La publicación en GitHub y Vercel fue solicitada; otras publicaciones o cambios de acceso requieren una petición específica.
