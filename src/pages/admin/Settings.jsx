import { useEffect, useState } from 'react'
import { CheckCircle2, XCircle, Loader2, Moon, Sun } from 'lucide-react'
import { supabase, isSupabaseConfigured, MEDIA_BUCKET } from '../../lib/supabase'
import { usePortfolio } from '../../context/PortfolioContext'
import { useTheme } from '../../context/ThemeContext'
import { useToast } from '../../context/FeedbackContext'
import { PageHeader } from '../../components/ui/Bits'
import { TextField, TextArea, Switch } from '../../components/ui/Field'

export default function AdminSettings() {
  const { settings, refresh } = usePortfolio()
  const { theme, setTheme } = useTheme()
  const toast = useToast()
  const [form, setForm] = useState(settings)
  const [saving, setSaving] = useState(false)
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState({ next: '', confirm: '' })
  const [pwError, setPwError] = useState('')
  const [pwBusy, setPwBusy] = useState(false)
  const [checks, setChecks] = useState(null)

  useEffect(() => setForm(settings), [settings])
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email || ''))
  }, [])

  const saveSettings = async (e) => {
    e.preventDefault()
    setSaving(true)
    const rows = ['site_title', 'site_description', 'show_experience', 'show_github', 'show_journey', 'show_certifications', 'show_testimonials', 'show_services', 'github_auto_import'].map((key) => ({ key, value: form[key], updated_at: new Date().toISOString() }))
    const { error } = await supabase.from('settings').upsert(rows, { onConflict: 'key' })
    setSaving(false)
    if (error) return toast.error(`Could not save settings: ${error.message}`)
    await refresh({ silent: true })
    toast.success('Settings saved.')
  }

  const changePassword = async (e) => {
    e.preventDefault()
    setPwError('')
    if (pw.next.length < 8) return setPwError('Use at least 8 characters.')
    if (pw.next !== pw.confirm) return setPwError('The two passwords do not match.')
    setPwBusy(true)
    const { error } = await supabase.auth.updateUser({ password: pw.next })
    setPwBusy(false)
    if (error) return setPwError(error.message)
    setPw({ next: '', confirm: '' })
    toast.success('Password updated.')
  }

  const runChecks = async () => {
    setChecks('running')
    const tables = ['profile', 'projects', 'skills', 'experience', 'settings', 'contact_messages', 'journey_posts', 'journey_milestones', 'testimonials', 'certifications', 'services']
    const results = []
    results.push({ label: 'Supabase credentials in .env', ok: isSupabaseConfigured, hint: 'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then restart the dev server.' })
    const { data: u } = await supabase.auth.getUser()
    results.push({ label: 'Signed in as admin', ok: Boolean(u?.user), hint: 'Sign out and back in.' })
    for (const t of tables) {
      const { error } = await supabase.from(t).select('*', { count: 'exact', head: true })
      const denied = error && /permission denied/i.test(error.message || '')
      results.push({
        label: `Table “${t}”`,
        ok: !error,
        hint: !error ? '' : denied
          ? 'The database role has no access to this table. Run supabase/fix-permissions.sql in the Supabase SQL Editor.'
          : `${error.message || 'Table not reachable'}. Run the latest supabase/schema.sql.`,
      })
    }
    const { error: bucketErr } = await supabase.storage.from(MEDIA_BUCKET).list('', { limit: 1 })
    results.push({ label: `Storage bucket “${MEDIA_BUCKET}”`, ok: !bucketErr, hint: bucketErr ? `${bucketErr.message}. Run the latest supabase/schema.sql to create it.` : '' })
    setChecks(results)
  }

  return (
    <>
      <PageHeader title="Settings" description="Site options, your account and diagnostics." />

      <div className="space-y-6">
        <form onSubmit={saveSettings} className="card space-y-5 p-6" aria-labelledby="site-title">
          <h2 id="site-title" className="font-display text-lg font-semibold">Site</h2>
          <TextField label="Page title" value={form.site_title} onChange={(v) => setForm((f) => ({ ...f, site_title: v }))} placeholder="Your Name – Software Developer" hint="Shown in browser tabs and search results. Leave blank to use your name and job title." maxLength={70} />
          <TextArea label="Search description" rows={2} value={form.site_description} onChange={(v) => setForm((f) => ({ ...f, site_description: v }))} maxLength={160} hint="Up to 160 characters. Leave blank to use your hero introduction." />
          <div className="space-y-4 border-t border-line pt-5">
            <Switch label="Show experience section" description="Work history and education." checked={form.show_experience !== false} onChange={(v) => setForm((f) => ({ ...f, show_experience: v }))} />
            <Switch label="Show GitHub section" description="Live repositories pulled from your GitHub profile." checked={form.show_github !== false} onChange={(v) => setForm((f) => ({ ...f, show_github: v }))} />
            <Switch label="Show My Tech Journey" description="The homepage strip, navigation link and the /journey page." checked={form.show_journey !== false} onChange={(v) => setForm((f) => ({ ...f, show_journey: v }))} />
            <Switch label="Show certifications and awards" description="The Credentials section." checked={form.show_certifications !== false} onChange={(v) => setForm((f) => ({ ...f, show_certifications: v }))} />
            <Switch label="Show testimonials" description="The Kind words section." checked={form.show_testimonials !== false} onChange={(v) => setForm((f) => ({ ...f, show_testimonials: v }))} />
            <Switch label="Show Work with me" description="Services and booking button." checked={form.show_services !== false} onChange={(v) => setForm((f) => ({ ...f, show_services: v }))} />
            <Switch label="Import new GitHub repositories automatically" description="New repos found during sync are added as drafts. Nothing is published without your approval." checked={form.github_auto_import !== false} onChange={(v) => setForm((f) => ({ ...f, github_auto_import: v }))} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save settings'}</button>
        </form>

        <section className="card p-6" aria-labelledby="appearance-title">
          <h2 id="appearance-title" className="font-display text-lg font-semibold">Appearance</h2>
          <p className="mt-1 text-sm text-ink-2">Your theme preference on this device. Visitors can choose their own.</p>
          <div className="mt-4 inline-flex rounded-lg border border-line p-0.5">
            {[['light', Sun, 'Light'], ['dark', Moon, 'Dark']].map(([k, Icon, label]) => (
              <button key={k} onClick={() => setTheme(k)} aria-pressed={theme === k} className={`inline-flex items-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium ${theme === k ? 'bg-accent text-on-accent' : 'text-ink-2 hover:text-ink'}`}>
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>
        </section>

        <form onSubmit={changePassword} className="card space-y-4 p-6" aria-labelledby="account-title">
          <div>
            <h2 id="account-title" className="font-display text-lg font-semibold">Account</h2>
            <p className="mt-1 text-sm text-ink-2">Signed in as <span className="font-medium text-ink">{email || '…'}</span></p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="New password" type="password" autoComplete="new-password" value={pw.next} onChange={(v) => setPw((p) => ({ ...p, next: v }))} />
            <TextField label="Confirm new password" type="password" autoComplete="new-password" value={pw.confirm} onChange={(v) => setPw((p) => ({ ...p, confirm: v }))} />
          </div>
          {pwError && <p className="text-sm text-danger" role="alert">{pwError}</p>}
          <button type="submit" className="btn btn-secondary" disabled={pwBusy || !pw.next}>{pwBusy ? 'Updating…' : 'Update password'}</button>
        </form>

        <section className="card p-6" aria-labelledby="diag-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="diag-title" className="font-display text-lg font-semibold">System check</h2>
              <p className="mt-1 text-sm text-ink-2">Verifies your database tables, storage bucket and sign-in.</p>
            </div>
            <button className="btn btn-secondary" onClick={runChecks} disabled={checks === 'running'}>
              {checks === 'running' && <Loader2 size={15} className="animate-spin" />} Run check
            </button>
          </div>
          {Array.isArray(checks) && (
            <ul className="mt-4 divide-y divide-line" aria-label="Check results">
              {checks.map((c) => (
                <li key={c.label} className="flex items-start gap-3 py-2.5 text-sm">
                  {c.ok ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-success" /> : <XCircle size={17} className="mt-0.5 shrink-0 text-danger" />}
                  <div>
                    <p className="text-ink">{c.label}</p>
                    {!c.ok && c.hint && <p className="mt-0.5 text-ink-2">{c.hint}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
