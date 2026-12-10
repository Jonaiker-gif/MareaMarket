import { mount } from 'svelte'
import './app.css'
import App from './App.svelte'
import { getSupabaseClient } from './lib/supabase/client'

// Inicializa el cliente público sin consultar ni modificar tablas.
getSupabaseClient()

const app = mount(App, {
  target: document.getElementById('app')!,
})

export default app
