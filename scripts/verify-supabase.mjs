import assert from 'node:assert/strict'
import { createClient } from '@supabase/supabase-js'

// Solo lectura y suscripción: no crea usuarios ni modifica registros.
const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
assert.equal(new URL(url).hostname, 'vtolulgzwnozoqacyuxp.supabase.co', 'Proyecto incorrecto: se requiere MareaMarket')
assert.ok(key?.startsWith('sb_publishable_'), 'Falta la clave pública de Supabase')

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})

try {
  for (const [table, expected] of [['products', 8], ['merchants', 4], ['offers', 32]]) {
    const { data, error, count } = await supabase.from(table).select('*', { count: 'exact' })
    if (error) throw new Error(`${table}: ${error.message}`)
    assert.equal(count, expected, `Cantidad inesperada en ${table}`)
    assert.ok(data.every((row) => row.is_demo), `${table}: registros sin marca de demostración`)
    if (table === 'merchants') assert.ok(data.every((row) => row.user_id === null))
    console.log(`Data API pública: ${table}, ${count} registros de demostración.`)
  }

  const { error } = await supabase.from('offers').select('id, products(name), merchants(name)').limit(1)
  if (error) throw new Error(`Relaciones de ofertas: ${error.message}`)
  console.log('Relaciones products/merchants verificadas mediante Data API.')

  const channel = supabase.channel('marea-verificacion')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'offers' }, () => {})
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Realtime: tiempo de espera agotado')), 15000)
      channel.subscribe((status, error) => {
        if (status === 'SUBSCRIBED') { clearTimeout(timer); resolve() }
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          clearTimeout(timer)
          reject(new Error(`Realtime: ${status}${error ? ` (${error.message})` : ''}`))
        }
      })
    })
    console.log('Realtime: suscripción pública a offers confirmada. No se generaron cambios de prueba.')
  } finally {
    await supabase.removeChannel(channel)
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  supabase.realtime.disconnect()
}
