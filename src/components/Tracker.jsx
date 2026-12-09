import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { markOwner, trackView } from '../lib/analytics'

/** Counts a page view on every public route change. Renders nothing. */
export default function Tracker() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (pathname.startsWith('/admin')) markOwner()
    else trackView(pathname)
  }, [pathname])
  return null
}
