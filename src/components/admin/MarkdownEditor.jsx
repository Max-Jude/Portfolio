import { useRef, useState } from 'react'
import { Bold, Code, Heading2, ImagePlus, Italic, Link2, List, ListOrdered, Loader2, Quote, SquareCode } from 'lucide-react'
import { useToast } from '../../context/FeedbackContext'
import { IMAGE_TYPES, uploadImage } from '../../lib/storage'
import { cn } from '../../lib/format'
import Markdown from '../Markdown'

const altFrom = (name = '') => name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'image'

/** Markdown textarea with a toolbar, live preview, and image upload (button, paste or drop). */
export default function MarkdownEditor({ value, onChange, folder = 'journey', label = 'Content', rows = 22 }) {
  const toast = useToast()
  const ref = useRef(null)
  const fileRef = useRef(null)
  const [tab, setTab] = useState('write')
  const [uploading, setUploading] = useState(0)

  const setValue = (next, selStart, selEnd = selStart) => {
    onChange(next)
    requestAnimationFrame(() => {
      const el = ref.current
      if (!el) return
      el.focus()
      el.setSelectionRange(selStart, selEnd)
    })
  }

  const wrap = (before, after = before, placeholder = 'text') => {
    const el = ref.current
    const { selectionStart: s, selectionEnd: e } = el
    const picked = value.slice(s, e) || placeholder
    setValue(value.slice(0, s) + before + picked + after + value.slice(e), s + before.length, s + before.length + picked.length)
  }

  const prefixLines = (fn) => {
    const el = ref.current
    const { selectionStart: s, selectionEnd: e } = el
    const start = value.lastIndexOf('\n', s - 1) + 1
    const endIdx = value.indexOf('\n', e)
    const end = endIdx === -1 ? value.length : endIdx
    const block = value.slice(start, end).split('\n').map(fn).join('\n')
    setValue(value.slice(0, start) + block + value.slice(end), start, start + block.length)
  }

  const insertAtCursor = (text) => {
    const el = ref.current
    const pos = el ? el.selectionStart : value.length
    const end = el ? el.selectionEnd : value.length
    setValue(value.slice(0, pos) + text + value.slice(end), pos + text.length)
  }

  const upload = async (files) => {
    const images = files.filter((f) => IMAGE_TYPES.includes(f.type))
    if (!images.length) return toast.error('Only JPG, PNG, WebP or GIF images can be added.')
    setUploading((n) => n + images.length)
    for (const file of images) {
      try {
        const url = await uploadImage(file, folder)
        insertAtCursor(`\n\n![${altFrom(file.name)}](${url})\n\n`)
      } catch (err) {
        toast.error(`${file.name}: ${err.message}`)
      } finally {
        setUploading((n) => n - 1)
      }
    }
  }

  const addLink = () => {
    const el = ref.current
    const picked = value.slice(el.selectionStart, el.selectionEnd) || 'link text'
    const s = el.selectionStart
    const md = `[${picked}](https://)`
    setValue(value.slice(0, s) + md + value.slice(el.selectionEnd), s + picked.length + 3, s + md.length - 1)
  }

  const onKeyDown = (e) => {
    if (!(e.ctrlKey || e.metaKey)) return
    const k = e.key.toLowerCase()
    if (k === 'b') { e.preventDefault(); wrap('**') }
    else if (k === 'i') { e.preventDefault(); wrap('*') }
    else if (k === 'k') { e.preventDefault(); addLink() }
  }

  const onPaste = (e) => {
    const files = [...(e.clipboardData?.files || [])]
    if (files.some((f) => f.type.startsWith('image/'))) {
      e.preventDefault()
      upload(files)
    }
  }
  const onDrop = (e) => {
    const files = [...(e.dataTransfer?.files || [])]
    if (files.length) {
      e.preventDefault()
      upload(files)
    }
  }

  let n = 0
  const tools = [
    [Heading2, 'Heading', () => prefixLines((l) => (l.startsWith('## ') ? l.slice(3) : `## ${l.replace(/^#+\s*/, '')}`))],
    [Bold, 'Bold (Ctrl+B)', () => wrap('**')],
    [Italic, 'Italic (Ctrl+I)', () => wrap('*')],
    [Link2, 'Link (Ctrl+K)', addLink],
    [Code, 'Inline code', () => wrap('`', '`', 'code')],
    [SquareCode, 'Code block', () => wrap('\n```\n', '\n```\n', 'code')],
    [Quote, 'Quote', () => prefixLines((l) => (l.startsWith('> ') ? l.slice(2) : `> ${l}`))],
    [List, 'Bulleted list', () => prefixLines((l) => (l.startsWith('- ') ? l.slice(2) : `- ${l}`))],
    [ListOrdered, 'Numbered list', () => prefixLines((l) => (/^\d+\.\s/.test(l) ? l.replace(/^\d+\.\s/, '') : `${++n}. ${l}`))],
  ]

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-sm font-medium text-ink">{label}</span>
        <div className="inline-flex rounded-lg border border-line p-0.5" role="tablist" aria-label="Editor mode">
          {['write', 'preview'].map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn('rounded-md px-3 py-1 text-[13px] font-medium capitalize', tab === t ? 'bg-accent text-on-accent' : 'text-ink-2 hover:text-ink')}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-line-strong bg-surface focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/30">
        {tab === 'write' ? (
          <>
            <div className="flex flex-wrap items-center gap-0.5 border-b border-line p-1.5">
              {tools.map(([Icon, title, action]) => (
                <button key={title} type="button" className="icon-btn !size-8" title={title} aria-label={title} onClick={action}>
                  <Icon size={16} />
                </button>
              ))}
              <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
              <button type="button" className="icon-btn !size-8" title="Upload image" aria-label="Upload image" onClick={() => fileRef.current?.click()}>
                {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
              </button>
              {uploading > 0 && <span className="ml-1 text-xs text-ink-3">Uploading…</span>}
            </div>
            <textarea
              ref={ref}
              value={value}
              rows={rows}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
              onDrop={onDrop}
              onDragOver={(e) => e.preventDefault()}
              spellCheck
              aria-label={label}
              placeholder="Write in Markdown. Paste or drop images to upload them."
              className="block w-full resize-y rounded-b-lg bg-transparent p-4 font-mono text-[14px] leading-relaxed text-ink outline-none placeholder:text-ink-3"
            />
          </>
        ) : (
          <div className="min-h-[24rem] p-5 sm:p-8">
            {value.trim() ? <Markdown>{value}</Markdown> : <p className="text-ink-3">Nothing to preview yet.</p>}
          </div>
        )}
      </div>
      <input
        ref={fileRef}
        type="file"
        multiple
        accept={IMAGE_TYPES.join(',')}
        className="sr-only"
        aria-label="Upload images into the post"
        onChange={(e) => {
          const files = [...(e.target.files || [])]
          e.target.value = ''
          if (files.length) upload(files)
        }}
      />
      <p className="mt-1.5 text-[13px] text-ink-3">Markdown: # headings, **bold**, *italic*, `code`, lists, quotes, tables, links and images.</p>
    </div>
  )
}
