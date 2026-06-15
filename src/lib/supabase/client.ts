import { createBrowserClient } from '@supabase/ssr'

let clientInstance: ReturnType<typeof createBrowserClient> | null = null

function isValidUrl(url: string): boolean {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

export function createClient() {
  if (clientInstance) return clientInstance

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

  if (!isValidUrl(url) || !key || key.includes('your-supabase')) {
    // Return a minimal mock that won't crash during prerender
    // Real Supabase connection requires valid env vars
    console.warn('Supabase credentials not configured. Using no-op client.')
    return null as any
  }

  clientInstance = createBrowserClient(url, key)
  return clientInstance
}
