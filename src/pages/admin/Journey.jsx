import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BookOpen, Eye, EyeOff, Flag, Pencil, Pin, Plus, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast, useConfirm } from '../../context/FeedbackContext'
import { PageHeader, EmptyState, PageSpinner, Badge } from '../../components/ui/Bits'
import Modal from '../../components/ui/Modal'
import { TextField, TextArea, SelectField } from '../../components/ui/Field'
import { CATEGORIES, CATEGORY_OPTIONS, POST_LIST_COLUMNS, formatPostDate, isScheduled } from '../../lib/journey'
import { cn, formatMonthYear } from '../../lib/format'

const EMPTY_MS = { title: '', description: '', milestone_date: '', category: 'milestone', post_id: '' }

export default function AdminJourney() {
  const { refresh } = usePortfolio()
  const toast = useToast()
  const confirm = useConfirm()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'milestones' ? 'milestones' : 'posts'
  const [posts, setPosts] = useState([])
  const [milestones, setMilestones] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_MS)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const [p, m] = await Promise.all([
      supabase.from('journey_posts').select(POST_LIST_COLUMNS).order('created_at', { ascending: false }),
      supabase.from('journey_milestones').select('*').order('milestone_date', { ascending: false }),
    ])
    const err = p.error || m.error
    if (err) toast.error(`Could not load journey: ${err.message}. Run the latest supabase/schema.sql.`)
    setPosts(p.data || [])
    setMilestones(m.data || [])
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

  const togglePublish = async (p) => {
    const publishing = p.status !== 'published'
    const { error } = await supabase
      .from('journey_posts')
      .update({ status: publishing ? 'published' : 'draft', published_at: p.published_at || (publishing ? new Date().toISOString() : null) })
      .eq('id', p.id)
    if (error) return toast.error(`Could not update: ${error.message}`)
    toast.success(publishing ? 'Post published.' : 'Post moved to drafts.')
    changed()
  }

  const togglePin = async (p) => {
    const { error } = await supabase.from('journey_posts').update({ is_pinned: !p.is_pinned }).eq('id', p.id)
    if (error) return toast.error(`Could not update: ${error.message}`)
    toast.success(p.is_pinned ? 'Story unpinned.' : 'Story pinned.')
    changed()
  }

  const removePost = async (p) => {
    if (!(await confirm({ title: 'Delete post?', message: `“${p.title}” will be removed permanently.`, confirmLabel: 'Delete post', danger: true }))) return
    const { error } = await supabase.from('journey_posts').delete().eq('id', p.id)
    if (error) return toast.error(`Could not delete: ${error.message}`)
    toast.success('Post deleted.')
    changed()
  }

  const openMs = (m) => {
    setForm(m ? { title: m.title, description: m.description || '', milestone_date: m.milestone_date || '', category: m.category, post_id: m.post_id || '' } : EMPTY_MS)
    setErrors({})
    setEditing(m || 'new')
  }
  const setF = (k) => (v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })) }

  const saveMs = async (ev) => {
    ev.preventDefault()
    const e = {}
    if (!form.title.trim()) e.title = 'Enter a title.'
    if (!form.milestone_date) e.milestone_date = 'Pick a date.'
    setErrors(e)
    if (Object.keys(e).length) return
    const row = { title: form.title.trim(), description: form.description.trim() || null, milestone_date: form.milestone_date, category: form.category, post_id: form.post_id || null }
    setSaving(true)
    const { error } = editing === 'new' ? await supabase.from('journey_milestones').insert([row]) : await supabase.from('journey_milestones').update(row).eq('id', editing.id)
    setSaving(false)
    if (error) return toast.error(`Could not save: ${error.message}`)
    toast.success(editing === 'new' ? 'Milestone added.' : 'Milestone updated.')
    setEditing(null)
    changed()
  }

  const removeMs = async (m) => {
    if (!(await confirm({ title: 'Delete milestone?', message: `Remove “${m.title}”?`, confirmLabel: 'Delete milestone', danger: true }))) return
    const { error } = await supabase.from('journey_milestones').delete().eq('id', m.id)
    if (error) return toast.error(`Could not delete: ${error.message}`)
    toast.success('Milestone deleted.')
    changed()
  }

  return (
    <>
      <PageHeader
        title="My Tech Journey"
        description="Blog posts and the milestones timeline."
        actions={
          tab === 'posts'
            ? <Link to="/admin/journey/new" className="btn btn-primary"><Plus size={16} /> New post</Link>
            : <button className="btn btn-primary" onClick={() => openMs(null)}><Plus size={16} /> Add milestone</button>
        }
      />

      <div className="mb-6 inline-flex rounded-lg border border-line p-0.5" role="tablist">
        {[['posts', `Posts (${posts.length})`], ['milestones', `Milestones (${milestones.length})`]].map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setParams(k === 'posts' ? {} : { tab: k })} className={cn('rounded-md px-4 py-1.5 text-sm font-medium', tab === k ? 'bg-accent text-on-accent' : 'text-ink-2 hover:text-ink')}>
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <PageSpinner />
      ) : tab === 'posts' ? (
        posts.length === 0 ? (
          <EmptyState icon={BookOpen} title="No posts yet" action={<Link to="/admin/journey/new" className="btn btn-primary"><Plus size={16} /> Write your first post</Link>}>
            Share what you&apos;re learning and building. Drafts stay private until you publish.
          </EmptyState>
        ) : (
          <ul className="card divide-y divide-line">
            {posts.map((p) => {
              const scheduled = isScheduled(p)
              return (
                <li key={p.id} className="flex items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <Link to={`/admin/journey/${p.id}`} className="block truncate font-medium text-ink hover:text-accent-text">{p.title}</Link>
                    <p className="mt-0.5 truncate text-xs text-ink-3">
                      {formatPostDate(p.published_at || p.created_at)}{p.tags?.length ? ` · ${p.tags.join(', ')}` : ''}
                    </p>
                  </div>
                  <Badge tone={scheduled ? 'warn' : p.status === 'published' ? 'success' : 'neutral'}>{scheduled ? 'Scheduled' : p.status === 'published' ? 'Published' : 'Draft'}</Badge>
                  <button className={cn('icon-btn', p.is_pinned && '!text-accent-text')} onClick={() => togglePin(p)} aria-pressed={Boolean(p.is_pinned)} aria-label={p.is_pinned ? `Unpin ${p.title}` : `Pin ${p.title}`} title={p.is_pinned ? 'Unpin' : 'Pin to top'}>
                    <Pin size={16} />
                  </button>
                  <button className="icon-btn" onClick={() => togglePublish(p)} aria-label={p.status === 'published' ? `Unpublish ${p.title}` : `Publish ${p.title}`} title={p.status === 'published' ? 'Unpublish' : 'Publish'}>
                    {p.status === 'published' ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                  <Link to={`/admin/journey/${p.id}`} className="icon-btn" aria-label={`Edit ${p.title}`}><Pencil size={16} /></Link>
                  <button className="icon-btn hover:!text-danger" onClick={() => removePost(p)} aria-label={`Delete ${p.title}`}><Trash2 size={16} /></button>
                </li>
              )
            })}
          </ul>
        )
      ) : milestones.length === 0 ? (
        <EmptyState icon={Flag} title="No milestones yet" action={<button className="btn btn-primary" onClick={() => openMs(null)}><Plus size={16} /> Add a milestone</button>}>
          Mark the moments that shaped your path. They appear as a timeline on /journey.
        </EmptyState>
      ) : (
        <ul className="card divide-y divide-line">
          {milestones.map((m) => (
            <li key={m.id} className="flex items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink">{m.title}</p>
                <p className="mt-0.5 text-xs text-ink-3">{formatMonthYear(m.milestone_date)} · {CATEGORIES[m.category]}</p>
              </div>
              <button className="icon-btn" onClick={() => openMs(m)} aria-label={`Edit ${m.title}`}><Pencil size={16} /></button>
              <button className="icon-btn hover:!text-danger" onClick={() => removeMs(m)} aria-label={`Delete ${m.title}`}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => !saving && setEditing(null)}
        variant="drawer"
        title={editing === 'new' ? 'Add milestone' : 'Edit milestone'}
        footer={<><button className="btn btn-secondary" onClick={() => setEditing(null)} disabled={saving}>Cancel</button><button type="submit" form="ms-form" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save milestone'}</button></>}
      >
        <form id="ms-form" onSubmit={saveMs} noValidate className="space-y-4">
          <TextField label="Title" required value={form.title} onChange={setF('title')} error={errors.title} data-autofocus />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Date" type="date" required value={form.milestone_date} onChange={setF('milestone_date')} error={errors.milestone_date} />
            <SelectField label="Category" value={form.category} onChange={setF('category')} options={CATEGORY_OPTIONS} />
          </div>
          <TextArea label="Description" rows={3} value={form.description} onChange={setF('description')} />
          <SelectField label="Linked post" value={form.post_id} onChange={setF('post_id')} hint="Optional. Adds a “Read the story” link (shown once the post is published)." options={[{ value: '', label: 'None' }, ...posts.map((p) => ({ value: p.id, label: p.title }))]} />
        </form>
      </Modal>
    </>
  )
}
