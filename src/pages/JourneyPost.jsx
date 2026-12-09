import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Calendar, Clock, Pin } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { usePortfolio } from '../context/PortfolioContext'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { formatPostDate, readingMinutes } from '../lib/journey'
import Markdown from '../components/Markdown'
import ShareButtons from '../components/journey/ShareButtons'

/** Loads one full post (with Markdown body). Lists in context omit the body to stay light. */
function usePost(slug) {
  const { posts } = usePortfolio()
  const fromContext = posts.find((p) => p.slug === slug)
  const [state, setState] = useState({ post: fromContext?.content != null ? fromContext : null, loading: fromContext?.content == null, slug })

  useEffect(() => {
    let active = true
    if (fromContext?.content != null) {
      setState({ post: fromContext, loading: false, slug })
      return undefined
    }
    if (!isSupabaseConfigured) {
      setState({ post: null, loading: false, slug })
      return undefined
    }
    setState({ post: null, loading: true, slug })
    supabase.from('journey_posts').select('*').eq('slug', slug).maybeSingle().then(({ data }) => {
      if (active) setState({ post: data || null, loading: false, slug })
    })
    return () => { active = false }
  }, [slug, fromContext])

  return state.slug === slug ? state : { post: null, loading: true }
}

function ReadingProgress() {
  const [pct, setPct] = useState(0)
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      setPct(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])
  return (
    <div className="fixed inset-x-0 top-16 z-40 h-0.5 bg-transparent" aria-hidden="true">
      <div className="h-full bg-accent transition-[width] duration-100" style={{ width: `${pct}%` }} />
    </div>
  )
}

export default function JourneyPost() {
  const { slug } = useParams()
  const { posts } = usePortfolio()
  const { post, loading } = usePost(slug)

  useDocumentMeta({
    title: post ? `${post.seo_title || post.title} | My Tech Journey` : loading ? 'Loading…' : 'Post not found',
    description: post?.seo_description || post?.excerpt,
    noindex: !post && !loading,
  })

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-5 pb-16 pt-28 sm:px-8" aria-busy="true">
        <div className="h-6 w-32 animate-pulse rounded bg-surface-2" />
        <div className="mt-8 h-12 w-3/4 animate-pulse rounded bg-surface-2" />
        <div className="mt-8 h-64 animate-pulse rounded-2xl bg-surface-2" />
      </div>
    )
  }

  if (!post) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-5 pt-16 text-center">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">Post not found</h1>
          <p className="mt-2 text-ink-2">It may be unpublished or the link is wrong.</p>
          <Link to="/journey" className="btn btn-primary mt-6"><ArrowLeft size={16} /> Back to the journey</Link>
        </div>
      </div>
    )
  }

  const idx = posts.findIndex((p) => p.slug === post.slug)
  const newer = idx > 0 ? posts[idx - 1] : null
  const older = idx >= 0 && idx < posts.length - 1 ? posts[idx + 1] : null

  return (
    <article className="mx-auto max-w-3xl px-5 pb-20 pt-24 sm:px-8 md:pt-28">
      <ReadingProgress />
      <Link to="/journey" className="inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink"><ArrowLeft size={15} /> My Tech Journey</Link>

      <header className="mt-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-3">
          <span className="inline-flex items-center gap-1.5"><Calendar size={14} />{formatPostDate(post.published_at || post.created_at)}</span>
          <span className="inline-flex items-center gap-1.5"><Clock size={14} />{readingMinutes(post.content)} min read</span>
          {post.is_pinned && <span className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-1.5 py-0.5 text-xs font-medium text-accent-text"><Pin size={11} /> Pinned</span>}
        </div>
        <h1 className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">{post.title}</h1>
        {post.excerpt && <p className="mt-4 text-lg leading-relaxed text-ink-2">{post.excerpt}</p>}
        {post.tags?.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {post.tags.map((t) => <Link key={t} to={`/journey?tag=${encodeURIComponent(t)}`} className="chip hover:text-ink">{t}</Link>)}
          </div>
        )}
      </header>

      {post.cover_image && (
        <img src={post.cover_image} alt="" className="mt-10 aspect-[16/9] w-full rounded-2xl border border-line object-cover" />
      )}

      <Markdown className="mt-10">{post.content}</Markdown>

      <div className="mt-14 border-t border-line pt-6">
        <ShareButtons title={post.title} />
      </div>

      {(newer || older) && (
        <nav className="mt-20 grid gap-4 border-t border-line pt-8 sm:grid-cols-2" aria-label="More posts">
          {older ? (
            <Link to={`/journey/${older.slug}`} className="card group p-5 transition-colors hover:border-accent/60">
              <span className="inline-flex items-center gap-1 text-sm text-ink-3"><ArrowLeft size={14} /> Older</span>
              <span className="mt-1 block font-display text-lg font-semibold text-ink group-hover:text-accent-text">{older.title}</span>
            </Link>
          ) : <span />}
          {newer && (
            <Link to={`/journey/${newer.slug}`} className="card group p-5 text-right transition-colors hover:border-accent/60">
              <span className="inline-flex items-center gap-1 text-sm text-ink-3">Newer <ArrowRight size={14} /></span>
              <span className="mt-1 block font-display text-lg font-semibold text-ink group-hover:text-accent-text">{newer.title}</span>
            </Link>
          )}
        </nav>
      )}
    </article>
  )
}
