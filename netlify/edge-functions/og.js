// Link previews for LinkedIn, WhatsApp, X, Slack, Telegram...: these crawlers don't run JavaScript,
// so they get a small HTML page with the right tags. Everyone else passes straight through to the app.
import { BOT_RE, makeQuery, ogHtml } from '../lib/seo.js'

const env = (k) => globalThis.Netlify?.env?.get(k) ?? ''

export default async (request, context) => {
  if (!BOT_RE.test(request.headers.get('user-agent') || '')) return context.next()
  const url = new URL(request.url)
  const base = (env('SITE_URL') || url.origin).replace(/\/+$/, '')
  const query = makeQuery(env('SUPABASE_URL') || env('VITE_SUPABASE_URL'), env('SUPABASE_ANON_KEY') || env('VITE_SUPABASE_ANON_KEY'))
  const html = await ogHtml(base, url.pathname, query)
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } })
}

export const config = { path: ['/', '/journey', '/journey/*', '/projects/*'] }
