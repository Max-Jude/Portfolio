import { Link } from 'react-router-dom'
import { ArrowUpRight, Calendar, Check, Mail } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { toLines } from '../../lib/format'
import { SERVICE_ICONS } from '../../lib/services'
import Section from './Section'

export default function Services() {
  const { services, settings, profile } = usePortfolio()
  if (!services.length) return null
  const booking = /^https?:\/\//i.test(settings.booking_url || '') ? settings.booking_url : ''
  const cols = services.length === 1 ? '' : services.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'

  return (
    <Section
      id="work"
      title="Work with me"
      description={settings.services_intro || 'Ways I can help your team or product.'}
    >
      <div className={`grid gap-5 ${cols}`}>
        {services.map((s) => {
          const Icon = SERVICE_ICONS[s.icon] || SERVICE_ICONS.code
          const features = toLines(s.features)
          return (
            <article key={s.id} className="card flex flex-col p-6 transition-colors hover:border-accent/60">
              <span className="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent-text" aria-hidden="true">
                <Icon size={20} />
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold tracking-tight text-ink">{s.title}</h3>
              {s.price_text && <p className="mt-1 text-sm font-medium text-accent-text">{s.price_text}</p>}
              {s.description && <p className="mt-3 leading-relaxed text-ink-2">{s.description}</p>}
              {features.length > 0 && (
                <ul className="mt-5 space-y-2 border-t border-line pt-5 text-[15px] text-ink-2">
                  {features.map((f, i) => (
                    <li key={i} className="flex gap-2.5">
                      <Check size={16} className="mt-1 shrink-0 text-success" aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
              )}
            </article>
          )
        })}
      </div>

      <div className="mt-8 flex flex-col gap-5 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <h3 className="font-display text-xl font-semibold tracking-tight text-ink">Have a project in mind?</h3>
          <p className="mt-1 text-ink-2">
            {profile.availability_status ? profile.availability_text || 'Currently available for new projects.' : 'Booked for now, but get in touch about the future.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {booking && (
            <a href={booking} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-lg">
              <Calendar size={16} /> {settings.booking_label || 'Book a call'} <ArrowUpRight size={15} />
            </a>
          )}
          <Link to="/#contact" className={`btn btn-lg ${booking ? 'btn-secondary' : 'btn-primary'}`}>
            <Mail size={16} /> Send a message
          </Link>
        </div>
      </div>
    </Section>
  )
}
