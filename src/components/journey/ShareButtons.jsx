import { useState } from 'react'
import { Check, Link2, Linkedin, MessageCircle, Share2, Twitter } from 'lucide-react'

/** Share a story: LinkedIn, X, WhatsApp, copy link, and the device share sheet when available. */
export default function ShareButtons({ title, url }) {
  const [copied, setCopied] = useState(false)
  const link = url || (typeof window !== 'undefined' ? window.location.href : '')
  const u = encodeURIComponent(link)
  const t = encodeURIComponent(title || '')

  const items = [
    [Linkedin, 'LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    [Twitter, 'X', `https://twitter.com/intent/tweet?text=${t}&url=${u}`],
    [MessageCircle, 'WhatsApp', `https://wa.me/?text=${t}%20${u}`],
  ]

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      window.prompt('Copy this link', link)
    }
  }
  const native = () => navigator.share?.({ title, url: link }).catch(() => {})

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Share this story">
      <span className="mr-1 text-sm font-medium text-ink-2">Share</span>
      {items.map(([Icon, label, href]) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" aria-label={`Share on ${label}`}>
          <Icon size={14} /> {label}
        </a>
      ))}
      <button type="button" onClick={copy} className="btn btn-secondary btn-sm" aria-live="polite">
        {copied ? <Check size={14} /> : <Link2 size={14} />} {copied ? 'Copied' : 'Copy link'}
      </button>
      {typeof navigator !== 'undefined' && navigator.share && (
        <button type="button" onClick={native} className="btn btn-ghost btn-sm" aria-label="Share via device"><Share2 size={14} /></button>
      )}
    </div>
  )
}
