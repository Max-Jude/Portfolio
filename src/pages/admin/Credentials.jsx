import { useEffect, useState } from 'react'
import { Award, Pencil, Plus, Trash2, Trophy } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast, useConfirm } from '../../context/FeedbackContext'
import { PageHeader, EmptyState, PageSpinner, Badge } from '../../components/ui/Bits'
import Modal from '../../components/ui/Modal'
import { TextField, SelectField } from '../../components/ui/Field'
import { dateToMonth, formatMonthYear, isHttpUrl, monthToDate, normalizeUrl } from '../../lib/format'

const EMPTY = { kind: 'certification', title: '', issuer: '', issued_date: '', expires_date: '', credential_id: '', credential_url: '' }

export default function AdminCredentials() {
  const { refresh } = usePortfolio()
  const toast = useToast()
  const confirm = useConfirm()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const { data, error } = await supabase.from('certifications').select('*').order('issued_date', { ascending: false, nullsFirst: false })
    if (error) toast.error(`Could not load credentials: ${error.message}`)
    setItems(data || [])
    setLoading(false)
  }
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const changed = async () => {
    await load()
    refresh({ silent: true })
  }

  const open = (c, kind = 'certification') => {
    setForm(c ? { kind: c.kind, title: c.title, issuer: c.issuer || '', issued_date: dateToMonth(c.issued_date), expires_date: dateToMonth(c.expires_date), credential_id: c.credential_id || '', credential_url: c.credential_url || '' } : { ...EMPTY, kind })
    setErrors({})
    setEditing(c || 'new')
  }
  const set = (k) => (v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })) }

  const save = async (ev) => {
    ev.preventDefault()
    const e = {}
    if (!form.title.trim()) e.title = 'Enter a title.'
    const url = normalizeUrl(form.credential_url)
    if (url && !isHttpUrl(url)) e.credential_url = 'Enter a valid link.'
    if (form.issued_date && form.expires_date && form.expires_date < form.issued_date) e.expires_date = 'Expiry can’t be before the issue date.'
    setErrors(e)
    if (Object.keys(e).length) return
    const row = {
      kind: form.kind,
      title: form.title.trim(),
      issuer: form.issuer.trim() || null,
      issued_date: monthToDate(form.issued_date),
      expires_date: monthToDate(form.expires_date),
      credential_id: form.credential_id.trim() || null,
      credential_url: url || null,
    }
    setSaving(true)
    const { error } = editing === 'new' ? await supabase.from('certifications').insert([row]) : await supabase.from('certifications').update(row).eq('id', editing.id)
    setSaving(false)
    if (error) return toast.error(`Could not save: ${error.message}`)
    toast.success('Saved.')
    setEditing(null)
    changed()
  }

  const remove = async (c) => {
    if (!(await confirm({ title: 'Delete this entry?', message: `Remove “${c.title}”?`, confirmLabel: 'Delete', danger: true }))) return
    const { error } = await supabase.from('certifications').delete().eq('id', c.id)
    if (error) return toast.error(`Could not delete: ${error.message}`)
    toast.success('Deleted.')
    changed()
  }

  return (
    <>
      <PageHeader
        title="Credentials"
        description="Certifications and awards, shown together in one section."
        actions={<><button className="btn btn-secondary" onClick={() => open(null, 'award')}><Trophy size={16} /> Add award</button><button className="btn btn-primary" onClick={() => open(null)}><Plus size={16} /> Add certification</button></>}
      />

      {loading ? <PageSpinner /> : items.length === 0 ? (
        <EmptyState icon={Award} title="No credentials yet" action={<button className="btn btn-primary" onClick={() => open(null)}><Plus size={16} /> Add certification</button>}>
          Add certificates you hold and awards you have won. A verification link builds trust.
        </EmptyState>
      ) : (
        <ul className="card divide-y divide-line">
          {items.map((c) => (
            <li key={c.id} className="flex items-center gap-3 p-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text" aria-hidden="true">{c.kind === 'award' ? <Trophy size={16} /> : <Award size={16} />}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink">{c.title}</p>
                <p className="truncate text-xs text-ink-3">{[c.issuer, c.issued_date && formatMonthYear(c.issued_date)].filter(Boolean).join(' · ')}</p>
              </div>
              <Badge tone={c.kind === 'award' ? 'warn' : 'accent'}>{c.kind === 'award' ? 'Award' : 'Certification'}</Badge>
              <button className="icon-btn" onClick={() => open(c)} aria-label={`Edit ${c.title}`}><Pencil size={16} /></button>
              <button className="icon-btn hover:!text-danger" onClick={() => remove(c)} aria-label={`Delete ${c.title}`}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => !saving && setEditing(null)}
        variant="drawer"
        title={editing === 'new' ? 'Add credential' : 'Edit credential'}
        footer={<><button className="btn btn-secondary" onClick={() => setEditing(null)} disabled={saving}>Cancel</button><button type="submit" form="c-form" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button></>}
      >
        <form id="c-form" onSubmit={save} noValidate className="space-y-4">
          <SelectField label="Type" value={form.kind} onChange={set('kind')} options={[{ value: 'certification', label: 'Certification' }, { value: 'award', label: 'Award or recognition' }]} />
          <TextField label="Title" required value={form.title} onChange={set('title')} error={errors.title} data-autofocus />
          <TextField label="Issuer" value={form.issuer} onChange={set('issuer')} placeholder="Amazon Web Services" />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Issued" type="month" value={form.issued_date} onChange={set('issued_date')} />
            <TextField label="Expires" type="month" value={form.expires_date} onChange={set('expires_date')} error={errors.expires_date} hint="Leave blank if it doesn't expire." />
          </div>
          <TextField label="Credential ID" value={form.credential_id} onChange={set('credential_id')} />
          <TextField label="Verification link" value={form.credential_url} onChange={set('credential_url')} error={errors.credential_url} />
        </form>
      </Modal>
    </>
  )
}
