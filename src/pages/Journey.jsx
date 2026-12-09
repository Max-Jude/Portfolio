import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Pin } from 'lucide-react'
import { usePortfolio } from '../context/PortfolioContext'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { formatPostDate } from '../lib/journey'
import { cn } from '../lib/format'
import PostCover from '../components/journey/PostCover'
import Timeline from '../components/journey/Timeline'

export default function Journey() {
  const { posts, milestones, settings, loading } = usePortfolio()
  const [params, setParams] = useSearchParams()
  const tag = params.get('tag') || ''
  const hidden = settings.show_journey === false

  useDocumentMeta({
    title: 'My Tech Journey',
    description: "Notes on what I'm learning, building and figuring out along the way.",
    noindex: hidden,
  })

  const tags = useMemo(() => [...new Set(posts.flatMap((p) => p.tags || []))].sort(), [posts])
  const shown = tag ? posts.filter((p) => p.tags?.includes(tag)) : posts

  if (hidden && !loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-5 pt-16 text-center">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">Nothing here yet</h1>
          <Link to="/" className="btn btn-primary mt-6"><ArrowLeft size={16} /> Back home</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-24 sm:px-8 md:pt-28">
      <header className="max-w-2xl">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink"><ArrowLeft size={15} /> Home</Link>
        <h1 className="mt-6 font-display text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">My Tech Journey</h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-2">Notes on what I&apos;m learning, building and figuring out along the way.</p>
      </header>

      <section className="mt-14" aria-labelledby="writing-title">
        <h2 id="writing-title" className="font-display text-2xl font-semibold tracking-tight text-ink">Writing</h2>

        {tags.length > 1 && (
          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter posts by tag">
            {['', ...tags].map((t) => (
              <button
                key={t || 'all'}
                onClick={() => setParams(t ? { tag: t } : {})}
                aria-pressed={tag === t}
                className={cn(
                  'rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
                  tag === t ? 'border-accent bg-accent text-on-accent' : 'border-line-strong bg-surface text-ink-2 hover:text-ink'
                )}
              >
                {t || 'All'}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="mt-8 space-y-4">{[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-surface-2" />)}</div>
        ) : shown.length === 0 ? (
          <p className="mt-8 text-ink-2">{tag ? 'No posts with this tag yet.' : 'No posts yet. Check back soon.'}</p>
        ) : (
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {shown.map((p) => (
              <li key={p.id} className="group relative grid gap-4 py-7 sm:grid-cols-[1fr_12rem] sm:gap-8">
                <div>
                  <p className="text-sm text-ink-3">
                    {formatPostDate(p.published_at || p.created_at)}{p.reading_minutes ? ` · ${p.reading_minutes} min read` : ''}
                    {p.is_pinned && <span className="ml-2 inline-flex items-center gap-1 rounded-md bg-accent-soft px-1.5 py-0.5 text-xs font-medium text-accent-text"><Pin size={11} /> Pinned</span>}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink group-hover:text-accent-text">
                    <Link to={`/journey/${p.slug}`} className="after:absolute after:inset-0 after:content-['']">{p.title}</Link>
                  </h3>
                  {p.excerpt && <p className="mt-2 max-w-2xl leading-relaxed text-ink-2">{p.excerpt}</p>}
                  {p.tags?.length > 0 && <p className="mt-3 text-sm text-ink-3">{p.tags.join(', ')}</p>}
                </div>
                <div className="hidden aspect-[16/10] overflow-hidden rounded-lg border border-line sm:block">
                  <PostCover post={p} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {milestones.length > 0 && (
        <section className="mt-20 border-t border-line pt-14" aria-labelledby="milestones-title">
          <h2 id="milestones-title" className="font-display text-2xl font-semibold tracking-tight text-ink">Milestones</h2>
          <p className="mt-2 max-w-xl text-ink-2">The moments that shaped how I work.</p>
          <div className="mt-10"><Timeline milestones={milestones} /></div>
        </section>
      )}
    </div>
  )
}
