import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { cn } from '../../lib/format'

const RANGES = [7, 30, 90]
const nf = new Intl.NumberFormat('en-US')

function Bars({ daily }) {
  const max = Math.max(1, ...daily.map((d) => d.views))
  const w = 100 / daily.length
  const label = (d) => new Date(`${d.day}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  return (
    <figure>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-40 w-full text-accent" role="img" aria-label={`Daily page views over the last ${daily.length} days, peak ${max}`}>
        {[10, 20, 30].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="currentColor" strokeOpacity=".08" strokeWidth=".2" vectorEffect="non-scaling-stroke" />)}
        {daily.map((d, i) => {
          const h = (d.views / max) * 38
          return (
            <rect key={d.day} x={i * w + w * 0.15} y={40 - h} width={w * 0.7} height={Math.max(h, d.views ? 0.6 : 0)} rx=".4" fill="currentColor" fillOpacity={d.views ? 0.85 : 0.15}>
              <title>{`${label(d)}: ${d.views} views, ${d.visitors} visitors`}</title>
            </rect>
          )
        })}
      </svg>
      <figcaption className="mt-1 flex justify-between text-xs text-ink-3">
        <span>{label(daily[0])}</span>
        <span>{label(daily[daily.length - 1])}</span>
      </figcaption>
    </figure>
  )
}

function Ranked({ title, rows, field, empty, format = (v) => v }) {
  const max = Math.max(1, ...rows.map((r) => r.views))
  return (
    <div>
      <h3 className="text-sm font-medium text-ink">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-ink-3">{empty}</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {rows.map((r) => (
            <li key={r[field]} className="relative overflow-hidden rounded-md">
              <span className="absolute inset-y-0 left-0 bg-accent-soft" style={{ width: `${(r.views / max) * 100}%` }} aria-hidden="true" />
              <span className="relative flex items-center justify-between gap-3 px-2.5 py-1.5 text-sm">
                <span className="truncate text-ink">{format(r[field])}</span>
                <span className="shrink-0 tabular-nums text-ink-2">{nf.format(r.views)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function VisitorStats() {
  const [days, setDays] = useState(30)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    supabase.rpc('stats_summary', { p_days: days }).then(({ data: d, error: e }) => {
      if (!active) return
      setError(e ? e.message : '')
      setData(e ? null : d)
      setLoading(false)
    })
    return () => { active = false }
  }, [days])

  const empty = data && data.views === 0

  return (
    <section className="card mt-8 p-6" aria-labelledby="stats-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="stats-title" className="font-display text-lg font-semibold">Visitors</h2>
          <p className="text-sm text-ink-3">No cookies. IP addresses are never stored.</p>
        </div>
        <div className="inline-flex rounded-lg border border-line p-0.5" role="group" aria-label="Time range">
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={days === r} onClick={() => setDays(r)} className={cn('rounded-md px-3 py-1 text-[13px] font-medium', days === r ? 'bg-accent text-on-accent' : 'text-ink-2 hover:text-ink')}>
              {r} days
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <p className="mt-5 rounded-lg bg-danger-soft p-3.5 text-sm text-danger" role="alert">
          Stats are unavailable: {error}. Re-run the latest supabase/schema.sql to enable them.
        </p>
      ) : loading && !data ? (
        <div className="mt-5 h-48 animate-pulse rounded-lg bg-surface-2" aria-busy="true" />
      ) : data && (
        <div className={cn('mt-5 transition-opacity', loading && 'opacity-60')}>
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-sm text-ink-2">Page views</dt>
              <dd className="mt-1 font-display text-3xl font-semibold text-ink">{nf.format(data.views)}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-2" title="Unique visitors counted per day">Daily visitors</dt>
              <dd className="mt-1 font-display text-3xl font-semibold text-ink">{nf.format(data.visitors)}</dd>
            </div>
          </dl>

          {empty ? (
            <p className="mt-6 rounded-lg bg-surface-2 p-4 text-sm text-ink-2">No visits recorded in this period yet. Your own visits and bots are not counted.</p>
          ) : (
            <>
              <div className="mt-6"><Bars daily={data.daily} /></div>
              <div className="mt-8 grid gap-8 md:grid-cols-3">
                <Ranked title="Top pages" rows={data.pages} field="path" empty="No pages yet." />
                <Ranked title="Where visitors come from" rows={data.referrers} field="referrer" empty="Mostly direct visits so far." />
                <Ranked title="Devices" rows={data.devices} field="device" empty="No data." format={(v) => v.charAt(0).toUpperCase() + v.slice(1)} />
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}
