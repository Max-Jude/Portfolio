import { ExternalLink, Quote } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { hueFrom, initials } from '../../lib/format'
import Section from './Section'

function Avatar({ t, className = 'size-11 text-sm' }) {
  if (t.avatar_url) return <img src={t.avatar_url} alt="" loading="lazy" className={`${className} shrink-0 rounded-full border border-line object-cover`} />
  const h = hueFrom(t.author_name)
  return (
    <span
      className={`${className} flex shrink-0 items-center justify-center rounded-full font-display font-semibold`}
      style={{ background: `hsl(${h} 70% 55% / .16)`, color: `hsl(${h} 55% 45%)` }}
      aria-hidden="true"
    >
      {initials(t.author_name)}
    </span>
  )
}

function Byline({ t, large = false }) {
  const meta = [t.author_role, t.company].filter(Boolean).join(', ')
  return (
    <figcaption className="flex items-center gap-3">
      <Avatar t={t} className={large ? 'size-12 text-base' : 'size-10 text-sm'} />
      <span className="min-w-0">
        <span className="block font-medium text-ink">{t.author_name}</span>
        {meta && <span className="block truncate text-sm text-ink-3">{meta}</span>}
      </span>
      {t.source_url && (
        <a href={t.source_url} target="_blank" rel="noopener noreferrer" className="icon-btn ml-auto !size-8" aria-label={`Read ${t.author_name}'s recommendation in full`}>
          <ExternalLink size={15} />
        </a>
      )}
    </figcaption>
  )
}

export default function Testimonials() {
  const { testimonials } = usePortfolio()
  if (!testimonials.length) return null
  const [lead, ...rest] = testimonials

  return (
    <Section id="testimonials" title="Kind words" description="What people I've worked with say.">
      <figure>
        <Quote size={36} className="text-accent/30" aria-hidden="true" />
        <blockquote className="mt-3 max-w-3xl font-display text-2xl font-medium leading-snug tracking-tight text-ink md:text-[1.75rem]">
          <p>{lead.quote}</p>
        </blockquote>
        <div className="mt-6 max-w-md"><Byline t={lead} large /></div>
      </figure>

      {rest.length > 0 && (
        <div className="mt-14 grid gap-5 border-t border-line pt-12 md:grid-cols-2">
          {rest.map((t) => (
            <figure key={t.id} className="card flex flex-col justify-between gap-6 p-6">
              <blockquote className="leading-relaxed text-ink-2"><p>{t.quote}</p></blockquote>
              <Byline t={t} />
            </figure>
          ))}
        </div>
      )}
    </Section>
  )
}
