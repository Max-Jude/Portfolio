import { usePortfolio } from '../../context/PortfolioContext'
import Section from './Section'

export const SKILL_CATEGORIES = [
  ['frontend', 'Frontend'],
  ['backend', 'Backend'],
  ['languages', 'Languages'],
  ['frameworks', 'Frameworks & libraries'],
  ['database', 'Databases'],
  ['cloud', 'Cloud & DevOps'],
  ['tools', 'Tools'],
  ['design', 'Design'],
  ['other', 'Other'],
]
const order = SKILL_CATEGORIES.map(([k]) => k)
const labels = Object.fromEntries(SKILL_CATEGORIES)

export default function Skills() {
  const { skills } = usePortfolio()
  const grouped = skills.reduce((acc, s) => {
    const cat = s.category || 'other'
    ;(acc[cat] ||= []).push(s)
    return acc
  }, {})
  const rank = (c) => (order.includes(c) ? order.indexOf(c) : order.length)
  const cats = Object.keys(grouped).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))

  return (
    <Section id="skills" title="Skills" description="The tools and technologies I use to build software.">
      <dl className="divide-y divide-line border-y border-line">
        {cats.map((cat) => (
          <div key={cat} className="grid gap-3 py-6 sm:grid-cols-[11rem_1fr] sm:gap-8">
            <dt className="font-display text-base font-semibold text-ink">{labels[cat] || cat}</dt>
            <dd className="flex flex-wrap gap-2">
              {grouped[cat].map((s) => (
                <span key={s.id} className="chip">{s.name}</span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}
