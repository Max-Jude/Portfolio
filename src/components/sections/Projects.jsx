import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Github, ExternalLink } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { cn } from '../../lib/format'
import ProjectVisual from '../ProjectVisual'
import Section from './Section'

function Links({ project }) {
  return (
    <div className="relative z-10 flex items-center gap-1">
      {project.github_url && (
        <a href={project.github_url} target="_blank" rel="noopener noreferrer" className="icon-btn !size-8" aria-label={`${project.title} source code`}>
          <Github size={16} />
        </a>
      )}
      {project.live_url && (
        <a href={project.live_url} target="_blank" rel="noopener noreferrer" className="icon-btn !size-8" aria-label={`${project.title} live demo`}>
          <ExternalLink size={16} />
        </a>
      )}
    </div>
  )
}

function FeaturedProject({ project, flip }) {
  return (
    <article className="group relative grid items-center gap-6 lg:grid-cols-12 lg:gap-10">
      <div className={cn('overflow-hidden rounded-2xl border border-line lg:col-span-7', flip && 'lg:order-2')}>
        <div className="aspect-[16/10] overflow-hidden">
          <ProjectVisual project={project} className="transition-transform duration-500 group-hover:scale-[1.03]" />
        </div>
      </div>
      <div className="lg:col-span-5">
        {project.category && <p className="text-sm font-medium text-accent-text">{project.category}</p>}
        <h3 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-ink md:text-3xl">
          <Link to={`/projects/${project.id}`} className="after:absolute after:inset-0 after:content-['']">
            {project.title}
          </Link>
        </h3>
        <p className="mt-3 leading-relaxed text-ink-2">{project.short_description}</p>
        {project.technologies?.length > 0 && (
          <p className="mt-4 text-sm text-ink-3">{project.technologies.join(', ')}</p>
        )}
        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1 text-sm font-medium text-ink group-hover:text-accent-text">
            Read case study <ArrowUpRight size={15} />
          </span>
          <Links project={project} />
        </div>
      </div>
    </article>
  )
}

function ProjectCard({ project }) {
  return (
    <article className="group card relative flex flex-col overflow-hidden transition-colors hover:border-accent/60">
      <div className="aspect-[16/10] overflow-hidden border-b border-line">
        <ProjectVisual project={project} className="transition-transform duration-500 group-hover:scale-[1.03]" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        {project.category && <p className="text-[13px] font-medium text-accent-text">{project.category}</p>}
        <h3 className="mt-1 font-display text-lg font-semibold tracking-tight text-ink">
          <Link to={`/projects/${project.id}`} className="after:absolute after:inset-0 after:content-['']">
            {project.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 flex-1 text-[15px] leading-relaxed text-ink-2">{project.short_description}</p>
        {project.technologies?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {project.technologies.slice(0, 4).map((t) => (
              <span key={t} className="rounded-md bg-surface-2 px-2 py-0.5 text-xs font-medium text-ink-2">{t}</span>
            ))}
            {project.technologies.length > 4 && <span className="px-1 py-0.5 text-xs text-ink-3">+{project.technologies.length - 4}</span>}
          </div>
        )}
        <div className="mt-4 flex justify-end border-t border-line pt-3">
          <Links project={project} />
        </div>
      </div>
    </article>
  )
}

export default function Projects() {
  const { projects, loading } = usePortfolio()
  const [filter, setFilter] = useState('all')

  const categories = useMemo(() => ['all', ...new Set(projects.map((p) => p.category).filter(Boolean))], [projects])
  const featured = projects.filter((p) => p.is_featured).slice(0, 3)
  const filtered = filter === 'all' ? null : projects.filter((p) => p.category === filter)
  const rest = filtered || projects.filter((p) => !featured.includes(p))

  if (loading) {
    return (
      <Section id="projects" title="Projects">
        <div className="grid gap-5 sm:grid-cols-2">
          {[0, 1].map((i) => <div key={i} className="h-72 animate-pulse rounded-xl bg-surface-2" />)}
        </div>
      </Section>
    )
  }

  return (
    <Section id="projects" title="Projects" description="Selected work and the thinking behind it.">
      {categories.length > 2 && (
        <div className="mb-10 flex flex-wrap gap-2" role="group" aria-label="Filter projects by category">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setFilter(c)}
              aria-pressed={filter === c}
              className={cn(
                'rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
                filter === c ? 'border-accent bg-accent text-on-accent' : 'border-line-strong bg-surface text-ink-2 hover:text-ink'
              )}
            >
              {c === 'all' ? 'All' : c}
            </button>
          ))}
        </div>
      )}

      {!filtered && featured.length > 0 && (
        <div className="space-y-14 lg:space-y-20">
          {featured.map((p, i) => <FeaturedProject key={p.id} project={p} flip={i % 2 === 1} />)}
        </div>
      )}

      {rest.length > 0 && (
        <div className={cn(!filtered && featured.length > 0 && 'mt-16 border-t border-line pt-12')}>
          {!filtered && featured.length > 0 && <h3 className="mb-6 font-display text-lg font-semibold text-ink">More projects</h3>}
          <div className="grid gap-5 sm:grid-cols-2">
            {rest.map((p) => <ProjectCard key={p.id} project={p} />)}
          </div>
        </div>
      )}

      {filtered && filtered.length === 0 && <p className="text-ink-2">No projects in this category yet.</p>}
    </Section>
  )
}
