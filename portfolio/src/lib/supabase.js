import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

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
    'Supabase is not configured. The site runs with sample content. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env'
  )
}

export const MEDIA_BUCKET = 'portfolio-media'

export const supabase = createClient(
  isSupabaseConfigured ? url : 'https://placeholder.supabase.co',
  isSupabaseConfigured ? key : 'placeholder-key'
)
