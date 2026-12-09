import { Loader2 } from 'lucide-react'
import { cn } from '../../lib/format'

export function Spinner({ className }) {
  return <Loader2 className={cn('animate-spin text-accent-text', className)} size={20} aria-label="Loading" />
}

export function PageSpinner() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Spinner className="size-7" />
    </div>
  )
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line-strong px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 flex size-11 items-center justify-center rounded-full bg-accent-soft text-accent-text">
          <Icon size={20} />
        </div>
      )}
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      {children && <p className="mt-1.5 max-w-sm text-sm text-ink-2">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

const TONES = {
  neutral: 'bg-surface-2 text-ink-2',
  success: 'bg-success-soft text-success',
  warn: 'bg-warn-soft text-warn',
  accent: 'bg-accent-soft text-accent-text',
  danger: 'bg-danger-soft text-danger',
}
export function Badge({ tone = 'neutral', children }) {
  return <span className={cn('inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium', TONES[tone])}>{children}</span>
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
