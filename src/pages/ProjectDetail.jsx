import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Github, ExternalLink, Calendar, X, ChevronLeft, ChevronRight } from 'lucide-react'
import { usePortfolio } from '../context/PortfolioContext'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { formatMonthYear, toLines, toParagraphs } from '../lib/format'
import ProjectVisual from '../components/ProjectVisual'
import { createPortal } from 'react-dom'

function Lightbox({ images, index, onClose, onIndex }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onIndex((index + 1) % images.length)
      if (e.key === 'ArrowLeft') onIndex((index - 1 + images.length) % images.length)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [index, images.length, onClose, onIndex])

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 p-4" role="dialog" aria-modal="true" aria-label="Screenshot viewer" onClick={onClose}>
      <button className="absolute right-4 top-4 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20" onClick={onClose} aria-label="Close viewer" autoFocus>
        <X size={20} />
      </button>
      {images.length > 1 && (
        <>
          <button className="absolute left-3 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20" onClick={(e) => { e.stopPropagation(); onIndex((index - 1 + images.length) % images.length) }} aria-label="Previous screenshot"><ChevronLeft size={22} /></button>
          <button className="absolute right-3 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20" onClick={(e) => { e.stopPropagation(); onIndex((index + 1) % images.length) }} aria-label="Next screenshot"><ChevronRight size={22} /></button>
        </>
      )}
      <img src={images[index]} alt={`Screenshot ${index + 1} of ${images.length}`} className="max-h-full max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
    </div>,
    document.body
  )
}

export default function ProjectDetail() {
  const { id } = useParams()
  const { projects, loading } = usePortfolio()
  const [lightbox, setLightbox] = useState(null)
  const closeLightbox = useCallback(() => setLightbox(null), [])

  const idx = projects.findIndex((p) => String(p.id) === String(id))
  const project = projects[idx]
  const prev = idx > 0 ? projects[idx - 1] : null
  const next = idx >= 0 && idx < projects.length - 1 ? projects[idx + 1] : null

  useDocumentMeta({
    title: project ? `${project.title} | Project` : 'Project not found',
    description: project?.short_description,
    noindex: !project && !loading,
  })

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-8" aria-busy="true">
        <div className="h-6 w-32 animate-pulse rounded bg-surface-2" />
        <div className="mt-8 h-12 w-2/3 animate-pulse rounded bg-surface-2" />
        <div className="mt-8 aspect-video animate-pulse rounded-2xl bg-surface-2" />
      </div>
    )
  }

  if (!project) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-5 pt-16 text-center">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">Project not found</h1>
          <p className="mt-2 text-ink-2">It may have been unpublished or the link is wrong.</p>
          <Link to="/#projects" className="btn btn-primary mt-6"><ArrowLeft size={16} /> Back to projects</Link>
        </div>
      </div>
    )
  }

  const features = toLines(project.features)
  const screenshots = Array.isArray(project.screenshots) ? project.screenshots : []

  return (
    <article className="mx-auto max-w-6xl px-5 pb-20 pt-24 sm:px-8 md:pt-28">
      <Link to="/#projects" className="inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft size={15} /> All projects
      </Link>

      <header className="mt-6 max-w-3xl">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {project.category && <span className="font-medium text-accent-text">{project.category}</span>}
          {project.completion_date && (
            <span className="inline-flex items-center gap-1.5 text-ink-3"><Calendar size={14} />{formatMonthYear(project.completion_date, true)}</span>
          )}
        </div>
        <h1 className="mt-2 font-display text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">{project.title}</h1>
        {project.short_description && <p className="mt-4 text-lg leading-relaxed text-ink-2">{project.short_description}</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          {project.live_url && <a href={project.live_url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-lg"><ExternalLink size={16} /> Live demo</a>}
          {project.github_url && <a href={project.github_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-lg"><Github size={16} /> Source code</a>}
        </div>
      </header>

      <div className="mt-10 aspect-[16/9] overflow-hidden rounded-2xl border border-line">
        <ProjectVisual project={project} eager />
      </div>

      <div className="mt-14 grid gap-12 lg:grid-cols-12">
        <div className="space-y-12 lg:col-span-8">
          {project.detailed_description && (
            <section>
              <h2 className="font-display text-xl font-semibold text-ink">Overview</h2>
              <div className="mt-3 max-w-2xl space-y-4 text-[17px] leading-[1.75] text-ink-2">
                {toParagraphs(project.detailed_description).map((p, i) => <p key={i}>{p}</p>)}
              </div>
            </section>
          )}
          {project.problem_statement && (
            <section>
              <h2 className="font-display text-xl font-semibold text-ink">The problem</h2>
              <p className="mt-3 max-w-2xl text-[17px] leading-[1.75] text-ink-2">{project.problem_statement}</p>
            </section>
          )}
          {features.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-semibold text-ink">Key features</h2>
              <ul className="mt-3 max-w-2xl divide-y divide-line border-y border-line">
                {features.map((f, i) => <li key={i} className="py-3 text-ink-2">{f}</li>)}
              </ul>
            </section>
          )}
          {project.highlights && (
            <section>
              <h2 className="font-display text-xl font-semibold text-ink">Development highlights</h2>
              <p className="mt-3 max-w-2xl text-[17px] leading-[1.75] text-ink-2">{project.highlights}</p>
            </section>
          )}
          {screenshots.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-semibold text-ink">Screenshots</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {screenshots.map((src, i) => (
                  <button key={src} onClick={() => setLightbox(i)} className="overflow-hidden rounded-xl border border-line" aria-label={`Open screenshot ${i + 1}`}>
                    <img src={src} alt={`${project.title} screenshot ${i + 1}`} loading="lazy" className="aspect-video w-full object-cover transition-transform duration-300 hover:scale-[1.02]" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="lg:col-span-4">
          {project.technologies?.length > 0 && (
            <div className="card p-5 lg:sticky lg:top-24">
              <h2 className="font-display text-base font-semibold text-ink">Built with</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {project.technologies.map((t) => <span key={t} className="chip">{t}</span>)}
              </div>
              {project.github_stars != null && (
                <p className="mt-4 border-t border-line pt-3 text-sm text-ink-3">★ {project.github_stars} on GitHub{project.github_pushed_at ? ` · updated ${formatMonthYear(project.github_pushed_at)}` : ''}</p>
              )}
            </div>
          )}
        </aside>
      </div>

      {(prev || next) && (
        <nav className="mt-20 grid gap-4 border-t border-line pt-8 sm:grid-cols-2" aria-label="More projects">
          {prev ? (
            <Link to={`/projects/${prev.id}`} className="card group p-5 transition-colors hover:border-accent/60">
              <span className="inline-flex items-center gap-1 text-sm text-ink-3"><ArrowLeft size={14} /> Previous</span>
              <span className="mt-1 block font-display text-lg font-semibold text-ink group-hover:text-accent-text">{prev.title}</span>
            </Link>
          ) : <span />}
          {next && (
            <Link to={`/projects/${next.id}`} className="card group p-5 text-right transition-colors hover:border-accent/60">
              <span className="inline-flex items-center gap-1 text-sm text-ink-3">Next <ArrowRight size={14} /></span>
              <span className="mt-1 block font-display text-lg font-semibold text-ink group-hover:text-accent-text">{next.title}</span>
            </Link>
          )}
        </nav>
      )}

      {lightbox !== null && <Lightbox images={screenshots} index={lightbox} onClose={closeLightbox} onIndex={setLightbox} />}
    </article>
  )
}
