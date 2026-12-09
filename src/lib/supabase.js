import { createClient } from '@supabase/supabase-js'

// Tolerate common copy/paste mistakes in .env: surrounding quotes/spaces, a trailing
// slash, or a pasted API path such as /rest/v1/. Only the origin is kept.
function cleanUrl(raw) {
  if (!raw) return ''
  const v = String(raw).trim().replace(/^['"]+|['"]+$/g, '').trim()
  try {
    const u = new URL(v)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return ''
    if (u.pathname.replace(/\/+$/, '') !== '') {
      console.warn(`VITE_SUPABASE_URL should be just "${u.origin}" (no path). The extra path was ignored.`)
    }
    return u.origin
  } catch {
    return ''
  }
}
const cleanKey = (raw) => String(raw || '').trim().replace(/^['"]+|['"]+$/g, '').trim()

const url = cleanUrl(import.meta.env.VITE_SUPABASE_URL)
const key = cleanKey(import.meta.env.VITE_SUPABASE_ANON_KEY)

// Treat the .env.example placeholders as "not configured"
export const isSupabaseConfigured = Boolean(
  url &&
    key &&
    !url.includes('your-project') &&
    !key.includes('your-anon-key') &&
    url !== 'https://placeholder.supabase.co' &&
    key !== 'placeholder-key'
)

if (!isSupabaseConfigured) {
  console.warn(
    'Supabase is not configured. The site runs with sample content. Set VITE_SUPABASE_URL (like https://xxxx.supabase.co) and VITE_SUPABASE_ANON_KEY in .env, then restart the dev server.'
  )
}

export const MEDIA_BUCKET = 'portfolio-media'

export const supabase = createClient(
  isSupabaseConfigured ? url : 'https://placeholder.supabase.co',
  isSupabaseConfigured ? key : 'placeholder-key'
)
