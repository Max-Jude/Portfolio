import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { usePortfolio, defaultProfile } from '../../context/PortfolioContext'
import { useToast } from '../../context/FeedbackContext'
import { PageHeader } from '../../components/ui/Bits'
import { TextField, TextArea, Switch } from '../../components/ui/Field'
import { ImageUpload, FileUpload } from '../../components/ui/ImageUpload'
import CvImport from '../../components/admin/CvImport'
import { isHttpUrl, normalizeUrl } from '../../lib/format'

const FIELDS = [
  'name', 'title', 'introduction', 'about', 'email', 'location', 'github_url', 'linkedin_url',
  'twitter_url', 'website_url', 'profile_image', 'resume_url', 'availability_status', 'availability_text', 'years_experience',
]
const pick = (p) => Object.fromEntries(FIELDS.map((k) => [k, p[k] ?? (k === 'availability_status' ? false : '')]))

export default function AdminProfile() {
  const { profile, demo, refresh } = usePortfolio()
  const toast = useToast()
  const [form, setForm] = useState(() => pick(profile))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const savedKey = JSON.stringify(pick(profile))
  // Reset the form only when the saved profile really changes (not on every background refresh)
  useEffect(() => setForm(pick(profile)), [savedKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = useMemo(() => JSON.stringify(form) !== savedKey, [form, savedKey])
  const set = (k) => (v) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const toRow = (f) => ({
    name: f.name.trim(),
    title: f.title.trim() || null,
    introduction: f.introduction.trim() || null,
    about: f.about.trim() || null,
    email: f.email.trim() || null,
    location: f.location.trim() || null,
    github_url: normalizeUrl(f.github_url),
    linkedin_url: normalizeUrl(f.linkedin_url),
    twitter_url: normalizeUrl(f.twitter_url),
    website_url: normalizeUrl(f.website_url),
    profile_image: f.profile_image || null,
    resume_url: f.resume_url || null,
    availability_status: Boolean(f.availability_status),
    availability_text: f.availability_text.trim() || null,
    years_experience: f.years_experience === '' || f.years_experience == null ? null : Math.max(0, parseInt(f.years_experience, 10) || 0),
  })

  /** Persist the profile row (insert on first save, update afterwards). */
  const persist = async (f) => {
    const row = toRow(f)
    const q = profile.id
      ? supabase.from('profile').update(row).eq('id', profile.id)
      : supabase.from('profile').insert([row])
    const { error } = await q
    if (error) throw error
    await refresh({ silent: true })
  }

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Name is required.'
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Enter a valid email address.'
    for (const k of ['github_url', 'linkedin_url', 'twitter_url', 'website_url']) {
      const v = normalizeUrl(form[k])
      if (v && !isHttpUrl(v)) e[k] = 'Enter a valid link.'
    }
    if (form.years_experience !== '' && !(Number(form.years_experience) >= 0)) e.years_experience = 'Enter a number.'
    return e
  }

  const save = async (ev) => {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) return toast.error('Please fix the highlighted fields.')
    setSaving(true)
    try {
      await persist(form)
      toast.success('Profile saved.')
    } catch (err) {
      toast.error(`Could not save profile: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  /** Uploads are committed immediately so a photo is never lost to a forgotten Save click. */
  const commitFile = (key, successMsg) => async (url) => {
    const next = { ...form, [key]: url }
    setForm(next)
    if (!profile.id) return toast.info('Uploaded. Click “Save profile” to publish it.')
    try {
      await persist(next)
      toast.success(successMsg(url))
    } catch (err) {
      setForm(form)
      toast.error(`Could not save: ${err.message}`)
    }
  }

  return (
    <>
      <PageHeader title="Profile" description="Your public details, photo and résumé." />

      {demo.profile && (
        <div className="mb-6 rounded-xl bg-accent-soft p-4 text-sm text-accent-text">
          You're editing the sample profile. Save it to replace the sample content on your public site.
        </div>
      )}

      <div className="mb-6"><CvImport form={form} onApplyProfile={(patch) => setForm((f) => ({ ...f, ...patch }))} /></div>

      <form onSubmit={save} className="space-y-6" noValidate>
        <section className="card space-y-6 p-6" aria-labelledby="media-title">
          <h2 id="media-title" className="font-display text-lg font-semibold">Photo and résumé</h2>
          <ImageUpload
            label="Profile photo"
            folder="profile"
            crop
            aspect="portrait"
            value={form.profile_image}
            onChange={commitFile('profile_image', (u) => (u ? 'Profile photo updated.' : 'Profile photo removed.'))}
            placeholderText={form.name}
            hint="Shown in your homepage hero. You can drag and zoom to frame it before it uploads."
          />
          <hr className="border-line" />
          <FileUpload
            label="Résumé (PDF)"
            folder="resume"
            value={form.resume_url}
            onChange={commitFile('resume_url', (u) => (u ? 'Résumé uploaded. A download button now appears on your site.' : 'Résumé removed.'))}
            hint="Up to 10 MB. Adds a “Download résumé” button to your hero."
          />
        </section>

        <section className="card space-y-4 p-6" aria-labelledby="basics-title">
          <h2 id="basics-title" className="font-display text-lg font-semibold">Basics</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Full name" required value={form.name} onChange={set('name')} error={errors.name} />
            <TextField label="Job title" value={form.title} onChange={set('title')} placeholder="Full-Stack Software Developer" />
          </div>
          <TextArea label="Hero introduction" rows={3} value={form.introduction} onChange={set('introduction')} hint="One or two sentences shown beside your name." />
          <TextArea label="About" rows={8} value={form.about} onChange={set('about')} hint="Press Enter to start a new paragraph." />
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} />
            <TextField label="Location" value={form.location} onChange={set('location')} placeholder="Ibadan, Nigeria" />
            <TextField label="Years of experience" type="number" min="0" value={form.years_experience} onChange={set('years_experience')} error={errors.years_experience} />
          </div>
        </section>

        <section className="card space-y-4 p-6" aria-labelledby="avail-title">
          <h2 id="avail-title" className="font-display text-lg font-semibold">Availability</h2>
          <Switch
            label="Show availability badge"
            description="A small status badge above your name."
            checked={Boolean(form.availability_status)}
            onChange={set('availability_status')}
          />
          {form.availability_status && (
            <TextField label="Badge text" value={form.availability_text} onChange={set('availability_text')} placeholder={defaultProfile.availability_text} maxLength={60} />
          )}
        </section>

        <section className="card space-y-4 p-6" aria-labelledby="links-title">
          <h2 id="links-title" className="font-display text-lg font-semibold">Links</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="GitHub" value={form.github_url} onChange={set('github_url')} error={errors.github_url} placeholder="https://github.com/username" hint="Also powers the GitHub section." />
            <TextField label="LinkedIn" value={form.linkedin_url} onChange={set('linkedin_url')} error={errors.linkedin_url} placeholder="https://linkedin.com/in/username" />
            <TextField label="X / Twitter" value={form.twitter_url} onChange={set('twitter_url')} error={errors.twitter_url} placeholder="https://x.com/username" />
            <TextField label="Website" value={form.website_url} onChange={set('website_url')} error={errors.website_url} placeholder="https://example.com" />
          </div>
        </section>

        <div className="sticky bottom-0 -mx-4 flex items-center justify-between gap-3 border-t border-line bg-canvas/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:mx-0 lg:rounded-xl lg:border">
          <p className="text-sm text-ink-3">{dirty ? 'You have unsaved changes.' : 'All changes saved.'}</p>
          <div className="flex gap-2">
            <button type="button" className="btn btn-secondary" disabled={!dirty || saving} onClick={() => { setForm(pick(profile)); setErrors({}) }}>Discard</button>
            <button type="submit" className="btn btn-primary" disabled={saving || (!dirty && !demo.profile)}>{saving ? 'Saving…' : 'Save profile'}</button>
          </div>
        </div>
      </form>
    </>
  )
}
