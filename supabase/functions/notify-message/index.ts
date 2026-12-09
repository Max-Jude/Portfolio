// Emails you when someone uses the contact form. Triggered by a Database Webhook.
// Secrets: RESEND_API_KEY, AUTOMATION_SECRET, NOTIFY_EMAIL (optional; defaults to profile email)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async (req) => {
  const secret = Deno.env.get('AUTOMATION_SECRET')
  if (!secret || req.headers.get('x-automation-secret') !== secret) return new Response('Unauthorized', { status: 401 })
  try {
    const payload = await req.json()
    const m = payload.record
    if (payload.type !== 'INSERT' || !m) return new Response('ignored')

    let to = Deno.env.get('NOTIFY_EMAIL')
    if (!to) {
      const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
      to = (await sb.from('profile').select('email').limit(1).maybeSingle()).data?.email
    }
    if (!to) return new Response('No recipient configured', { status: 500 })

    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: Deno.env.get('FROM_EMAIL') || 'Portfolio <onboarding@resend.dev>',
        to: [to],
        reply_to: m.email,
        subject: `New message from ${m.name}${m.subject ? `: ${m.subject}` : ''}`,
        text: `${m.message}\n\n—\nFrom: ${m.name} <${m.email}>\nReply directly to this email to answer.`,
      }),
    })
    if (!r.ok) {
      console.error('Resend error', r.status, await r.text())
      return new Response('Email failed', { status: 502 })
    }
    return new Response('sent')
  } catch (e) {
    console.error(e)
    return new Response('Error', { status: 500 })
  }
})
