import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw, Download, Check, Search, Star, Github, ExternalLink } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast } from '../../context/FeedbackContext'
import { PageHeader, Badge } from '../../components/ui/Bits'
import { TextField } from '../../components/ui/Field'
import { githubUsername, prettyRepoName, timeAgo, formatDateTime, cn } from '../../lib/format'
import { invokeFn } from '../../lib/functions'

export default function AdminGitHub() {
  const { profile, settings, refresh } = usePortfolio()
  const toast = useToast()
  const [username, setUsername] = useState('')
  const [token, setToken] = useState('')
  const [repos, setRepos] = useState([])
  const [selected, setSelected] = useState(new Set())
  const [imported, setImported] = useState(new Set())
  const [loading, setLoading] = useState(false)
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState('')
  const [hideForks, setHideForks] = useState(true)
  const [hideArchived, setHideArchived] = useState(true)
  const [query, setQuery] = useState('')
  const [done, setDone] = useState(null)
  const [syncing, setSyncing] = useState(false)
  const last = settings.github_last_sync

  const syncNow = async () => {
    setSyncing(true)
    try {
      const r = await invokeFn('github-sync')
      await refresh({ silent: true })
      toast.success(`Sync complete: ${r.updated} updated, ${r.imported} new draft${r.imported === 1 ? '' : 's'}.`)
      loadImported()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSyncing(false)
    }
  }

  useEffect(() => setUsername((u) => u || githubUsername(profile.github_url) || ''), [profile.github_url])

  const loadImported = async () => {
    const { data } = await supabase.from('projects').select('github_repo_id').not('github_repo_id', 'is', null)
    setImported(new Set((data || []).map((r) => Number(r.github_repo_id))))
  }

  const fetchRepos = async (e) => {
    e?.preventDefault()
    if (!username.trim()) return setError('Enter a GitHub username.')
    setLoading(true)
    setError('')
    setDone(null)
    try {
      const headers = { Accept: 'application/vnd.github+json' }
      if (token.trim()) headers.Authorization = `Bearer ${token.trim()}`
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username.trim())}/repos?per_page=100&sort=pushed`, { headers })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        if (res.status === 404) throw new Error(`No GitHub user named “${username.trim()}”.`)
        if (res.status === 401) throw new Error('GitHub rejected the token. Check it, or clear the field to continue without one.')
        if (res.status === 403) throw new Error('GitHub rate limit reached. Add a personal access token to raise the limit, or try again later.')
        throw new Error(body.message || `GitHub error ${res.status}`)
      }
      setRepos(await res.json())
      setSelected(new Set())
      await loadImported()
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'Could not reach GitHub. Check your connection.' : err.message)
    } finally {
      setLoading(false)
    }
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return repos.filter(
      (r) => (!hideForks || !r.fork) && (!hideArchived || !r.archived) && (!q || `${r.name} ${r.description || ''} ${r.language || ''}`.toLowerCase().includes(q))
    )
  }, [repos, hideForks, hideArchived, query])
  const selectable = visible.filter((r) => !imported.has(r.id))

  const toggle = (id) =>
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  const allSelected = selectable.length > 0 && selectable.every((r) => selected.has(r.id))
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(selectable.map((r) => r.id)))

  const importSelected = async () => {
    const chosen = repos.filter((r) => selected.has(r.id) && !imported.has(r.id))
    if (!chosen.length) return
    setImporting(true)
    const { data: existing } = await supabase.from('projects').select('sort_order')
    let order = Math.min(0, ...(existing || []).map((p) => p.sort_order ?? 0)) - 1
    let ok = 0
    const failures = []
    for (const r of chosen) {
      const row = {
        title: prettyRepoName(r.name),
        short_description: r.description || null,
        detailed_description: r.description || null,
        category: 'Open Source',
        technologies: [...new Set([r.language, ...(r.topics || []).slice(0, 6).map(prettyRepoName)].filter(Boolean))],
        github_url: r.html_url,
        live_url: /^https?:\/\//i.test(r.homepage || '') ? r.homepage : null,
        github_repo_id: r.id,
        thumbnail_url: `https://opengraph.githubassets.com/1/${r.owner?.login || username.trim()}/${r.name}`,
        github_stars: r.stargazers_count,
        github_pushed_at: r.pushed_at,
        github_synced_at: new Date().toISOString(),
        github_synced_description: r.description || null,
        completion_date: (r.pushed_at || r.created_at || '').slice(0, 10) || null,
        status: 'draft',
        is_featured: false,
        sort_order: order--,
      }
      const { error: err } = await supabase.from('projects').insert([row])
      if (err) failures.push(`${r.name}: ${err.message}`)
      else ok++
    }
    setImporting(false)
    setSelected(new Set())
    await loadImported()
    refresh({ silent: true })
    setDone({ ok, failures })
    if (ok) toast.success(`Imported ${ok} ${ok === 1 ? 'repository' : 'repositories'} as drafts.`)
    if (failures.length) toast.error(`${failures.length} failed to import.`)
  }

  return (
    <>
      <PageHeader title="GitHub import" description="Pull in your repositories as draft projects, then review and publish them." />

      <section className="card mb-6 flex flex-wrap items-center justify-between gap-4 p-6" aria-labelledby="sync-title">
        <div>
          <h2 id="sync-title" className="font-display text-lg font-semibold">Automatic sync</h2>
          <p className="mt-1 max-w-xl text-sm text-ink-2">Refreshes stars and activity on imported projects and adds any new repositories as drafts. Runs on a schedule once set up, or run it now.</p>
          <p className="mt-1 text-[13px] text-ink-3">{last?.at ? `Last sync ${formatDateTime(last.at)}: ${last.updated} updated, ${last.imported} new.` : 'Not run yet.'}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={syncNow} disabled={syncing}>
          <RefreshCw size={16} className={syncing ? 'animate-spin' : ''} /> {syncing ? 'Syncing…' : 'Sync now'}
        </button>
      </section>

      <form onSubmit={fetchRepos} className="card mb-6 space-y-4 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="GitHub username" value={username} onChange={setUsername} placeholder="octocat" />
          <TextField label="Access token (optional)" type="password" autoComplete="off" value={token} onChange={setToken} placeholder="github_pat_…" hint="Not needed for public repositories. It only raises GitHub's rate limit, and is never stored." />
        </div>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> {loading ? 'Fetching…' : repos.length ? 'Refresh repositories' : 'Fetch repositories'}
        </button>
        {error && <p className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-danger" role="alert">{error}</p>}
      </form>

      {done && (
        <div className="mb-6 rounded-xl bg-success-soft p-4 text-sm text-success" role="status">
          Imported {done.ok} as drafts. <Link to="/admin/projects" className="font-medium underline">Review them in Projects</Link>.
          {done.failures.length > 0 && <ul className="mt-2 list-disc pl-5 text-danger">{done.failures.map((f) => <li key={f}>{f}</li>)}</ul>}
        </div>
      )}

      {repos.length > 0 && (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[12rem] flex-1">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
              <input className="input pl-9" placeholder="Filter repositories" aria-label="Filter repositories" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <label className="flex items-center gap-2 text-sm text-ink-2"><input type="checkbox" checked={hideForks} onChange={(e) => setHideForks(e.target.checked)} /> Hide forks</label>
            <label className="flex items-center gap-2 text-sm text-ink-2"><input type="checkbox" checked={hideArchived} onChange={(e) => setHideArchived(e.target.checked)} /> Hide archived</label>
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-2">{visible.length} {visible.length === 1 ? 'repository' : 'repositories'}</p>
            <div className="flex items-center gap-2">
              <button className="btn btn-ghost btn-sm" onClick={toggleAll} disabled={!selectable.length}>{allSelected ? 'Deselect all' : 'Select all'}</button>
              <button className="btn btn-primary btn-sm" onClick={importSelected} disabled={importing || selected.size === 0}>
                <Download size={14} /> {importing ? 'Importing…' : `Import selected (${selected.size})`}
              </button>
            </div>
          </div>

          {visible.length === 0 ? (
            <p className="py-10 text-center text-ink-2">No repositories match these filters.</p>
          ) : (
            <ul className="space-y-2">
              {visible.map((r) => {
                const isImported = imported.has(r.id)
                const isSel = selected.has(r.id)
                return (
                  <li key={r.id} className={cn('card flex items-start gap-4 p-4 transition-colors', isSel && 'border-accent', isImported && 'opacity-70')}>
                    <button
                      role="checkbox"
                      aria-checked={isSel || isImported}
                      aria-label={`Select ${r.name}`}
                      disabled={isImported}
                      onClick={() => toggle(r.id)}
                      className={cn('mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border', isSel || isImported ? 'border-accent bg-accent text-on-accent' : 'border-line-strong bg-surface')}
                    >
                      {(isSel || isImported) && <Check size={13} />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-medium text-ink">
                        {r.name}
                        {isImported && <Badge tone="accent">Already imported</Badge>}
                        {r.fork && <Badge>Fork</Badge>}
                        {r.archived && <Badge tone="warn">Archived</Badge>}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-sm text-ink-2">{r.description || 'No description'}</p>
                      <p className="mt-1.5 flex flex-wrap gap-x-4 text-xs text-ink-3">
                        {r.language && <span>{r.language}</span>}
                        <span className="inline-flex items-center gap-1"><Star size={12} /> {r.stargazers_count}</span>
                        <span>Updated {timeAgo(r.pushed_at)}</span>
                      </p>
                    </div>
                    <a href={r.html_url} target="_blank" rel="noopener noreferrer" className="icon-btn shrink-0" aria-label={`Open ${r.name} on GitHub`}><ExternalLink size={16} /></a>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      {repos.length === 0 && !loading && (
        <div className="flex items-center gap-3 text-sm text-ink-3"><Github size={16} /> Fetch your repositories to get started.</div>
      )}
    </>
  )
}
