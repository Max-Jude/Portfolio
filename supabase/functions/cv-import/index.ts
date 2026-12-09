// Reads a CV (PDF) with Claude and returns structured data for the admin to review.
// Secrets: ANTHROPIC_API_KEY (required), ANTHROPIC_MODEL (optional)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const SYSTEM = `You extract structured data from a CV/resume. Reply with ONLY one JSON object, no markdown.
Never invent facts: use null (or []) when something is not in the CV. Dates are "YYYY-MM" (or null).
Schema:
{"name":string|null,"title":string|null,"email":string|null,"location":string|null,
 "linkedin_url":string|null,"github_url":string|null,"website_url":string|null,
 "introduction":string|null,   // 1-2 sentence professional summary for a website hero
 "about":string|null,          // 2-3 short paragraphs, first person, based only on the CV
 "skills":[{"name":string,"category":"frontend"|"backend"|"languages"|"frameworks"|"database"|"cloud"|"tools"|"design"|"other"}],
 "experience":[{"type":"work"|"education","title":string,"organization":string,"location":string|null,
   "start_date":string|null,"end_date":string|null,"is_current":boolean,
   "description":string|null,"highlights":string[]}]}`

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    // Only the signed-in admin may call this
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!)
    const { data } = await sb.auth.getUser(token)
    if (!data?.user) return json({ error: 'Please sign in as admin.' }, 401)

    const key = Deno.env.get('ANTHROPIC_API_KEY')
    if (!key) return json({ error: 'ANTHROPIC_API_KEY is not set on the server.' }, 500)

    const { pdf } = await req.json()
    if (typeof pdf !== 'string' || pdf.length < 100) return json({ error: 'No PDF received.' }, 400)
    if (pdf.length > 9_000_000) return json({ error: 'PDF is too large (max about 6 MB).' }, 413)

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: Deno.env.get('ANTHROPIC_MODEL') || 'claude-sonnet-5-5',
        max_tokens: 4000,
        system: SYSTEM,
        messages: [{
          role: 'user',
          content: [
            { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdf } },
            { type: 'text', text: 'Extract the CV data as JSON.' },
          ],
        }],
      }),
    })
    if (!res.ok) {
      console.error('Anthropic error', res.status, await res.text())
      return json({ error: res.status === 401 ? 'The Anthropic API key is invalid.' : `The AI service returned an error (${res.status}).` }, 502)
    }
    const out = await res.json()
    const text: string = (out.content || []).map((b: { text?: string }) => b.text || '').join('')
    const parsed = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
    return json({ data: parsed })
  } catch (e) {
    console.error(e)
    return json({ error: 'Could not read that CV. Try a text-based PDF (not a scan).' }, 500)
  }
})
