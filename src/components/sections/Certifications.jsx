import { Award, ExternalLink, Trophy } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { formatMonthYear } from '../../lib/format'
import Section from './Section'

function Item({ c }) {
  const Icon = c.kind === 'award' ? Trophy : Award
  const expired = c.expires_date && new Date(c.expires_date) < new Date()
  return (
    <li className="card flex gap-4 p-5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text" aria-hidden="true">
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <h4 className="font-display text-base font-semibold leading-snug tracking-tight text-ink">{c.title}</h4>
        <p className="mt-0.5 text-sm text-ink-2">{c.issuer}</p>
        <p className="mt-1 text-[13px] text-ink-3">
          {c.issued_date && <>Issued {formatMonthYear(c.issued_date)}</>}
          {c.expires_date && <> · {expired ? 'Expired' : 'Expires'} {formatMonthYear(c.expires_date)}</>}
        </p>
        {c.credential_id && <p className="mt-0.5 break-all text-[13px] text-ink-3">ID: {c.credential_id}</p>}
        {c.credential_url && (
          <a href={c.credential_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-accent-text hover:underline">
            {c.kind === 'award' ? 'View' : 'Verify credential'} <ExternalLink size={13} />
          </a>
        )}
      </div>
    </li>
  )
}

export default function Certifications() {
  const { certifications } = usePortfolio()
  const certs = certifications.filter((c) => c.kind !== 'award')
  const awards = certifications.filter((c) => c.kind === 'award')
  if (!certifications.length) return null

  return (
    <Section id="credentials" title="Credentials" description="Certifications, awards and recognition.">
      {certs.length > 0 && (
        <div>
          {awards.length > 0 && <h3 className="mb-5 font-display text-lg font-semibold text-ink">Certifications</h3>}
          <ul className="grid gap-4 sm:grid-cols-2">{certs.map((c) => <Item key={c.id} c={c} />)}</ul>
        </div>
      )}
      {awards.length > 0 && (
        <div className={certs.length ? 'mt-12 border-t border-line pt-10' : ''}>
          {certs.length > 0 && <h3 className="mb-5 font-display text-lg font-semibold text-ink">Awards and recognition</h3>}
          <ul className="grid gap-4 sm:grid-cols-2">{awards.map((c) => <Item key={c.id} c={c} />)}</ul>
        </div>
      )}
    </Section>
  )
}
