import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

let client: SupabaseClient<Database> | null = null

/** Cliente único y diferido. Sin variables configuradas, la pantalla pública sigue disponible. */
export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (client) return client

  const url = import.meta.env.VITE_SUPABASE_URL?.trim()
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

  if (!url || !publishableKey) return null

  // Solo se admiten claves públicas modernas; nunca claves secretas ni service_role.
  if (!publishableKey.startsWith('sb_publishable_')) {
    throw new Error('Supabase requiere una clave pública sb_publishable_. Revisa las variables de entorno.')
  }

  const parsedUrl = new URL(url)
  if (parsedUrl.protocol !== 'https:') {
    throw new Error('VITE_SUPABASE_URL debe utilizar HTTPS.')
  }
  if (parsedUrl.hostname !== 'vtolulgzwnozoqacyuxp.supabase.co') {
    throw new Error('La conexión debe apuntar al proyecto mareamarket autorizado.')
  }

  client = createClient<Database>(url, publishableKey)
  return client
}
