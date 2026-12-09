import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Navigate, Link } from 'react-router-dom'
import { Eye, EyeOff, AlertTriangle, ArrowLeft } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '../../lib/supabase'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { TextField } from '../../components/ui/Field'
import { PageSpinner } from '../../components/ui/Bits'

function friendlyAuthError(err) {
  const m = err?.message || ''
  if (/invalid login credentials/i.test(m)) return 'The email or password is incorrect.'
  if (/email not confirmed/i.test(m)) return 'This account has not been confirmed. Confirm it in the Supabase dashboard.'
  if (/invalid path specified/i.test(m)) return 'Supabase rejected the request URL. Check VITE_SUPABASE_URL in .env: it must be just https://your-project.supabase.co (no trailing slash or path). Then restart npm run dev.'
  if (/failed to fetch|network/i.test(m)) return 'Could not reach Supabase. Check your internet connection and .env settings.'
  return m || 'Sign-in failed. Please try again.'
}

export default function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [session, setSession] = useState(null)
  const [checking, setChecking] = useState(true)
  const navigate = useNavigate()
  const location = useLocation()
  useDocumentMeta({ title: 'Admin sign in', noindex: true })

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setChecking(false)
    })
  }, [])

  if (checking) return <div className="bg-canvas"><PageSpinner /></div>
  if (session) return <Navigate to="/admin" replace />

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (err) return setError(friendlyAuthError(err))
    navigate(location.state?.from?.pathname || '/admin', { replace: true })
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink"><ArrowLeft size={15} /> Back to site</Link>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Admin sign in</h1>
        <p className="mt-1.5 text-sm text-ink-2">Sign in to manage your portfolio.</p>

        {!isSupabaseConfigured && (
          <div className="mt-6 flex gap-3 rounded-xl bg-warn-soft p-4 text-sm text-warn" role="alert">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <p>Supabase is not configured. Add <code className="font-mono text-[13px]">VITE_SUPABASE_URL</code> and <code className="font-mono text-[13px]">VITE_SUPABASE_ANON_KEY</code> to your <code className="font-mono text-[13px]">.env</code> file, then restart the dev server.</p>
          </div>
        )}

        <form onSubmit={submit} className="card mt-6 space-y-4 p-6">
          <TextField label="Email" type="email" required autoComplete="username" value={email} onChange={setEmail} placeholder="you@example.com" />
          <div>
            <label htmlFor="admin-password" className="mb-1.5 block text-sm font-medium text-ink">Password<span className="ml-0.5 text-danger" aria-hidden="true">*</span></label>
            <div className="relative">
              <input id="admin-password" type={show ? 'text' : 'password'} required autoComplete="current-password" className="input pr-10" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-1 top-1 icon-btn !size-8" aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          {error && <p className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-danger" role="alert">{error}</p>}
          <button type="submit" disabled={busy} className="btn btn-primary btn-lg w-full">{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <p className="mt-5 text-center text-xs text-ink-3">There is no public registration. Admin users are created in Supabase.</p>
      </div>
    </div>
  )
}
