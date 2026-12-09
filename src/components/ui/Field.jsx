import { useId, useState } from 'react'
import { X } from 'lucide-react'
import { cn } from '../../lib/format'

/** Label + control + hint/error wiring. `children` is a render-prop receiving aria props. */
export function Field({ label, hint, error, required, className, children }) {
  const id = useId()
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-danger" aria-hidden="true">*</span>}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? 'true' : undefined, required })}
      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-[13px] text-danger" role="alert">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-ink-3">{hint}</p>
      ) : null}
    </div>
  )
}

export function TextField({ label, hint, error, required, className, value, onChange, type = 'text', ...rest }) {
  return (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(aria) => <input {...aria} {...rest} type={type} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  )
}

export function TextArea({ label, hint, error, required, className, value, onChange, rows = 4, ...rest }) {
  return (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(aria) => <textarea {...aria} {...rest} rows={rows} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  )
}

export function SelectField({ label, hint, className, value, onChange, options, ...rest }) {
  return (
    <Field label={label} hint={hint} className={className}>
      {(aria) => (
        <select {...aria} {...rest} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => (
            <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>
          ))}
        </select>
      )}
    </Field>
  )
}

export function Switch({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4">
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-[13px] text-ink-3">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors',
          checked ? 'bg-accent' : 'bg-line-strong'
        )}
      >
        <span
          className={cn(
            'absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform',
            checked && 'translate-x-5'
          )}
        />
      </button>
    </label>
  )
}

/** Chip input: Enter or comma adds, Backspace on empty removes the last. */
export function TagInput({ label, hint, value = [], onChange, placeholder }) {
  const [draft, setDraft] = useState('')
  const add = (raw) => {
    const items = raw.split(',').map((t) => t.trim()).filter(Boolean)
    if (!items.length) return
    onChange([...new Set([...value, ...items])])
    setDraft('')
  }
  return (
    <Field label={label} hint={hint}>
      {(aria) => (
        <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-line-strong bg-surface p-1.5 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/30">
          {value.map((t) => (
            <span key={t} className="inline-flex items-center gap-1 rounded-md bg-surface-2 py-0.5 pl-2 pr-1 text-[13px] font-medium text-ink">
              {t}
              <button type="button" className="rounded p-0.5 text-ink-3 hover:text-danger" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={`Remove ${t}`}>
                <X size={12} />
              </button>
            </span>
          ))}
          <input
            {...aria}
            value={draft}
            placeholder={value.length ? '' : placeholder}
            onChange={(e) => (e.target.value.includes(',') ? add(e.target.value) : setDraft(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                add(draft)
              } else if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1))
            }}
            onBlur={() => add(draft)}
            className="min-w-[8rem] flex-1 bg-transparent px-1.5 py-1 text-sm text-ink outline-none placeholder:text-ink-3"
          />
        </div>
      )}
    </Field>
  )
}
