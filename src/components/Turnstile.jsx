import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

export const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim()

let scriptPromise
function loadScript() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      s.async = true
      s.onload = () => resolve(window.turnstile)
      s.onerror = () => { scriptPromise = null; reject(new Error('Turnstile failed to load')) }
      document.head.appendChild(s)
    })
  }
  return scriptPromise
}

/** Cloudflare Turnstile widget. Calls onToken(token) when solved and onToken('') when it expires or fails. */
const Turnstile = forwardRef(function Turnstile({ onToken, onUnavailable }, ref) {
  const box = useRef(null)
  const id = useRef(null)
  const cb = useRef({ onToken, onUnavailable })
  cb.current = { onToken, onUnavailable }

  useImperativeHandle(ref, () => ({
    reset() {
      cb.current.onToken('')
      if (id.current != null && window.turnstile) window.turnstile.reset(id.current)
    },
  }))

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return undefined
    let active = true
    loadScript()
      .then((ts) => {
        if (!active || !box.current) return
        id.current = ts.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: 'auto',
          callback: (t) => cb.current.onToken(t),
          'expired-callback': () => cb.current.onToken(''),
          'error-callback': () => cb.current.onToken(''),
        })
      })
      .catch(() => cb.current.onUnavailable?.())
    return () => {
      active = false
      if (id.current != null && window.turnstile) window.turnstile.remove(id.current)
      id.current = null
    }
  }, [])

  if (!TURNSTILE_SITE_KEY) return null
  return <div ref={box} className="min-h-[65px]" aria-label="Security check" />
})

export default Turnstile
