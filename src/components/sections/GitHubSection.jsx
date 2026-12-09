import { useEffect, useState } from 'react'
import { Github, Star, GitFork, ArrowUpRight } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { fetchPublicGitHub } from '../../lib/github'
import { githubUsername, timeAgo } from '../../lib/format'
import Section from './Section'

const LANG_COLORS = { JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5', HTML: '#e34c26', CSS: '#663399', Java: '#b07219', Go: '#00ADD8', Rust: '#dea584', PHP: '#4F5D95', 'C#': '#178600', 'C++': '#f34b7d', Ruby: '#701516', Dart: '#00B4AB', Kotlin: '#A97BFF', Swift: '#F05138', Shell: '#89e051' }

export default function GitHubSection() {
  const { profile } = usePortfolio()
  const username = githubUsername(profile.github_url)
  const [state, setState] = useState({ status: 'loading', data: null })

  useEffect(() => {
    if (!username) return undefined
    let cancelled = false
    setState({ status: 'loading', data: null })
    fetchPublicGitHub(username)
      .then((data) => !cancelled && setState({ status: 'ready', data }))
      .catch(() => !cancelled && setState({ status: 'error', data: null }))
    return () => {
      cancelled = true
    }
  }, [username])

  if (!username) return null
  const { status, data } = state

  return (
    <Section id="github" title="GitHub" description="Open-source work and recent activity.">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface p-5">
        <div className="flex items-center gap-4">
          {data?.user.avatar ? (
            <img src={data.user.avatar} alt="" className="size-14 rounded-full border border-line" />
          ) : (
            <span className="flex size-14 items-center justify-center rounded-full bg-surface-2 text-ink-2"><Github size={26} /></span>
          )}
          <div>
            <p className="font-display text-lg font-semibold text-ink">@{username}</p>
            {data && (
              <p className="text-sm text-ink-2">
                {data.user.repos} repositories · {data.stars} stars · {data.user.followers} followers
              </p>
            )}
          </div>
        </div>
        <a href={profile.github_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
          View profile <ArrowUpRight size={15} />
        </a>
      </div>

      {status === 'loading' && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2" aria-busy="true">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-surface-2" />)}
        </div>
      )}
      {status === 'error' && (
        <p className="mt-5 text-sm text-ink-3">Live repository data is unavailable right now. Visit the profile to see all repositories.</p>
      )}
      {status === 'ready' && data.repos.length > 0 && (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {data.repos.map((r) => (
            <li key={r.id}>
              <a href={r.html_url} target="_blank" rel="noopener noreferrer" className="card flex h-full flex-col p-5 transition-colors hover:border-accent/60">
                <span className="font-display font-semibold text-ink">{r.name}</span>
                <span className="mt-1.5 line-clamp-2 flex-1 text-sm text-ink-2">{r.description || 'No description provided.'}</span>
                <span className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-3">
                  {r.language && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2.5 rounded-full" style={{ background: LANG_COLORS[r.language] || 'var(--ink-3)' }} />
                      {r.language}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1"><Star size={13} /> {r.stargazers_count}</span>
                  <span className="inline-flex items-center gap-1"><GitFork size={13} /> {r.forks_count}</span>
                  <span>Updated {timeAgo(r.pushed_at)}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}
