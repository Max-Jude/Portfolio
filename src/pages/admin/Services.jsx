import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, HandCoins, Pencil, Plus, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast, useConfirm } from '../../context/FeedbackContext'
import { PageHeader, EmptyState, PageSpinner, Badge } from '../../components/ui/Bits'
import Modal from '../../components/ui/Modal'
import { TextField, TextArea, SelectField, Switch } from '../../components/ui/Field'
import { isHttpUrl, normalizeUrl } from '../../lib/format'
import { reorder } from '../../lib/reorder'
import { SERVICE_ICON_OPTIONS } from '../../lib/services'

const EMPTY = { title: '', price_text: '', description: '', features: '', icon: 'code', is_active: true }

export default function AdminServices() {
  const { settings, refresh } = usePortfolio()
  const toast = useToast()
  const confirm = useConfirm()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const [booking, setBooking] = useState({ booking_url: '', booking_label: '', services_intro: '' })
  const [bookingErr, setBookingErr] = useState('')
  const [savingBooking, setSavingBooking] = useState(false)
  useEffect(() => {
    setBooking({ booking_url: settings.booking_url || '', booking_label: settings.booking_label || '', services_intro: settings.services_intro || '' })
  }, [settings.booking_url, settings.booking_label, settings.services_intro])

  const load = async () => {
    const { data, error } = await supabase.from('services').select('*').order('sort_order').order('created_at')
    if (error) toast.error(`Could not load services: ${error.message}`)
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

  const saveBooking = async (ev) => {
    ev.preventDefault()
    const url = normalizeUrl(booking.booking_url)
    if (url && !isHttpUrl(url)) return setBookingErr('Enter a valid link, e.g. https://calendly.com/your-name')
    setBookingErr('')
    setSavingBooking(true)
    const now = new Date().toISOString()
    const rows = [
      { key: 'booking_url', value: url || '', updated_at: now },
      { key: 'booking_label', value: booking.booking_label.trim(), updated_at: now },
      { key: 'services_intro', value: booking.services_intro.trim(), updated_at: now },
    ]
    const { error } = await supabase.from('settings').upsert(rows, { onConflict: 'key' })
    setSavingBooking(false)
    if (error) return toast.error(`Could not save: ${error.message}`)
    await refresh({ silent: true })
    toast.success('Booking details saved.')
  }

  const open = (s) => {
    setForm(s ? { title: s.title, price_text: s.price_text || '', description: s.description || '', features: s.features || '', icon: s.icon || 'code', is_active: s.is_active } : EMPTY)
    setErrors({})
    setEditing(s || 'new')
  }
  const set = (k) => (v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })) }

  const save = async (ev) => {
    ev.preventDefault()
    if (!form.title.trim()) return setErrors({ title: 'Enter a service name.' })
    const row = {
      title: form.title.trim(),
      price_text: form.price_text.trim() || null,
      description: form.description.trim() || null,
      features: form.features.trim() || null,
      icon: form.icon,
      is_active: form.is_active,
    }
    setSaving(true)
    const { error } = editing === 'new'
      ? await supabase.from('services').insert([{ ...row, sort_order: items.length }])
      : await supabase.from('services').update(row).eq('id', editing.id)
    setSaving(false)
    if (error) return toast.error(`Could not save: ${error.message}`)
    toast.success(editing === 'new' ? 'Service added.' : 'Service updated.')
    setEditing(null)
    changed()
  }

  const remove = async (s) => {
    if (!(await confirm({ title: 'Delete service?', message: `Remove “${s.title}”?`, confirmLabel: 'Delete', danger: true }))) return
    const { error } = await supabase.from('services').delete().eq('id', s.id)
    if (error) return toast.error(`Could not delete: ${error.message}`)
    toast.success('Service deleted.')
    changed()
  }

  const move = async (i, dir) => {
    const err = await reorder('services', items, i, i + dir)
    if (err) return toast.error(`Could not reorder: ${err.message}`)
    changed()
  }

  return (
    <>
      <PageHeader
        title="Work with me"
        description="What you offer and how people book you."
        actions={<button className="btn btn-primary" onClick={() => open(null)}><Plus size={16} /> Add service</button>}
      />

      <form onSubmit={saveBooking} noValidate className="card mb-6 space-y-4 p-6" aria-labelledby="booking-h">
        <h2 id="booking-h" className="font-display text-lg font-semibold">Booking and intro</h2>
        <TextField label="Booking link" value={booking.booking_url} onChange={(v) => { setBooking((b) => ({ ...b, booking_url: v })); setBookingErr('') }} error={bookingErr} placeholder="https://calendly.com/your-name/intro" hint="Calendly, Cal.com or any scheduling page. Leave blank to show only the contact button." />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Button label" value={booking.booking_label} onChange={(v) => setBooking((b) => ({ ...b, booking_label: v }))} placeholder="Book a free intro call" maxLength={40} />
        </div>
        <TextArea label="Section intro" rows={2} value={booking.services_intro} onChange={(v) => setBooking((b) => ({ ...b, services_intro: v }))} maxLength={200} hint="One or two sentences under the “Work with me” heading." />
        <button type="submit" className="btn btn-primary" disabled={savingBooking}>{savingBooking ? 'Saving…' : 'Save booking details'}</button>
      </form>

      {loading ? <PageSpinner /> : items.length === 0 ? (
        <EmptyState icon={HandCoins} title="No services yet" action={<button className="btn btn-primary" onClick={() => open(null)}><Plus size={16} /> Add a service</button>}>
          List what you offer. The section appears on your homepage once there is at least one visible service.
        </EmptyState>
      ) : (
        <ul className="card divide-y divide-line">
          {items.map((s, i) => (
            <li key={s.id} className="flex items-center gap-3 p-4">
              <div className="flex flex-col">
                <button className="icon-btn !size-7" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${s.title} up`}><ArrowUp size={14} /></button>
                <button className="icon-btn !size-7" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Move ${s.title} down`}><ArrowDown size={14} /></button>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink">{s.title}{!s.is_active && <span className="ml-2"><Badge>Hidden</Badge></span>}</p>
                <p className="truncate text-xs text-ink-3">{s.price_text || 'No price shown'}</p>
              </div>
              <button className="icon-btn" onClick={() => open(s)} aria-label={`Edit ${s.title}`}><Pencil size={16} /></button>
              <button className="icon-btn hover:!text-danger" onClick={() => remove(s)} aria-label={`Delete ${s.title}`}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => !saving && setEditing(null)}
        variant="drawer"
        title={editing === 'new' ? 'Add service' : 'Edit service'}
        footer={<><button className="btn btn-secondary" onClick={() => setEditing(null)} disabled={saving}>Cancel</button><button type="submit" form="s-form" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button></>}
      >
        <form id="s-form" onSubmit={save} noValidate className="space-y-4">
          <TextField label="Service" required value={form.title} onChange={set('title')} error={errors.title} data-autofocus />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Price" value={form.price_text} onChange={set('price_text')} placeholder="From $500" hint="Free text. Leave blank to hide." />
            <SelectField label="Icon" value={form.icon} onChange={set('icon')} options={SERVICE_ICON_OPTIONS} />
          </div>
          <TextArea label="Description" rows={3} value={form.description} onChange={set('description')} maxLength={300} />
          <TextArea label="What's included" rows={4} value={form.features} onChange={set('features')} hint="One item per line." />
          <Switch label="Show on the site" description="Turn off to keep it saved but hidden." checked={form.is_active} onChange={set('is_active')} />
        </form>
      </Modal>
    </>
  )
}
