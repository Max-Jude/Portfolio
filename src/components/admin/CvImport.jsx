import { useRef, useState } from 'react'
import { FileText, Loader2, Sparkles, Check } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast } from '../../context/FeedbackContext'
import { invokeFn } from '../../lib/functions'
import { uploadMedia, validateFile } from '../../lib/storage'
import { monthToDate, formatRange, cn } from '../../lib/format'
import Modal from '../ui/Modal'

const CATS = ['frontend', 'backend', 'languages', 'frameworks', 'database', 'cloud', 'tools', 'design', 'other']
const PROFILE_FIELDS = [
  ['name', 'Name'], ['title', 'Job title'], ['email', 'Email'], ['location', 'Location'],
  ['linkedin_url', 'LinkedIn'], ['github_url', 'GitHub'], ['website_url', 'Website'],
  ['introduction', 'Hero introduction'], ['about', 'About'], ['years_experience', 'Years of experience'],
]
const key = (e) => `${(e.title || '').trim().toLowerCase()}|${(e.organization || '').trim().toLowerCase()}`
const toBase64 = (file) =>
  new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result).split(',')[1])
    r.onerror = () => rej(new Error('Could not read the file.'))
    r.readAsDataURL(file)
  })

function Check_({ checked, onChange, disabled, label }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} disabled={disabled} onClick={onChange}
      className={cn('mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border', checked ? 'border-accent bg-accent text-on-accent' : 'border-line-strong bg-surface', disabled && 'opacity-40')}>
      {checked && <Check size={13} />}
    </button>
  )
}

export default function CvImport({ form, onApplyProfile }) {
  const { refresh, demo } = usePortfolio()
  const toast = useToast()
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [file, setFile] = useState(null)
  const [data, setData] = useState(null)
  const [existing, setExisting] = useState({ exp: new Set(), skills: new Set() })
  const [sel, setSel] = useState({ profile: new Set(), exp: new Set(), skills: new Set() })
  const [useAsResume, setUseAsResume] = useState(true)
  const [applying, setApplying] = useState(false)

  const pick = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const problem = validateFile(f, { types: ['application/pdf'], maxMB: 6 })
    if (problem) return toast.error(problem)
    setBusy(true)
    try {
      const [{ data: result }, ex, sk] = await Promise.all([
        toBase64(f).then((pdf) => invokeFn('cv-import', { pdf })),
        supabase.from('experience').select('title, organization'),
        supabase.from('skills').select('name'),
      ])
      const exp = new Set((ex.data || []).map(key))
      const skills = new Set((sk.data || []).map((s) => s.name.toLowerCase()))
      const d = {
        ...result,
        experience: (result.experience || []).filter((x) => x.title && x.organization),
        skills: (result.skills || []).filter((s) => s.name),
      }
      // Profile: pre-select fields that are empty (or still sample content)
      const profile = new Set(PROFILE_FIELDS.map(([k]) => k).filter((k) => d[k] && (demo.profile || !String(form[k] ?? '').trim())))
      setExisting({ exp, skills })
      setSel({
        profile,
        exp: new Set(d.experience.map((x, i) => (exp.has(key(x)) ? null : i)).filter((i) => i !== null)),
        skills: new Set(d.skills.map((s, i) => (skills.has(s.name.toLowerCase()) ? null : i)).filter((i) => i !== null)),
      })
      setUseAsResume(!form.resume_url)
      setFile(f)
      setData(d)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const flip = (group, v) => setSel((s) => { const n = new Set(s[group]); n.has(v) ? n.delete(v) : n.add(v); return { ...s, [group]: n } })
  const close = () => !applying && (setData(null), setFile(null))

  const apply = async () => {
    setApplying(true)
    try {
      const rows = [...sel.exp].map((i) => data.experience[i]).map((x) => ({
        type: x.type === 'education' ? 'education' : 'work',
        title: x.title.trim(), organization: x.organization.trim(), location: x.location || null,
        start_date: monthToDate(x.start_date), end_date: x.is_current ? null : monthToDate(x.end_date),
        is_current: Boolean(x.is_current), description: x.description || null,
        highlights: Array.isArray(x.highlights) ? x.highlights.join('\n') : null,
      }))
      if (rows.length) {
        const { error } = await supabase.from('experience').insert(rows)
        if (error) throw new Error(`Experience: ${error.message}`)
      }
      const skillRows = [...sel.skills].map((i, n) => ({ name: data.skills[i].name.trim(), category: CATS.includes(data.skills[i].category) ? data.skills[i].category : 'other', sort_order: 100 + n }))
      if (skillRows.length) {
        const { error } = await supabase.from('skills').insert(skillRows)
        if (error) throw new Error(`Skills: ${error.message}`)
      }
      const patch = {}
      for (const k of sel.profile) patch[k] = data[k]
      if (sel.profile.has('years_experience')) patch.years_experience = String(data.years_experience)
      if (useAsResume && file) patch.resume_url = await uploadMedia(file, 'resume')
      await refresh({ silent: true })
      onApplyProfile(patch)
      toast.success(`Added ${rows.length} experience entries and ${skillRows.length} skills. Review the profile fields, then click “Save profile”.`)
      setData(null); setFile(null)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setApplying(false)
    }
  }

  const total = sel.profile.size + sel.exp.size + sel.skills.size
  const expList = (type) => (data?.experience || []).map((x, i) => [x, i]).filter(([x]) => (x.type === 'education') === (type === 'education'))

  return (
    <section className="card flex flex-wrap items-center gap-4 p-6" aria-labelledby="cv-title">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-text"><Sparkles size={20} /></span>
      <div className="min-w-[14rem] flex-1">
        <h2 id="cv-title" className="font-display text-lg font-semibold">Import from your CV</h2>
        <p className="text-sm text-ink-2">Upload a PDF and your details, experience, education and skills are filled in for you to review. Nothing is saved until you confirm.</p>
      </div>
      <button type="button" className="btn btn-primary" onClick={() => input.current?.click()} disabled={busy}>
        {busy ? <><Loader2 size={16} className="animate-spin" /> Reading your CV…</> : <><FileText size={16} /> Choose CV (PDF)</>}
      </button>
      <input ref={input} type="file" accept="application/pdf" className="sr-only" onChange={pick} aria-label="CV file" data-testid="file-cv" />

      <Modal open={Boolean(data)} onClose={close} size="lg" title="Review what was found" description="Untick anything you do not want to add. You can edit everything afterwards."
        footer={<>
          <label className="mr-auto flex items-center gap-2 text-sm text-ink-2"><input type="checkbox" checked={useAsResume} onChange={(e) => setUseAsResume(e.target.checked)} /> Use this PDF as my downloadable résumé</label>
          <button className="btn btn-secondary" onClick={close} disabled={applying}>Cancel</button>
          <button className="btn btn-primary" onClick={apply} disabled={applying || (total === 0 && !useAsResume)}>{applying ? 'Adding…' : `Add selected (${total})`}</button>
        </>}>
        {data && (
          <div className="space-y-7">
            <section aria-label="Profile details">
              <h3 className="mb-2 font-display text-base font-semibold">Profile details</h3>
              <p className="mb-3 text-[13px] text-ink-3">These fill the form below. You still click “Save profile” afterwards.</p>
              <ul className="space-y-2.5">
                {PROFILE_FIELDS.filter(([k]) => data[k]).map(([k, label]) => (
                  <li key={k} className="flex gap-3">
                    <Check_ checked={sel.profile.has(k)} onChange={() => flip('profile', k)} label={`Use ${label}`} />
                    <div className="min-w-0"><p className="text-sm font-medium text-ink">{label}</p><p className="line-clamp-3 whitespace-pre-line text-sm text-ink-2">{String(data[k])}</p></div>
                  </li>
                ))}
              </ul>
            </section>
            {['work', 'education'].map((type) => expList(type).length > 0 && (
              <section key={type} aria-label={type === 'work' ? 'Work experience' : 'Education'}>
                <h3 className="mb-3 font-display text-base font-semibold">{type === 'work' ? 'Work experience' : 'Education'}</h3>
                <ul className="space-y-2.5">
                  {expList(type).map(([x, i]) => {
                    const dup = existing.exp.has(key(x))
                    return (
                      <li key={i} className="flex gap-3">
                        <Check_ checked={sel.exp.has(i)} disabled={dup} onChange={() => flip('exp', i)} label={`Add ${x.title} at ${x.organization}`} />
                        <div className="min-w-0"><p className="text-sm font-medium text-ink">{x.title} <span className="font-normal text-ink-2">· {x.organization}</span>{dup && <span className="ml-2 text-xs text-ink-3">Already added</span>}</p><p className="text-[13px] text-ink-3">{formatRange(monthToDate(x.start_date), monthToDate(x.end_date), x.is_current)}</p></div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
            {data.skills.length > 0 && (
              <section aria-label="Skills">
                <h3 className="mb-3 font-display text-base font-semibold">Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {data.skills.map((s, i) => {
                    const dup = existing.skills.has(s.name.toLowerCase())
                    return (
                      <button key={i} type="button" disabled={dup} aria-pressed={sel.skills.has(i)} onClick={() => flip('skills', i)}
                        className={cn('rounded-md border px-2.5 py-1 text-[13px] font-medium', sel.skills.has(i) ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface text-ink-3', dup && 'opacity-40')}>
                        {s.name}{dup && ' ✓'}
                      </button>
                    )
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </Modal>
    </section>
  )
}
