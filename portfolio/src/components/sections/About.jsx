import { usePortfolio } from '../../context/PortfolioContext'
import { toParagraphs } from '../../lib/format'
import Section from './Section'

export default function About() {
  const { profile } = usePortfolio()
  const facts = [
    ['Role', profile.title],
    ['Based in', profile.location],
    ['Email', profile.email, profile.email && `mailto:${profile.email}`],
  ].filter(([, v]) => v)

  return (
    <Section id="about" title="About">
      <div className="max-w-2xl space-y-5 text-[17px] leading-[1.75] text-ink-2">
        {toParagraphs(profile.about).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {facts.length > 0 && (
        <dl className="mt-10 grid max-w-2xl gap-6 border-t border-line pt-8 sm:grid-cols-3">
          {facts.map(([k, v, href]) => (
            <div key={k} className="min-w-0">
              <dt className="text-sm text-ink-3">{k}</dt>
              <dd className="mt-1 break-words font-medium text-ink">
                {href ? <a href={href} className="hover:text-accent-text">{v}</a> : v}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Section>
  )
}
