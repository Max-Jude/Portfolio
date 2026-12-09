import { supabase } from './supabase'

const TTL = 30 * 60 * 1000

/** Public GitHub data for the visitor-facing section (no token required). */
export async function fetchPublicGitHub(username) {
  const cacheKey = `gh:${username}`
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey) || 'null')
    if (cached && Date.now() - cached.at < TTL) return cached.data
  } catch {
    /* ignore */
  }

  const headers = { Accept: 'application/vnd.github+json' }
  const [userRes, reposRes] = await Promise.all([
    fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers }),
    fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed`, { headers }),
  ])
  if (!userRes.ok || !reposRes.ok) throw new Error(`GitHub responded with ${userRes.status}/${reposRes.status}`)
  const user = await userRes.json()
  const all = await reposRes.json()

  const repos = all
    .filter((r) => !r.fork && !r.archived)
    .sort((a, b) => b.stargazers_count - a.stargazers_count || new Date(b.pushed_at) - new Date(a.pushed_at))
    .slice(0, 6)
  const stars = all.reduce((n, r) => n + (r.stargazers_count || 0), 0)

  const data = {
    user: { login: user.login, avatar: user.avatar_url, followers: user.followers, repos: user.public_repos, url: user.html_url },
    stars,
    repos,
  }
  try {
    sessionStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), data }))
  } catch {
    /* ignore */
  }
  return data
}

/** Remember repos you deleted so automatic sync does not re-import them. */
export async function ignoreRepo(id) {
  const { data } = await supabase.from('settings').select('value').eq('key', 'github_ignored').maybeSingle()
  const list = Array.isArray(data?.value) ? data.value : []
  if (list.includes(Number(id))) return
  await supabase.from('settings').upsert({ key: 'github_ignored', value: [...list, Number(id)] }, { onConflict: 'key' })
}
