import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Pencil, Plus, Quote, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast, useConfirm } from '../../context/FeedbackContext'
import { PageHeader, EmptyState, PageSpinner, Badge } from '../../components/ui/Bits'
import Modal from '../../components/ui/Modal'
import { TextField, TextArea, Switch } from '../../components/ui/Field'
import { ImageUpload } from '../../components/ui/ImageUpload'
import { isHttpUrl, normalizeUrl } from '../../lib/format'
import { reorder } from '../../lib/reorder'

const EMPTY = { author_name: '', author_role: '', company: '', quote: '', avatar_url: '', source_url: '', is_published: true }

export default function AdminTestimonials() {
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
    const { data, error } = await supabase.from('testimonials').select('*').order('sort_order').order('created_at')
    if (error) toast.error(`Could not load testimonials: ${error.message}`)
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

  const open = (t) => {
    setForm(t ? { ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, t[k] ?? EMPTY[k]])) } : EMPTY)
    setErrors({})
    setEditing(t || 'new')
  }
  const set = (k) => (v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })) }

  const save = async (ev) => {
    ev.preventDefault()
    const e = {}
    if (!form.author_name.trim()) e.author_name = 'Enter the person’s name.'
    if (!form.quote.trim()) e.quote = 'Enter what they said.'
    const source = normalizeUrl(form.source_url)
    if (source && !isHttpUrl(source)) e.source_url = 'Enter a valid link, e.g. https://linkedin.com/…'
    setErrors(e)
    if (Object.keys(e).length) return
    const row = {
      author_name: form.author_name.trim(),
      author_role: form.author_role.trim() || null,
      company: form.company.trim() || null,
      quote: form.quote.trim(),
      avatar_url: form.avatar_url || null,
      source_url: source || null,
      is_published: form.is_published,
    }
    setSaving(true)
    const { error } = editing === 'new'
      ? await supabase.from('testimonials').insert([{ ...row, sort_order: items.length }])
      : await supabase.from('testimonials').update(row).eq('id', editing.id)
    setSaving(false)
    if (error) return toast.error(`Could not save: ${error.message}`)
    toast.success(editing === 'new' ? 'Testimonial added.' : 'Testimonial updated.')
    setEditing(null)
    changed()
  }

  const remove = async (t) => {
    if (!(await confirm({ title: 'Delete testimonial?', message: `Remove ${t.author_name}’s testimonial permanently?`, confirmLabel: 'Delete', danger: true }))) return
    const { error } = await supabase.from('testimonials').delete().eq('id', t.id)
    if (error) return toast.error(`Could not delete: ${error.message}`)
    toast.success('Testimonial deleted.')
    changed()
  }

  const move = async (i, dir) => {
    const err = await reorder('testimonials', items, i, i + dir)
    if (err) return toast.error(`Could not reorder: ${err.message}`)
    changed()
  }

  return (
    <>
      <PageHeader
        title="Testimonials"
        description="Recommendations from people you've worked with. The first one is featured large."
        actions={<button className="btn btn-primary" onClick={() => open(null)}><Plus size={16} /> Add testimonial</button>}
      />

      {loading ? <PageSpinner /> : items.length === 0 ? (
        <EmptyState icon={Quote} title="No testimonials yet" action={<button className="btn btn-primary" onClick={() => open(null)}><Plus size={16} /> Add your first</button>}>
          Ask a colleague or client for a sentence or two, and link to their LinkedIn recommendation if there is one.
        </EmptyState>
      ) : (
        <ul className="card divide-y divide-line">
          {items.map((t, i) => (
            <li key={t.id} className="flex items-start gap-3 p-4">
              <div className="flex flex-col">
                <button className="icon-btn !size-7" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${t.author_name} up`}><ArrowUp size={14} /></button>
                <button className="icon-btn !size-7" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Move ${t.author_name} down`}><ArrowDown size={14} /></button>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-ink">
                  {t.author_name}
                  {i === 0 && t.is_published && <span className="ml-2"><Badge tone="accent">Featured</Badge></span>}
                  {!t.is_published && <span className="ml-2"><Badge>Hidden</Badge></span>}
                </p>
                <p className="text-xs text-ink-3">{[t.author_role, t.company].filter(Boolean).join(', ')}</p>
                <p className="mt-1.5 line-clamp-2 text-sm text-ink-2">{t.quote}</p>
              </div>
              <button className="icon-btn" onClick={() => open(t)} aria-label={`Edit ${t.author_name}`}><Pencil size={16} /></button>
              <button className="icon-btn hover:!text-danger" onClick={() => remove(t)} aria-label={`Delete ${t.author_name}`}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => !saving && setEditing(null)}
        variant="drawer"
        title={editing === 'new' ? 'Add testimonial' : 'Edit testimonial'}
        footer={<><button className="btn btn-secondary" onClick={() => setEditing(null)} disabled={saving}>Cancel</button><button type="submit" form="t-form" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button></>}
      >
        <form id="t-form" onSubmit={save} noValidate className="space-y-4">
          <TextField label="Name" required value={form.author_name} onChange={set('author_name')} error={errors.author_name} data-autofocus />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Role" value={form.author_role} onChange={set('author_role')} placeholder="Engineering Manager" />
            <TextField label="Company" value={form.company} onChange={set('company')} />
          </div>
          <TextArea label="Testimonial" required rows={5} value={form.quote} onChange={set('quote')} error={errors.quote} maxLength={1200} hint={`${form.quote.length}/1200`} />
          <TextField label="Source link" value={form.source_url} onChange={set('source_url')} error={errors.source_url} hint="Optional. Link to the original recommendation, e.g. on LinkedIn." />
          <ImageUpload label="Photo" value={form.avatar_url} onChange={set('avatar_url')} folder="testimonials" aspect="square" crop hint="Optional. Initials are shown without one." />
          <Switch label="Show on the site" description="Turn off to keep it saved but hidden." checked={form.is_published} onChange={set('is_published')} />
        </form>
      </Modal>
    </>
  )
}
