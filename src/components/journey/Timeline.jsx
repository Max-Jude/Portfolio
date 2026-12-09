import { Link } from 'react-router-dom'
import { Award, Briefcase, BookOpen, FolderGit2, Flag, ArrowUpRight } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { CATEGORIES } from '../../lib/journey'
import { formatMonthYear } from '../../lib/format'

const ICONS = { learning: BookOpen, project: FolderGit2, job: Briefcase, certification: Award, milestone: Flag }

export default function Timeline({ milestones }) {
  const { posts } = usePortfolio()
  return (
    <ol className="relative ml-4 border-l border-line-strong">
      {milestones.map((m) => {
        const Icon = ICONS[m.category] || Flag
        const post = m.post_id ? posts.find((p) => p.id === m.post_id) : null
        return (
          <li key={m.id} className="relative pb-10 pl-8 last:pb-0">
            <span className="absolute -left-4 top-0 flex size-8 items-center justify-center rounded-full border border-line-strong bg-surface text-accent-text" aria-hidden="true">
              <Icon size={15} />
            </span>
            <p className="text-sm text-ink-3">
              {formatMonthYear(m.milestone_date)} · <span className="text-accent-text">{CATEGORIES[m.category] || 'Milestone'}</span>
            </p>
            <h3 className="mt-1 font-display text-lg font-semibold tracking-tight text-ink">{m.title}</h3>
            {m.description && <p className="mt-1.5 max-w-xl leading-relaxed text-ink-2">{m.description}</p>}
            {post && (
              <Link to={`/journey/${post.slug}`} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-accent-text hover:underline">
                Read the story <ArrowUpRight size={14} />
              </Link>
            )}
          </li>
        )
      })}
    </ol>
  )
}
