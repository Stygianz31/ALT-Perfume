import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export let supabase: SupabaseClient

// Bootstrap before mounting any providers. Never fall back to another store.
export function initializeSupabase() {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return false
  try {
    supabase = createClient(url, key, {
      global: {
        fetch: (input, init) => {
          const timeout = AbortSignal.timeout(25000)
          return fetch(input, {
            ...init,
            signal: init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
          })
        },
      },
    })
    return true
  } catch {
    return false
  }
}
