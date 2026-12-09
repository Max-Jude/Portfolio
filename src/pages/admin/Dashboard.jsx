import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Circle, ArrowUpRight, Info } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { usePortfolio } from '../../context/PortfolioContext'
import { PageHeader, Badge } from '../../components/ui/Bits'
import { timeAgo } from '../../lib/format'
import VisitorStats from '../../components/admin/VisitorStats'

export default function AdminDashboard() {
  const { profile, demo, usingDemo } = usePortfolio()
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState([])
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let active = true
    ;(async () => {
      const [proj, skills, exp, unread, msgs] = await Promise.all([
        supabase.from('projects').select('status'),
        supabase.from('skills').select('id', { count: 'exact', head: true }),
        supabase.from('experience').select('id', { count: 'exact', head: true }),
        supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('read', false),
        supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(4),
      ])
      if (!active) return
      const failed = [proj, skills, unread].find((r) => r.error)
      if (failed) setLoadError(failed.error.message)
      const rows = proj.data || []
      setStats({
        published: rows.filter((p) => p.status === 'published').length,
        drafts: rows.filter((p) => p.status === 'draft').length,
        skills: skills.count || 0,
        experience: exp.count || 0,
        unread: unread.count || 0,
      })
      setRecent(msgs.data || [])
    })()
    return () => {
      active = false
    }
  }, [])

  const checklist = [
    { label: 'Save your profile', done: !demo.profile, to: '/admin/profile' },
    { label: 'Upload a profile photo', done: Boolean(profile.profile_image), to: '/admin/profile' },
    { label: 'Upload your résumé', done: Boolean(profile.resume_url), to: '/admin/profile' },
    { label: 'Add your skills', done: (stats?.skills || 0) >= 3, to: '/admin/skills' },
    { label: 'Add work experience or education', done: (stats?.experience || 0) >= 1, to: '/admin/experience' },
    { label: 'Publish a project', done: (stats?.published || 0) >= 1, to: '/admin/projects' },
  ]
  const doneCount = checklist.filter((c) => c.done).length

  const cards = stats && [
    ['Published projects', stats.published, '/admin/projects'],
    ['Draft projects', stats.drafts, '/admin/projects'],
    ['Skills', stats.skills, '/admin/skills'],
    ['Unread messages', stats.unread, '/admin/messages'],
  ]

  return (
    <>
      <PageHeader title="Dashboard" description="An overview of your portfolio." />

      {loadError && (
        <div className="mb-6 rounded-xl bg-danger-soft p-4 text-sm text-danger" role="alert">
          Some data could not be loaded: {loadError}. Open Settings → System check to diagnose.
        </div>
      )}
      {usingDemo && (
        <div className="mb-6 flex gap-3 rounded-xl bg-accent-soft p-4 text-sm text-accent-text">
          <Info size={18} className="mt-0.5 shrink-0" />
          <p>Your public site is showing sample content for: {Object.entries(demo).filter(([, v]) => v).map(([k]) => k).join(', ')}. It switches to your own content as soon as you add it.</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {(cards || [0, 1, 2, 3].map((i) => [null, null, null, i])).map(([label, value, href, i]) => (
          <Link key={label || i} to={href || '#'} className="card p-5 transition-colors hover:border-accent/60">
            <p className="text-sm text-ink-2">{label || '\u00a0'}</p>
            <p className="mt-2 font-display text-3xl font-semibold text-ink">{value ?? '–'}</p>
          </Link>
        ))}
      </div>

      <VisitorStats />

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="card p-6" aria-labelledby="setup-title">
          <div className="flex items-center justify-between">
            <h2 id="setup-title" className="font-display text-lg font-semibold">Setup progress</h2>
            <Badge tone={doneCount === checklist.length ? 'success' : 'accent'}>{doneCount} of {checklist.length}</Badge>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(doneCount / checklist.length) * 100}%` }} />
          </div>
          <ul className="mt-4 space-y-1">
            {checklist.map((c) => (
              <li key={c.label}>
                <Link to={c.to} className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-surface-2">
                  {c.done ? <Check size={16} className="text-success" /> : <Circle size={16} className="text-ink-3" />}
                  <span className={c.done ? 'text-ink-3 line-through' : 'text-ink'}>{c.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-6" aria-labelledby="recent-title">
          <div className="flex items-center justify-between">
            <h2 id="recent-title" className="font-display text-lg font-semibold">Recent messages</h2>
            <Link to="/admin/messages" className="inline-flex items-center gap-1 text-sm text-accent-text hover:underline">View all <ArrowUpRight size={14} /></Link>
          </div>
          {recent.length === 0 ? (
            <p className="mt-4 text-sm text-ink-2">No messages yet. Submissions from your contact form appear here.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {recent.map((m) => (
                <li key={m.id}>
                  <Link to="/admin/messages" className="block py-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2 font-medium text-ink">{!m.read && <span className="size-2 rounded-full bg-accent" aria-label="Unread" />}{m.name}</span>
                      <span className="text-xs text-ink-3">{timeAgo(m.created_at)}</span>
                    </div>
                    <p className="mt-0.5 truncate text-sm text-ink-2">{m.subject || m.message}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
