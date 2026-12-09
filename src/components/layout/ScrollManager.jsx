import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { usePortfolio } from '../../context/PortfolioContext'

/**
 * Handles scrolling on navigation:
 *  - /#section scrolls to that section (retrying until it has rendered)
 *  - any other navigation starts at the top of the page
 */
export default function ScrollManager() {
  const { pathname, hash, key } = useLocation()
  const { loading } = usePortfolio()

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      return undefined
    }
    const id = decodeURIComponent(hash.slice(1))
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let tries = 0
    let timer
    const tick = () => {
      const el = document.getElementById(id)
      if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
      else if (tries++ < 30) timer = setTimeout(tick, 50)
    }
    tick()
    return () => clearTimeout(timer)
    // `loading` is included so we re-align once skeletons are replaced by real content
  }, [pathname, hash, key, loading])

  return null
}
