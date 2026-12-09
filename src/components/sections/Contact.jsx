import { useRef, useState } from 'react'
import { Linkedin, Github, Twitter, Globe, Send, CheckCircle2, AlertCircle, Copy, Check, MapPin } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { supabase, isSupabaseConfigured } from '../../lib/supabase'
import { TextField, TextArea } from '../ui/Field'
import Turnstile, { TURNSTILE_SITE_KEY } from '../Turnstile'
import Section from './Section'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EMPTY = { name: '', email: '', subject: '', message: '', website: '' } // `website` is a honeypot
const COOLDOWN_MS = 30_000

export default function Contact() {
  const { profile } = usePortfolio()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle | sending | sent | failed
  const [failMsg, setFailMsg] = useState('')
  const [copied, setCopied] = useState(false)
  const formRef = useRef(null)
  const captchaRef = useRef(null)
  const [token, setToken] = useState('')

  const set = (k) => (v) => {
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Please enter your name.'
    if (!form.email.trim()) e.email = 'Please enter your email address.'
    else if (!EMAIL_RE.test(form.email.trim())) e.email = 'That email address does not look right.'
    if (form.message.trim().length < 10) e.message = 'Please write a message of at least 10 characters.'
    if (TURNSTILE_SITE_KEY && !token) e.captcha = 'Please complete the security check.'
    return e
  }

  const mailtoHref = () =>
    `mailto:${profile.email || ''}?subject=${encodeURIComponent(form.subject || 'Portfolio enquiry')}&body=${encodeURIComponent(
      `${form.message}\n\n${form.name} (${form.email})`
    )}`

  const submit = async (ev) => {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) {
      requestAnimationFrame(() => formRef.current?.querySelector('[aria-invalid="true"]')?.focus())
      return
    }
    if (form.website) {
      // Honeypot filled: behave as if sent, store nothing
      setStatus('sent')
      return
    }
    let last = 0
    try { last = Number(sessionStorage.getItem('contact:last') || 0) } catch { /* ignore */ }
    if (Date.now() - last < COOLDOWN_MS) {
      setStatus('failed')
      setFailMsg('You just sent a message. Please wait a moment before sending another.')
      return
    }
    if (!isSupabaseConfigured) {
      setStatus('failed')
      setFailMsg('The contact form is not connected to a database yet.')
      return
    }

    setStatus('sending')
    const fields = {
      name: form.name.trim().slice(0, 100),
      email: form.email.trim().slice(0, 200),
      subject: form.subject.trim().slice(0, 150) || 'Portfolio enquiry',
      message: form.message.trim().slice(0, 5000),
    }
    let failure = ''
    if (TURNSTILE_SITE_KEY) {
      // Protected path: the server verifies the Turnstile token before storing anything
      const { data, error } = await supabase.functions.invoke('submit-message', { body: { ...fields, token } })
      if (error || !data?.ok) {
        console.error(error || data)
        failure = data?.error || 'Your message could not be sent.'
      }
      captchaRef.current?.reset()
    } else {
      const { error } = await supabase.from('contact_messages').insert([fields])
      if (error) {
        console.error(error)
        failure = 'Your message could not be sent.'
      }
    }
    if (failure) {
      setStatus('failed')
      setFailMsg(failure)
      return
    }
    try { sessionStorage.setItem('contact:last', String(Date.now())) } catch { /* ignore */ }
    setForm(EMPTY)
    setStatus('sent')
  }

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = profile.email
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const links = [
    [profile.linkedin_url, Linkedin, 'LinkedIn'],
    [profile.github_url, Github, 'GitHub'],
    [profile.twitter_url, Twitter, 'X / Twitter'],
    [profile.website_url, Globe, 'Website'],
  ].filter(([h]) => h)

  return (
    <Section id="contact" title="Contact" description="Have a project in mind or an opportunity to discuss? I'd like to hear about it.">
      <div className="grid gap-12 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-2">
          {profile.email && (
            <div>
              <p className="text-sm text-ink-3">Email</p>
              <div className="mt-1 flex items-center gap-1">
                <a href={`mailto:${profile.email}`} className="truncate font-medium text-ink hover:text-accent-text">{profile.email}</a>
                <button onClick={copyEmail} className="icon-btn !size-8 shrink-0" aria-label={copied ? 'Email copied' : 'Copy email address'}>
                  {copied ? <Check size={15} className="text-success" /> : <Copy size={15} />}
                </button>
              </div>
            </div>
          )}
          {profile.location && (
            <div>
              <p className="text-sm text-ink-3">Location</p>
              <p className="mt-1 inline-flex items-center gap-1.5 font-medium text-ink"><MapPin size={15} className="text-ink-3" />{profile.location}</p>
            </div>
          )}
          {links.length > 0 && (
            <div>
              <p className="text-sm text-ink-3">Elsewhere</p>
              <ul className="mt-2 space-y-1.5">
                {links.map(([href, Icon, label]) => (
                  <li key={label}>
                    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-medium text-ink hover:text-accent-text">
                      <Icon size={16} /> {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="lg:col-span-3">
          {status === 'sent' ? (
            <div className="card p-8 text-center" role="status">
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-success-soft text-success"><CheckCircle2 size={24} /></span>
              <h3 className="mt-4 font-display text-xl font-semibold text-ink">Message sent</h3>
              <p className="mx-auto mt-2 max-w-sm text-ink-2">Thanks for reaching out. I'll reply to your email as soon as I can.</p>
              <button className="btn btn-secondary mt-6" onClick={() => setStatus('idle')}>Send another message</button>
            </div>
          ) : (
            <form ref={formRef} onSubmit={submit} noValidate className="card space-y-4 p-6 sm:p-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Name" required value={form.name} onChange={set('name')} error={errors.name} autoComplete="name" maxLength={100} />
                <TextField label="Email" required type="email" value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" maxLength={200} />
              </div>
              <TextField label="Subject" value={form.subject} onChange={set('subject')} maxLength={150} hint="Optional" />
              <TextArea label="Message" required rows={6} value={form.message} onChange={set('message')} error={errors.message} maxLength={5000} />

              {/* Honeypot: hidden from people, tempting to bots */}
              <div className="absolute -left-[9999px]" aria-hidden="true">
                <label>Leave this field empty<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set('website')(e.target.value)} /></label>
              </div>

              {TURNSTILE_SITE_KEY && (
                <div>
                  <Turnstile ref={captchaRef} onToken={(t) => { setToken(t); if (t) setErrors((e) => ({ ...e, captcha: undefined })) }} onUnavailable={() => setErrors((e) => ({ ...e, captcha: 'The security check could not load. Check your connection or email me instead.' }))} />
                  {errors.captcha && <p className="mt-1.5 text-[13px] text-danger" role="alert">{errors.captcha}</p>}
                </div>
              )}

              {status === 'failed' && (
                <div className="flex items-start gap-2.5 rounded-lg bg-danger-soft p-3.5 text-sm text-danger" role="alert">
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  <p>
                    {failMsg}{' '}
                    {profile.email && (
                      <a href={mailtoHref()} className="font-medium underline underline-offset-2">Send it from your email app instead</a>
                    )}
                  </p>
                </div>
              )}

              <button type="submit" className="btn btn-primary btn-lg w-full sm:w-auto" disabled={status === 'sending'}>
                {status === 'sending' ? 'Sending…' : (<><Send size={16} /> Send message</>)}
              </button>
            </form>
          )}
        </div>
      </div>
    </Section>
  )
}
