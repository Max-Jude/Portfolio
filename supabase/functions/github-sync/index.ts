// Keeps projects in sync with GitHub: refreshes stars/activity, and imports NEW repos as drafts.
// Called by the admin ("Sync now") or on a schedule (Cron) with the x-automation-secret header.
// Secrets: AUTOMATION_SECRET, GITHUB_TOKEN (optional, raises rate limit)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-automation-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const pretty = (n = '') => n.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).trim()

export function readmeToText(md: string, max = 900): string {
  const t = md
    .replace(/```[\s\S]*?```/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, '') // badges
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // images
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // links -> text
    .replace(/[*_`]{1,3}/g, '')
  const out: string[] = []
  let len = 0
  for (const raw of t.split('\n')) {
    const l = raw.trim()
    if (!l || /^#{1,6}\s/.test(l) || /^[-=_*]{3,}$/.test(l) || l.startsWith('|')) continue
    out.push(l)
    len += l.length
    if (len >= max) break
  }
  return out.join('\n').slice(0, max + 200)
}

export async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

    const secret = Deno.env.get('AUTOMATION_SECRET')
    const isCron = !!secret && req.headers.get('x-automation-secret') === secret
    if (!isCron) {
      const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
      const { data } = await sb.auth.getUser(token)
      if (!data?.user) return json({ error: 'Please sign in as admin.' }, 401)
    }

    const { data: profile } = await sb.from('profile').select('github_url').limit(1).maybeSingle()
    let username: string | null = null
    try { username = new URL(profile?.github_url || '').pathname.split('/').filter(Boolean)[0] || null } catch { /* none */ }
    if (!username) return json({ error: 'Add your GitHub link in Profile first.' }, 400)

    const { data: settingRows } = await sb.from('settings').select('key, value')
    const settings = Object.fromEntries((settingRows || []).map((r: { key: string; value: unknown }) => [r.key, r.value]))
    const autoImport = settings.github_auto_import !== false
    const ignored: number[] = Array.isArray(settings.github_ignored) ? settings.github_ignored : []

    const gh: Record<string, string> = { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-sync' }
    if (Deno.env.get('GITHUB_TOKEN')) gh.Authorization = `Bearer ${Deno.env.get('GITHUB_TOKEN')}`
    const res = await fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=pushed`, { headers: gh })
    if (!res.ok) {
      return json({ error: res.status === 403 ? 'GitHub rate limit reached. Add a GITHUB_TOKEN secret.' : res.status === 404 ? `No GitHub user "${username}".` : `GitHub error ${res.status}` }, 502)
    }
    const repos = (await res.json()).filter((r: { fork: boolean; archived: boolean }) => !r.fork && !r.archived)

    const { data: existing } = await sb.from('projects').select('id, github_repo_id, short_description, github_synced_description, sort_order')
    const byRepo = new Map((existing || []).filter((p: { github_repo_id: number | null }) => p.github_repo_id).map((p: { github_repo_id: number }) => [Number(p.github_repo_id), p]))
    let order = Math.min(0, ...(existing || []).map((p: { sort_order: number | null }) => p.sort_order ?? 0)) - 1
    const now = new Date().toISOString()
    let updated = 0, imported = 0

    for (const r of repos) {
      const p = byRepo.get(r.id) as { id: string; short_description: string | null; github_synced_description: string | null } | undefined
      if (p) {
        const patch: Record<string, unknown> = { github_stars: r.stargazers_count, github_pushed_at: r.pushed_at, github_synced_at: now }
        // Only overwrite the description if you have not customised it
        if (r.description && (!p.short_description || p.short_description === p.github_synced_description)) {
          patch.short_description = r.description
          patch.github_synced_description = r.description
        }
        const { error } = await sb.from('projects').update(patch).eq('id', p.id)
        if (!error) updated++
      } else if (autoImport && imported < 10 && !ignored.includes(r.id)) {
        let about = ''
        try {
          const rd = await fetch(`https://api.github.com/repos/${username}/${r.name}/readme`, { headers: { ...gh, Accept: 'application/vnd.github.raw+json' } })
          if (rd.ok) about = readmeToText(await rd.text())
        } catch { /* README is optional */ }
        const { error } = await sb.from('projects').insert([{
          title: pretty(r.name),
          short_description: r.description || null,
          detailed_description: about || r.description || null,
          category: 'Open Source',
          technologies: [...new Set([r.language, ...(r.topics || []).slice(0, 6).map(pretty)].filter(Boolean))],
          github_url: r.html_url,
          live_url: /^https?:\/\//i.test(r.homepage || '') ? r.homepage : null,
          thumbnail_url: `https://opengraph.githubassets.com/1/${username}/${r.name}`,
          github_repo_id: r.id,
          completion_date: (r.pushed_at || '').slice(0, 10) || null,
          status: 'draft',
          is_featured: false,
          sort_order: order--,
          github_stars: r.stargazers_count,
          github_pushed_at: r.pushed_at,
          github_synced_at: now,
          github_synced_description: r.description || null,
        }])
        if (!error) imported++
      }
    }

    const summary = { at: now, updated, imported, repos: repos.length }
    await sb.from('settings').upsert({ key: 'github_last_sync', value: summary }, { onConflict: 'key' })
    return json(summary)
  } catch (e) {
    console.error(e)
    return json({ error: 'Sync failed. Check the function logs in Supabase.' }, 500)
  }
}

Deno.serve(handler)
