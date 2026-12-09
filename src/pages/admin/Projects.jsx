import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, Eye, EyeOff, Star, ArrowUp, ArrowDown, Search, FolderKanban, ExternalLink } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast, useConfirm } from '../../context/FeedbackContext'
import { PageHeader, Badge, EmptyState, PageSpinner } from '../../components/ui/Bits'
import Modal from '../../components/ui/Modal'
import { TextField, TextArea, SelectField, Switch, TagInput } from '../../components/ui/Field'
import { ImageUpload, GalleryUpload } from '../../components/ui/ImageUpload'
import ProjectVisual from '../../components/ProjectVisual'
import { isHttpUrl, normalizeUrl } from '../../lib/format'
import { ignoreRepo } from '../../lib/github'

const EMPTY = {
  title: '', short_description: '', detailed_description: '', problem_statement: '', features: '', highlights: '',
  category: '', technologies: [], thumbnail_url: '', screenshots: [], github_url: '', live_url: '',
  completion_date: '', is_featured: false, status: 'draft',
}

const byOrder = (a, b) =>
  (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
  String(b.completion_date || '').localeCompare(String(a.completion_date || '')) ||
  String(b.created_at || '').localeCompare(String(a.created_at || ''))

export default function AdminProjects() {
  const { refresh } = usePortfolio()
  const toast = useToast()
  const confirm = useConfirm()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [editing, setEditing] = useState(null) // null | 'new' | project
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const { data, error } = await supabase.from('projects').select('*')
    if (error) toast.error(`Could not load projects: ${error.message}`)
    setProjects((data || []).sort(byOrder))
    setLoading(false)
  }
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const afterChange = async () => {
    await load()
    refresh({ silent: true })
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projects.filter(
      (p) =>
        (statusFilter === 'all' || p.status === statusFilter) &&
        (!q || [p.title, p.category, ...(p.technologies || [])].join(' ').toLowerCase().includes(q))
    )
  }, [projects, query, statusFilter])
  const filtering = query.trim() !== '' || statusFilter !== 'all'

  const openNew = () => {
    setForm(EMPTY)
    setErrors({})
    setEditing('new')
  }
  const openEdit = (p) => {
    setForm({
      ...EMPTY,
      ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, p[k] ?? EMPTY[k]])),
      technologies: Array.isArray(p.technologies) ? p.technologies : [],
      screenshots: Array.isArray(p.screenshots) ? p.screenshots : [],
      completion_date: p.completion_date || '',
    })
    setErrors({})
    setEditing(p)
  }
  const close = () => !saving && setEditing(null)
  const set = (k) => (v) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const save = async (ev) => {
    ev.preventDefault()
    const e = {}
    if (!form.title.trim()) e.title = 'A title is required.'
    for (const k of ['github_url', 'live_url']) {
      const v = normalizeUrl(form[k])
      if (v && !isHttpUrl(v)) e[k] = 'Enter a valid link.'
    }
    setErrors(e)
    if (Object.keys(e).length) return

    const row = {
      title: form.title.trim(),
      short_description: form.short_description.trim() || null,
      detailed_description: form.detailed_description.trim() || null,
      problem_statement: form.problem_statement.trim() || null,
      features: form.features.trim() || null,
      highlights: form.highlights.trim() || null,
      category: form.category.trim() || null,
      technologies: form.technologies,
      thumbnail_url: form.thumbnail_url || null,
      screenshots: form.screenshots,
      github_url: normalizeUrl(form.github_url),
      live_url: normalizeUrl(form.live_url),
      completion_date: form.completion_date || null, // '' is not a valid DATE
      is_featured: form.is_featured,
      status: form.status,
    }

    setSaving(true)
    let error
    if (editing === 'new') {
      const first = projects.length ? Math.min(...projects.map((p) => p.sort_order ?? 0)) - 1 : 0
      ;({ error } = await supabase.from('projects').insert([{ ...row, sort_order: first }]))
    } else {
      ;({ error } = await supabase.from('projects').update(row).eq('id', editing.id))
    }
    setSaving(false)
    if (error) return toast.error(`Could not save project: ${error.message}`)
    toast.success(editing === 'new' ? 'Project created.' : 'Project updated.')
    setEditing(null)
    afterChange()
  }

  const patch = async (p, changes, message) => {
    const { error } = await supabase.from('projects').update(changes).eq('id', p.id)
    if (error) return toast.error(`Could not update project: ${error.message}`)
    toast.success(message)
    afterChange()
  }

  const toggleStatus = (p) =>
    patch(p, { status: p.status === 'published' ? 'draft' : 'published' }, p.status === 'published' ? 'Moved to drafts.' : 'Published.')
  const toggleFeatured = (p) =>
    patch(p, { is_featured: !p.is_featured }, p.is_featured ? 'Removed from featured.' : 'Marked as featured.')

  const remove = async (p) => {
    const ok = await confirm({
      title: 'Delete project?',
      message: `“${p.title}” will be permanently deleted. This cannot be undone.`,
      confirmLabel: 'Delete project',
      danger: true,
    })
    if (!ok) return
    const { error } = await supabase.from('projects').delete().eq('id', p.id)
    if (error) return toast.error(`Could not delete project: ${error.message}`)
    if (p.github_repo_id) await ignoreRepo(p.github_repo_id)
    toast.success('Project deleted.')
    afterChange()
  }

  const move = async (index, dir) => {
    const next = [...projects]
    const j = index + dir
    if (j < 0 || j >= next.length) return
    ;[next[index], next[j]] = [next[j], next[index]]
    const changed = next.map((p, i) => ({ p, i })).filter(({ p, i }) => p.sort_order !== i)
    setProjects(next.map((p, i) => ({ ...p, sort_order: i })))
    const results = await Promise.all(changed.map(({ p, i }) => supabase.from('projects').update({ sort_order: i }).eq('id', p.id)))
    const failed = results.find((r) => r.error)
    if (failed) toast.error(`Could not reorder: ${failed.error.message}`)
    afterChange()
  }

  return (
    <>
      <PageHeader
        title="Projects"
        description="Add, edit and publish the work shown on your site."
        actions={<button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Add project</button>}
      />

      {loading ? (
        <PageSpinner />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Add a project</button>
              <Link to="/admin/github" className="btn btn-secondary">Import from GitHub</Link>
            </div>
          }
        >
          Create a project by hand, or import your repositories from GitHub as drafts.
        </EmptyState>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-3">
            <div className="relative min-w-[14rem] flex-1">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
              <input className="input pl-9" placeholder="Search projects" aria-label="Search projects" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <select className="input !w-auto" aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
            </select>
          </div>

          {visible.length === 0 ? (
            <p className="py-10 text-center text-ink-2">No projects match your search.</p>
          ) : (
            <ul className="card divide-y divide-line overflow-hidden">
              {visible.map((p) => {
                const index = projects.indexOf(p)
                return (
                  <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
                    <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-line"><ProjectVisual project={p} /></div>
                    <div className="min-w-0 flex-1 basis-48">
                      <p className="truncate font-medium text-ink">{p.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <Badge tone={p.status === 'published' ? 'success' : 'neutral'}>{p.status === 'published' ? 'Published' : 'Draft'}</Badge>
                        {p.category && <span className="text-xs text-ink-3">{p.category}</span>}
                      </div>
                    </div>
                    <div className="flex items-center">
                      <button className="icon-btn" onClick={() => move(index, -1)} disabled={filtering || index === 0} aria-label={`Move ${p.title} up`} title={filtering ? 'Clear filters to reorder' : 'Move up'}><ArrowUp size={16} /></button>
                      <button className="icon-btn" onClick={() => move(index, 1)} disabled={filtering || index === projects.length - 1} aria-label={`Move ${p.title} down`} title={filtering ? 'Clear filters to reorder' : 'Move down'}><ArrowDown size={16} /></button>
                      <button className={`icon-btn ${p.is_featured ? '!text-warn' : ''}`} onClick={() => toggleFeatured(p)} aria-label={p.is_featured ? `Unfeature ${p.title}` : `Feature ${p.title}`} aria-pressed={Boolean(p.is_featured)} title={p.is_featured ? 'Featured' : 'Mark as featured'}>
                        <Star size={16} fill={p.is_featured ? 'currentColor' : 'none'} />
                      </button>
                      <button className="icon-btn" onClick={() => toggleStatus(p)} aria-label={p.status === 'published' ? `Unpublish ${p.title}` : `Publish ${p.title}`} title={p.status === 'published' ? 'Unpublish' : 'Publish'}>
                        {p.status === 'published' ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                      {p.status === 'published' && (
                        <Link className="icon-btn" to={`/projects/${p.id}`} target="_blank" aria-label={`View ${p.title} on site`} title="View on site"><ExternalLink size={16} /></Link>
                      )}
                      <button className="icon-btn" onClick={() => openEdit(p)} aria-label={`Edit ${p.title}`} title="Edit"><Pencil size={16} /></button>
                      <button className="icon-btn hover:!text-danger" onClick={() => remove(p)} aria-label={`Delete ${p.title}`} title="Delete"><Trash2 size={16} /></button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={close}
        variant="drawer"
        title={editing === 'new' ? 'New project' : 'Edit project'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={close} disabled={saving}>Cancel</button>
            <button type="submit" form="project-form" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : editing === 'new' ? 'Create project' : 'Save changes'}</button>
          </>
        }
      >
        <form id="project-form" onSubmit={save} noValidate className="space-y-5">
          <TextField label="Title" required value={form.title} onChange={set('title')} error={errors.title} data-autofocus />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Category" value={form.category} onChange={set('category')} placeholder="Web App, Mobile, API…" hint="Used for the filter buttons on your site." />
            <TextField label="Completed" type="month" value={(form.completion_date || '').slice(0, 7)} onChange={(v) => set('completion_date')(v ? `${v}-01` : '')} />
          </div>
          <TextField label="Short description" value={form.short_description} onChange={set('short_description')} maxLength={220} hint="One or two sentences for the project card." />
          <ImageUpload label="Thumbnail" folder="projects" value={form.thumbnail_url} onChange={set('thumbnail_url')} aspect="video" hint="Shown on cards and at the top of the project page. Landscape works best." />
          <TagInput label="Technologies" value={form.technologies} onChange={set('technologies')} placeholder="Type a technology and press Enter" />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Source code link" value={form.github_url} onChange={set('github_url')} error={errors.github_url} placeholder="https://github.com/you/repo" />
            <TextField label="Live demo link" value={form.live_url} onChange={set('live_url')} error={errors.live_url} placeholder="https://example.com" />
          </div>
          <div role="group" aria-label="Case study" className="space-y-5 border-t border-line pt-5">
            <h3 className="font-display text-base font-semibold text-ink">Case study</h3>
            <TextArea label="Overview" rows={4} value={form.detailed_description} onChange={set('detailed_description')} />
            <TextArea label="The problem" rows={3} value={form.problem_statement} onChange={set('problem_statement')} />
            <TextArea label="Key features" rows={4} value={form.features} onChange={set('features')} hint="One feature per line." />
            <TextArea label="Development highlights" rows={3} value={form.highlights} onChange={set('highlights')} />
            <GalleryUpload label="Screenshots" folder="screenshots" value={form.screenshots} onChange={set('screenshots')} hint="Opens in a viewer on the project page." />
          </div>
          <div role="group" aria-label="Visibility" className="space-y-4 border-t border-line pt-5">
            <h3 className="font-display text-base font-semibold text-ink">Visibility</h3>
            <SelectField label="Status" value={form.status} onChange={set('status')} options={[{ value: 'draft', label: 'Draft (hidden from visitors)' }, { value: 'published', label: 'Published' }]} />
            <Switch label="Featured project" description="Featured projects get the large layout at the top of your projects section." checked={form.is_featured} onChange={set('is_featured')} />
          </div>
        </form>
      </Modal>
    </>
  )
}
