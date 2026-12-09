import { supabase, isSupabaseConfigured } from './supabase'

// Privacy-friendly page-view counting: no cookies, no IP storage, honours Do Not Track.
// The database function decides what to keep (see supabase/schema.sql, track_view).
let lastPath = null

/** Visits to /admin set this flag so the owner's own views are never counted. */
export function markOwner() {
  try { localStorage.setItem('pf_owner', '1') } catch { /* storage blocked */ }
}

export function trackView(path) {
  if (!isSupabaseConfigured || path === lastPath) return
  try {
    if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl) return
    if (localStorage.getItem('pf_owner') === '1') return
    const first = lastPath === null
    lastPath = path
    let referrer = null
    if (first && document.referrer) {
      const host = new URL(document.referrer).hostname.replace(/^www\./, '')
      if (host && host !== window.location.hostname.replace(/^www\./, '')) referrer = host
    }
    supabase.rpc('track_view', { p_path: path, p_referrer: referrer }).then(() => {}, () => {})
  } catch { /* never let stats break the site */ }
}
