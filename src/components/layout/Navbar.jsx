import { useState, useEffect, useMemo } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, Moon, Sun } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { usePortfolio } from '../../context/PortfolioContext'
import { useScrollSpy } from '../../hooks/useScrollSpy'
import { buildSections } from '../../lib/sections'
import { cn } from '../../lib/format'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { theme, toggleTheme } = useTheme()
  const { profile, settings, experience, skills, projects, posts, testimonials, certifications, services } = usePortfolio()
  const { pathname, key } = useLocation()
  const isHome = pathname === '/'

  const sections = useMemo(
    () => buildSections({ profile, settings, experience, skills, projects, posts, testimonials, certifications, services }),
    [profile, settings, experience, skills, projects, posts, testimonials, certifications, services]
  )
  const links = sections.filter((s) => s.id !== 'contact' && s.nav !== false)
  const active = useScrollSpy(sections.map((s) => s.id), isHome)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => setOpen(false), [pathname, key])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const first = (profile.name || 'Portfolio').split(' ')[0]
  const themeLabel = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300',
        scrolled || open ? 'border-b border-line bg-canvas/85 backdrop-blur-lg' : 'border-b border-transparent'
      )}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8" aria-label="Main">
        <Link to="/" className="group flex items-center gap-2.5" aria-label={`${profile.name || 'Home'} – home`}>
          <span className="flex size-8 items-center justify-center rounded-lg bg-accent font-display text-sm font-bold text-on-accent">
            {(first[0] || 'P').toUpperCase()}
          </span>
          <span className="font-display text-[17px] font-semibold tracking-tight text-ink">{first}</span>
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <li key={l.id}>
              <Link
                to={`/#${l.id}`}
                aria-current={active === l.id ? 'true' : undefined}
                className={cn(
                  'relative rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active === l.id ? 'text-ink' : 'text-ink-2 hover:text-ink'
                )}
              >
                {l.label}
                {active === l.id && (
                  <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-accent" aria-hidden="true" />
                )}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1.5">
          <button onClick={toggleTheme} className="icon-btn" aria-label={themeLabel} title={themeLabel}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <Link to="/#contact" className="btn btn-primary btn-sm ml-1 hidden md:inline-flex">
            Get in touch
          </Link>
          <button
            onClick={() => setOpen((o) => !o)}
            className="icon-btn md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="border-t border-line bg-canvas px-5 pb-5 pt-2 md:hidden"
          >
            <ul>
              {links.map((l) => (
                <li key={l.id}>
                  <Link
                    to={`/#${l.id}`}
                    className={cn(
                      'block border-b border-line py-3.5 font-display text-xl font-medium',
                      active === l.id ? 'text-accent-text' : 'text-ink'
                    )}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <Link to="/#contact" className="btn btn-primary btn-lg mt-5 w-full">
              Get in touch
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
