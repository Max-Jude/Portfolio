import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast, useConfirm } from '../../context/FeedbackContext'
import { PageSpinner, Badge } from '../../components/ui/Bits'
import { TextField, TextArea, TagInput, Switch } from '../../components/ui/Field'
import { ImageUpload } from '../../components/ui/ImageUpload'
import MarkdownEditor from '../../components/admin/MarkdownEditor'
import { dateInputToIso, isoToDateInput, isScheduled, readingMinutes, slugify } from '../../lib/journey'

const EMPTY = { title: '', slug: '', excerpt: '', content: '', cover_image: '', tags: [], status: 'draft', date: '', is_pinned: false, seo_title: '', seo_description: '' }

export default function JourneyEditor() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const { refresh } = usePortfolio()
  const toast = useToast()
  const confirm = useConfirm()
  const [form, setForm] = useState(EMPTY)
  const [slugTouched, setSlugTouched] = useState(false)
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const saved = useRef(JSON.stringify(EMPTY))
  const dirty = JSON.stringify(form) !== saved.current

  useEffect(() => {
    if (isNew) return undefined
    let active = true
    supabase.from('journey_posts').select('*').eq('id', id).maybeSingle().then(({ data, error }) => {
      if (!active) return
      if (error || !data) {
        toast.error(error ? `Could not load post: ${error.message}` : 'That post no longer exists.')
        navigate('/admin/journey', { replace: true })
        return
      }
      const next = { title: data.title, slug: data.slug, excerpt: data.excerpt || '', content: data.content || '', cover_image: data.cover_image || '', tags: data.tags || [], status: data.status, date: isoToDateInput(data.published_at), is_pinned: Boolean(data.is_pinned), seo_title: data.seo_title || '', seo_description: data.seo_description || '' }
      saved.current = JSON.stringify(next)
      setForm(next)
      setSlugTouched(true)
      setLoading(false)
    })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => {
    if (!dirty) return undefined
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const set = (k) => (v) => {
    setForm((f) => ({ ...f, [k]: v, ...(k === 'title' && !slugTouched ? { slug: slugify(v) } : {}) }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const save = async (status) => {
    const e = {}
    if (!form.title.trim()) e.title = 'Give the post a title.'
    const slug = slugify(form.slug || form.title)
    if (!slug) e.slug = 'Use letters or numbers for the link.'
    if (status === 'published' && !form.content.trim()) e.content = 'Write something before publishing.'
    setErrors(e)
    if (Object.keys(e).length) return toast.error(Object.values(e)[0])

    const published_at = dateInputToIso(form.date) || (status === 'published' ? new Date().toISOString() : null)
    const row = {
      title: form.title.trim(),
      slug,
      excerpt: form.excerpt.trim() || null,
      content: form.content,
      cover_image: form.cover_image || null,
      tags: form.tags,
      status,
      published_at,
      is_pinned: form.is_pinned,
      seo_title: form.seo_title.trim() || null,
      seo_description: form.seo_description.trim() || null,
      reading_minutes: readingMinutes(form.content),
    }
    setSaving(true)
    const q = isNew
      ? supabase.from('journey_posts').insert([row]).select('id').single()
      : supabase.from('journey_posts').update(row).eq('id', id).select('id').single()
    const { data, error } = await q
    setSaving(false)
    if (error) {
      if (error.code === '23505') {
        setErrors({ slug: 'Another post already uses this link.' })
        return toast.error('Another post already uses this link. Change the slug.')
      }
      return toast.error(`Could not save: ${error.message}`)
    }
    const next = { ...form, slug, status, date: isoToDateInput(published_at) }
    saved.current = JSON.stringify(next)
    setForm(next)
    toast.success(status === 'published' ? 'Post published.' : 'Draft saved.')
    refresh({ silent: true })
    if (isNew) navigate(`/admin/journey/${data.id}`, { replace: true })
  }

  const remove = async () => {
    if (!(await confirm({ title: 'Delete post?', message: `“${form.title || 'Untitled'}” will be removed permanently.`, confirmLabel: 'Delete post', danger: true }))) return
    const { error } = await supabase.from('journey_posts').delete().eq('id', id)
    if (error) return toast.error(`Could not delete: ${error.message}`)
    saved.current = JSON.stringify(form)
    toast.success('Post deleted.')
    refresh({ silent: true })
    navigate('/admin/journey', { replace: true })
  }

  const goBack = async (e) => {
    e.preventDefault()
    if (dirty && !(await confirm({ title: 'Discard changes?', message: 'You have unsaved changes that will be lost.', confirmLabel: 'Discard' }))) return
    saved.current = JSON.stringify(form)
    navigate('/admin/journey')
  }

  const published = form.status === 'published'
  const scheduled = useMemo(() => isScheduled({ status: form.status, published_at: dateInputToIso(form.date) }), [form.status, form.date])

  if (loading) return <PageSpinner />

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link to="/admin/journey" onClick={goBack} className="inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink"><ArrowLeft size={15} /> All posts</Link>
        <div className="flex flex-wrap items-center gap-2">
          {dirty && <span className="text-sm text-ink-3">Unsaved changes</span>}
          {!isNew && <Badge tone={scheduled ? 'warn' : published ? 'success' : 'neutral'}>{scheduled ? 'Scheduled' : published ? 'Published' : 'Draft'}</Badge>}
          {published && !scheduled && <a href={`/journey/${form.slug}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm"><ExternalLink size={14} /> View</a>}
          <button className="btn btn-secondary btn-sm" onClick={() => save('draft')} disabled={saving}>{published ? 'Unpublish' : 'Save draft'}</button>
          <button className="btn btn-primary btn-sm" onClick={() => save('published')} disabled={saving}>{saving ? 'Saving…' : published ? 'Update' : 'Publish'}</button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_17rem]">
        <div className="min-w-0 space-y-5">
          <TextField label="Title" value={form.title} onChange={set('title')} error={errors.title} placeholder="What's this post about?" maxLength={160} />
          <MarkdownEditor value={form.content} onChange={set('content')} />
          {errors.content && <p className="text-[13px] text-danger" role="alert">{errors.content}</p>}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
          <div className="card space-y-4 p-4">
            <TextField label="Link (slug)" value={form.slug} onChange={(v) => { setSlugTouched(true); set('slug')(slugify(v)) }} error={errors.slug} hint={`/journey/${form.slug || '…'}`} />
            <TextField label="Publish date" type="date" value={form.date} onChange={set('date')} hint="Optional. A future date schedules the post." />
            <TextArea label="Excerpt" rows={3} value={form.excerpt} onChange={set('excerpt')} maxLength={240} hint="Shown in lists and search results." />
 <Switch label="Pin this story" description="Pinned stories are listed first." checked={form.is_pinned} onChange={set('is_pinned')} />
            <TagInput label="Tags" value={form.tags} onChange={set('tags')} placeholder="React, Career…" hint="Press Enter or comma." />
          </div>
          <div className="card space-y-4 p-4">
            <h2 className="font-display text-sm font-semibold text-ink">Search appearance</h2>
            <TextField label="SEO title" value={form.seo_title} onChange={set('seo_title')} maxLength={70} placeholder={form.title || 'Defaults to the post title'} hint={`${form.seo_title.length}/70`} />
            <TextArea label="SEO description" rows={3} value={form.seo_description} onChange={set('seo_description')} maxLength={160} hint={`${form.seo_description.length}/160. Defaults to the excerpt.`} />
          </div>
          <div className="card p-4">
            <ImageUpload label="Cover image" value={form.cover_image} onChange={set('cover_image')} folder="journey" hint="16:9 works best." />
          </div>
          {!isNew && (
            <button className="btn btn-ghost btn-sm w-full !text-danger" onClick={remove}><Trash2 size={14} /> Delete post</button>
          )}
        </aside>
      </div>
    </>
  )
}
