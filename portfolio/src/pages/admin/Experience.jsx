import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Briefcase, GraduationCap } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast, useConfirm } from '../../context/FeedbackContext'
import { PageHeader, EmptyState, PageSpinner, Badge } from '../../components/ui/Bits'
import Modal from '../../components/ui/Modal'
import { TextField, TextArea, SelectField, Switch } from '../../components/ui/Field'
import { formatRange, dateToMonth, monthToDate } from '../../lib/format'

const EMPTY = { type: 'work', title: '', organization: '', location: '', start_date: '', end_date: '', is_current: false, description: '', highlights: '' }

export default function AdminExperience() {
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
    const { data, error } = await supabase.from('experience').select('*').order('is_current', { ascending: false }).order('start_date', { ascending: false, nullsFirst: false })
    if (error) toast.error(`Could not load experience: ${error.message}`)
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

  const openNew = (type = 'work') => { setForm({ ...EMPTY, type }); setErrors({}); setEditing('new') }
  const openEdit = (x) => {
    setForm({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, x[k] ?? EMPTY[k]])), start_date: dateToMonth(x.start_date), end_date: dateToMonth(x.end_date) })
    setErrors({})
    setEditing(x)
  }
  const set = (k) => (v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })) }
  const isEdu = form.type === 'education'

  const save = async (ev) => {
    ev.preventDefault()
    const e = {}
    if (!form.title.trim()) e.title = isEdu ? 'Enter the degree or course.' : 'Enter your role.'
    if (!form.organization.trim()) e.organization = isEdu ? 'Enter the school.' : 'Enter the company.'
    if (form.start_date && form.end_date && !form.is_current && form.end_date < form.start_date) e.end_date = 'End date is before the start date.'
    setErrors(e)
    if (Object.keys(e).length) return

    const row = {
      type: form.type,
      title: form.title.trim(),
      organization: form.organization.trim(),
      location: form.location.trim() || null,
      start_date: monthToDate(form.start_date),
      end_date: form.is_current ? null : monthToDate(form.end_date),
      is_current: form.is_current,
      description: form.description.trim() || null,
      highlights: form.highlights.trim() || null,
    }
    setSaving(true)
    const { error } = editing === 'new' ? await supabase.from('experience').insert([row]) : await supabase.from('experience').update(row).eq('id', editing.id)
    setSaving(false)
    if (error) return toast.error(`Could not save: ${error.message}`)
    toast.success(editing === 'new' ? 'Entry added.' : 'Entry updated.')
    setEditing(null)
    changed()
  }

  const remove = async (x) => {
    if (!(await confirm({ title: 'Delete entry?', message: `Remove “${x.title}” at ${x.organization}?`, confirmLabel: 'Delete entry', danger: true }))) return
    const { error } = await supabase.from('experience').delete().eq('id', x.id)
    if (error) return toast.error(`Could not delete: ${error.message}`)
    toast.success('Entry deleted.')
    changed()
  }

  const renderGroup = (type, title, Icon) => {
    const list = items.filter((x) => (x.type || 'work') === type)
    return (
      <section key={type} aria-label={title} className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><Icon size={18} className="text-ink-3" />{title}</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => openNew(type)}><Plus size={14} /> Add</button>
        </div>
        {list.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-ink-3">Nothing here yet.</p>
        ) : (
          <ul className="card divide-y divide-line">
            {list.map((x) => (
              <li key={x.id} className="flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{x.title}</p>
                  <p className="truncate text-sm text-ink-2">{x.organization}</p>
                  <p className="mt-0.5 text-xs text-ink-3">{formatRange(x.start_date, x.end_date, x.is_current)}</p>
                </div>
                {x.is_current && <Badge tone="success">Current</Badge>}
                <button className="icon-btn" onClick={() => openEdit(x)} aria-label={`Edit ${x.title}`}><Pencil size={16} /></button>
                <button className="icon-btn hover:!text-danger" onClick={() => remove(x)} aria-label={`Delete ${x.title}`}><Trash2 size={16} /></button>
              </li>
            ))}
          </ul>
        )}
      </section>
    )
  }

  return (
    <>
      <PageHeader title="Experience" description="Work history and education, shown as a timeline on your site." />
      {loading ? (
        <PageSpinner />
      ) : items.length === 0 ? (
        <EmptyState icon={Briefcase} title="No experience yet" action={<div className="flex gap-2"><button className="btn btn-primary" onClick={() => openNew('work')}><Plus size={16} /> Add a job</button><button className="btn btn-secondary" onClick={() => openNew('education')}>Add education</button></div>}>
          Add your jobs and education. Until then your site shows sample entries.
        </EmptyState>
      ) : (
        <>
          {renderGroup('work', 'Work experience', Briefcase)}
          {renderGroup('education', 'Education', GraduationCap)}
        </>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => !saving && setEditing(null)}
        variant="drawer"
        title={editing === 'new' ? (isEdu ? 'Add education' : 'Add experience') : 'Edit entry'}
        footer={<><button className="btn btn-secondary" onClick={() => setEditing(null)} disabled={saving}>Cancel</button><button type="submit" form="exp-form" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save entry'}</button></>}
      >
        <form id="exp-form" onSubmit={save} noValidate className="space-y-4">
          <SelectField label="Type" value={form.type} onChange={set('type')} options={[{ value: 'work', label: 'Work experience' }, { value: 'education', label: 'Education' }]} />
          <TextField label={isEdu ? 'Degree or course' : 'Role'} required value={form.title} onChange={set('title')} error={errors.title} data-autofocus />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label={isEdu ? 'School' : 'Company'} required value={form.organization} onChange={set('organization')} error={errors.organization} />
            <TextField label="Location" value={form.location} onChange={set('location')} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Start" type="month" value={form.start_date} onChange={set('start_date')} />
            <TextField label="End" type="month" value={form.end_date} onChange={set('end_date')} disabled={form.is_current} error={errors.end_date} />
          </div>
          <Switch label={isEdu ? 'Currently studying here' : 'I currently work here'} checked={form.is_current} onChange={set('is_current')} />
          <TextArea label="Summary" rows={3} value={form.description} onChange={set('description')} />
          <TextArea label="Highlights" rows={4} value={form.highlights} onChange={set('highlights')} hint="One achievement per line." />
        </form>
      </Modal>
    </>
  )
}
