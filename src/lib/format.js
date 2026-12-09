export const cn = (...parts) => parts.filter(Boolean).join(' ')

// Parse 'YYYY-MM-DD' as a LOCAL date. new Date('2025-11-01') is UTC and shows the
// previous month in timezones behind UTC.
export function parseDate(value) {
  if (!value) return null
  if (value instanceof Date) return value
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(String(value))
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3] || 1))
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

export function formatMonthYear(value, long = false) {
  const d = parseDate(value)
  if (!d) return ''
  return d.toLocaleDateString('en-US', { month: long ? 'long' : 'short', year: 'numeric' })
}

export function formatRange(start, end, current) {
  const s = formatMonthYear(start)
  const e = current ? 'Present' : formatMonthYear(end)
  if (s && e) return `${s} – ${e}`
  return s || e || ''
}

export function formatDateTime(value) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
}

export function timeAgo(value) {
  const d = new Date(value)
  const s = Math.round((Date.now() - d.getTime()) / 1000)
  if (Number.isNaN(s)) return ''
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`
  return formatMonthYear(d)
}

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '?'

export function hueFrom(str = '') {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360
  return h
}

export const toLines = (text) =>
  Array.isArray(text)
    ? text
    : String(text || '')
        .split('\n')
        .map((l) => l.replace(/^[-•*]\s*/, '').trim())
        .filter(Boolean)

export const toParagraphs = (text) =>
  String(text || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)

export function normalizeUrl(value) {
  const v = (value || '').trim()
  if (!v) return null
  return /^https?:\/\//i.test(v) ? v : `https://${v}`
}

export function githubUsername(url) {
  try {
    const u = new URL(url)
    if (!/(^|\.)github\.com$/i.test(u.hostname)) return null
    return u.pathname.split('/').filter(Boolean)[0] || null
  } catch {
    return null
  }
}

export function prettyRepoName(name = '') {
  return name
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim()
}

// <input type="month"> uses 'YYYY-MM'; the DB column is a full date.
export const monthToDate = (v) => (v ? `${v}-01` : null)
export const dateToMonth = (v) => (v ? String(v).slice(0, 7) : '')

export const isHttpUrl = (v) => /^https?:\/\/\S+\.\S+/i.test(v || '')
