// Shared helpers for the serverless functions in /api (Vercel). Files starting with "_" are not routes.
const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || ''

export const configured = Boolean(SUPABASE_URL && SUPABASE_KEY)

/** Read rows through the public REST API with the anon key, so Row Level Security still applies. */
export async function query(table, params) {
  if (!configured) return []
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${new URLSearchParams(params)}`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
    })
    return r.ok ? await r.json() : []
  } catch {
    return []
  }
}

export function origin(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, '')
  const host = req.headers['x-forwarded-host'] || req.headers.host || ''
  return `https://${host}`
}

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

export const absolute = (url, base) => {
  if (!url) return ''
  try { return new URL(url, base).href } catch { return '' }
}

export const clip = (s = '', n = 200) => {
  const t = String(s).replace(/\s+/g, ' ').trim()
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t
}
