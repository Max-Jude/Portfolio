// Receives contact-form submissions, checks Cloudflare Turnstile, then stores the message.
// Storing it fires your existing email alert (the notify-message database webhook).
// Secrets: TURNSTILE_SECRET_KEY (required)  ·  ALLOWED_ORIGINS (optional, comma-separated, e.g. https://yoursite.com)
// Keep "Verify JWT" ON for this one (the website calls it with the public anon key).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_PER_EMAIL_PER_HOUR = 3
const MAX_TOTAL_PER_HOUR = 40

function corsHeaders(req: Request) {
  const allowed = (Deno.env.get('ALLOWED_ORIGINS') || '').split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean)
  const origin = req.headers.get('origin') || ''
  const allow = allowed.length === 0 ? '*' : allowed.includes(origin) ? origin : allowed[0]
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req)
  const reply = (body: Record<string, unknown>, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (req.method !== 'POST') return reply({ ok: false, error: 'Method not allowed' }, 405)

  try {
    const b = await req.json().catch(() => null)
    if (!b || typeof b !== 'object') return reply({ ok: false, error: 'Invalid request.' })

    // Honeypot: pretend it worked
    if (b.website) return reply({ ok: true })

    const name = String(b.name || '').trim().slice(0, 100)
    const email = String(b.email || '').trim().slice(0, 200)
    const subject = String(b.subject || '').trim().slice(0, 150) || 'Portfolio enquiry'
    const message = String(b.message || '').trim().slice(0, 5000)
    if (!name) return reply({ ok: false, error: 'Please enter your name.' })
    if (!EMAIL_RE.test(email)) return reply({ ok: false, error: 'That email address does not look right.' })
    if (message.length < 10) return reply({ ok: false, error: 'Please write a message of at least 10 characters.' })

    const secret = Deno.env.get('TURNSTILE_SECRET_KEY')
    if (!secret) {
      console.error('TURNSTILE_SECRET_KEY is not set')
      return reply({ ok: false, error: 'The contact form is not fully set up yet.' }, 500)
    }
    const token = String(b.token || '')
    if (!token) return reply({ ok: false, error: 'Please complete the security check.' })

    const verify = new URLSearchParams({ secret, response: token })
    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim()
    if (ip) verify.set('remoteip', ip)
    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: verify })
    const result = await check.json().catch(() => ({}))
    if (!result.success) {
      console.warn('Turnstile rejected', result['error-codes'])
      return reply({ ok: false, error: 'The security check failed. Please try again.' })
    }

    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const since = new Date(Date.now() - 3600_000).toISOString()
    const [perEmail, total] = await Promise.all([
      sb.from('contact_messages').select('id', { count: 'exact', head: true }).eq('email', email).gte('created_at', since),
      sb.from('contact_messages').select('id', { count: 'exact', head: true }).gte('created_at', since),
    ])
    if ((perEmail.count || 0) >= MAX_PER_EMAIL_PER_HOUR || (total.count || 0) >= MAX_TOTAL_PER_HOUR) {
      return reply({ ok: false, error: 'Too many messages right now. Please try again later.' })
    }

    const { error } = await sb.from('contact_messages').insert([{ name, email, subject, message }])
    if (error) {
      console.error('Insert failed', error)
      return reply({ ok: false, error: 'Your message could not be sent.' }, 500)
    }
    return reply({ ok: true })
  } catch (e) {
    console.error(e)
    return reply({ ok: false, error: 'Something went wrong.' }, 500)
  }
})
