import { usePortfolio } from '../../context/PortfolioContext'
import { formatRange, toLines } from '../../lib/format'
import Section from './Section'

function Entry({ e }) {
  const bullets = toLines(e.highlights)
  return (
    <li className="grid gap-1 py-7 first:pt-0 sm:grid-cols-[10rem_1fr] sm:gap-8">
      <p className="text-sm text-ink-3 sm:pt-1">{formatRange(e.start_date, e.end_date, e.is_current)}</p>
      <div>
        <h4 className="font-display text-xl font-semibold tracking-tight text-ink">{e.title}</h4>
        <p className="mt-0.5 text-[15px] font-medium text-accent-text">
          {e.organization}
          {e.location ? <span className="font-normal text-ink-3">, {e.location}</span> : null}
        </p>
        {e.description && <p className="mt-3 max-w-xl leading-relaxed text-ink-2">{e.description}</p>}
        {bullets.length > 0 && (
          <ul className="mt-3 max-w-xl space-y-1.5 text-[15px] text-ink-2">
            {bullets.map((b, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-2.5 h-px w-3 shrink-0 bg-line-strong" aria-hidden="true" />
                {b}
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}

export default function Experience() {
  const { experience } = usePortfolio()
  const work = experience.filter((e) => e.type !== 'education')
  const edu = experience.filter((e) => e.type === 'education')

  return (
    <Section id="experience" title="Experience" description="Where I've worked and what I've studied.">
      {work.length > 0 && <ul className="divide-y divide-line">{work.map((e) => <Entry key={e.id} e={e} />)}</ul>}
      {edu.length > 0 && (
        <div className={work.length ? 'mt-12 border-t border-line pt-10' : ''}>
          <h3 className="mb-6 font-display text-lg font-semibold text-ink">Education</h3>
          <ul className="divide-y divide-line">{edu.map((e) => <Entry key={e.id} e={e} />)}</ul>
        </div>
      )}
    </Section>
  )
}
