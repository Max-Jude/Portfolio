import { useRef, useState } from 'react'
import { Camera, ImagePlus, Loader2, Trash2, Upload, X } from 'lucide-react'
import { useToast } from '../../context/FeedbackContext'
import { IMAGE_TYPES, uploadImage, uploadMedia, validateFile } from '../../lib/storage'
import { cn, initials } from '../../lib/format'
import ImageCropper from './ImageCropper'

const ACCEPT = IMAGE_TYPES.join(',')

/** Single image. With `crop`, opens the position/zoom editor first (used for the profile photo). */
export function ImageUpload({ value, onChange, folder, label, hint, crop = false, aspect = 'video', placeholderText }) {
  const toast = useToast()
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState(null)

  const shape = { video: 'aspect-video', portrait: 'aspect-[4/5]', square: 'aspect-square' }[aspect]

  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const problem = validateFile(file)
    if (problem) return toast.error(problem)
    if (crop && file.type !== 'image/gif') return setPending(file)
    setBusy(true)
    try {
      onChange(await uploadImage(file, folder))
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const uploadCropped = async (blob) => {
    try {
      onChange(await uploadMedia(blob, folder))
      setPending(null)
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div>
      {label && <p className="mb-1.5 text-sm font-medium text-ink">{label}</p>}
      <div className="flex items-start gap-4">
        <div className={cn('relative w-36 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-2', shape)}>
          {value ? (
            <img src={value} alt="" className="size-full object-cover" />
          ) : (
            <div className="flex size-full items-center justify-center text-ink-3">
              {placeholderText ? <span className="font-display text-3xl font-semibold">{initials(placeholderText)}</span> : <ImagePlus size={24} />}
            </div>
          )}
          {busy && (
            <div className="absolute inset-0 flex items-center justify-center bg-surface/70">
              <Loader2 className="animate-spin text-accent-text" size={22} />
            </div>
          )}
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => inputRef.current?.click()} disabled={busy}>
              {crop ? <Camera size={14} /> : <Upload size={14} />}
              {value ? 'Replace' : 'Upload'}
            </button>
            {value && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange('')} disabled={busy}>
                <Trash2 size={14} /> Remove
              </button>
            )}
          </div>
          <p className="max-w-xs text-[13px] text-ink-3">{hint || 'JPG, PNG, WebP or GIF up to 8 MB.'}</p>
        </div>
        <input ref={inputRef} type="file" accept={ACCEPT} className="sr-only" onChange={pick} aria-label={`${label || 'Image'} file`} data-testid={`file-${folder}`} />
      </div>
      {crop && (
        <ImageCropper
          file={pending}
          aspect={aspect === 'portrait' ? 4 / 5 : aspect === 'square' ? 1 : 16 / 9}
          onCancel={() => setPending(null)}
          onConfirm={uploadCropped}
        />
      )}
    </div>
  )
}

/** Multiple images (screenshots). */
export function GalleryUpload({ value = [], onChange, folder, label, hint }) {
  const toast = useToast()
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)

  const pick = async (e) => {
    const files = [...(e.target.files || [])]
    e.target.value = ''
    if (!files.length) return
    setBusy(true)
    const added = []
    for (const file of files) {
      try {
        added.push(await uploadImage(file, folder))
      } catch (err) {
        toast.error(`${file.name}: ${err.message}`)
      }
    }
    if (added.length) onChange([...value, ...added])
    setBusy(false)
  }

  return (
    <div>
      {label && <p className="mb-1.5 text-sm font-medium text-ink">{label}</p>}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {value.map((src, i) => (
          <div key={src} className="group relative aspect-video overflow-hidden rounded-lg border border-line bg-surface-2">
            <img src={src} alt={`Screenshot ${i + 1}`} className="size-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(value.filter((s) => s !== src))}
              className="absolute right-1 top-1 rounded-md bg-ink/70 p-1 text-canvas opacity-100 transition hover:bg-danger sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
              aria-label={`Remove screenshot ${i + 1}`}
            >
              <X size={12} />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="flex aspect-video items-center justify-center rounded-lg border border-dashed border-line-strong text-ink-3 transition-colors hover:border-accent hover:text-accent-text disabled:opacity-60"
          aria-label="Add screenshots"
        >
          {busy ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
        </button>
      </div>
      {hint && <p className="mt-1.5 text-[13px] text-ink-3">{hint}</p>}
      <input ref={inputRef} type="file" multiple accept={ACCEPT} className="sr-only" onChange={pick} aria-label="Screenshot files" data-testid="file-screenshots" />
    </div>
  )
}

/** PDF upload (résumé). */
export function FileUpload({ value, onChange, folder, label, hint, accept = 'application/pdf', types = ['application/pdf'], maxMB = 10 }) {
  const toast = useToast()
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)

  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const problem = validateFile(file, { types, maxMB })
    if (problem) return toast.error(problem)
    setBusy(true)
    try {
      onChange(await uploadMedia(file, folder))
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      {label && <p className="mb-1.5 text-sm font-medium text-ink">{label}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => inputRef.current?.click()} disabled={busy}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          {value ? 'Replace file' : 'Upload file'}
        </button>
        {value && (
          <>
            <a className="btn btn-ghost btn-sm" href={value} target="_blank" rel="noopener noreferrer">View current</a>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange('')}>
              <Trash2 size={14} /> Remove
            </button>
          </>
        )}
      </div>
      {hint && <p className="mt-1.5 text-[13px] text-ink-3">{hint}</p>}
      <input ref={inputRef} type="file" accept={accept} className="sr-only" onChange={pick} aria-label={`${label || 'File'} file`} data-testid={`file-${folder}`} />
    </div>
  )
}
