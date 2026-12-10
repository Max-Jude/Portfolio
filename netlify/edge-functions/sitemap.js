import { makeQuery, sitemapXml } from '../lib/seo.js'

const env = (k) => globalThis.Netlify?.env?.get(k) ?? ''

export default async (request) => {
  const base = (env('SITE_URL') || new URL(request.url).origin).replace(/\/+$/, '')
  const query = makeQuery(env('SUPABASE_URL') || env('VITE_SUPABASE_URL'), env('SUPABASE_ANON_KEY') || env('VITE_SUPABASE_ANON_KEY'))
  const body = await sitemapXml(base, query)
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } })
}

export const config = { path: '/sitemap.xml' }
