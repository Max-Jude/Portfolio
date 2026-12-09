export const CATEGORIES = {
  milestone: 'Milestone',
  learning: 'Learning',
  project: 'Project',
  job: 'Career',
  certification: 'Certification',
}
export const CATEGORY_OPTIONS = Object.entries(CATEGORIES).map(([value, label]) => ({ value, label }))

export function slugify(text = '') {
  return String(text)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export function readingMinutes(markdown = '') {
  const words = String(markdown).replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}

export function formatPostDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

// <input type="date"> <-> timestamptz. Stored at local noon so the day never shifts across timezones.
export function dateInputToIso(v) {
  if (!v) return null
  const [y, m, d] = v.split('-').map(Number)
  return new Date(y, m - 1, d, 12).toISOString()
}
export function isoToDateInput(v) {
  if (!v) return ''
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const isScheduled = (post) => post.status === 'published' && post.published_at && new Date(post.published_at) > new Date()

// Columns for list views (no Markdown body)
export const POST_LIST_COLUMNS = 'id, title, slug, excerpt, cover_image, tags, status, is_pinned, seo_title, seo_description, reading_minutes, published_at, created_at, updated_at'

/** Pinned first, then newest first. */
export const sortPosts = (list) =>
  [...list].sort(
    (a, b) =>
      Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned)) ||
      new Date(b.published_at || b.created_at || 0) - new Date(a.published_at || a.created_at || 0)
  )
