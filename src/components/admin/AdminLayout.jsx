import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, FolderKanban, Wrench, User, MessageSquare, Github, Settings,
  LogOut, ExternalLink, Menu, X, Briefcase, Moon, Sun, BookOpen, Quote, Award, HandCoins,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useTheme } from '../../context/ThemeContext'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { cn } from '../../lib/format'

const navItems = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard, end: true },
  { name: 'Profile', href: '/admin/profile', icon: User },
  { name: 'Projects', href: '/admin/projects', icon: FolderKanban },
  { name: 'Experience', href: '/admin/experience', icon: Briefcase },
  { name: 'Journey', href: '/admin/journey', icon: BookOpen },
  { name: 'Testimonials', href: '/admin/testimonials', icon: Quote },
  { name: 'Credentials', href: '/admin/credentials', icon: Award },
  { name: 'Work with me', href: '/admin/services', icon: HandCoins },
  { name: 'Skills', href: '/admin/skills', icon: Wrench },
  { name: 'Messages', href: '/admin/messages', icon: MessageSquare, badge: true },
  { name: 'GitHub import', href: '/admin/github', icon: Github },
  { name: 'Settings', href: '/admin/settings', icon: Settings },
]

export default function AdminLayout() {
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()
  useDocumentMeta({ title: 'Admin', noindex: true })

  const refreshUnread = useCallback(async () => {
    const { count } = await supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('read', false)
    setUnread(count || 0)
  }, [])

  useEffect(() => {
    refreshUnread()
  }, [refreshUnread])

  useEffect(() => setOpen(false), [location.pathname])

  const signOut = async () => {
    await supabase.auth.signOut()
    navigate('/admin/login', { replace: true })
  }

  const current = navItems.find((n) => (n.end ? location.pathname === n.href : location.pathname.startsWith(n.href)))

  return (
    <div className="min-h-screen bg-canvas text-ink lg:grid lg:grid-cols-[16rem_1fr]">
      {open && <div className="fixed inset-0 z-30 bg-ink/50 lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-surface transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
        aria-label="Admin"
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <span className="font-display text-lg font-semibold tracking-tight">Portfolio admin</span>
          <button className="icon-btn lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {navItems.map(({ name, href, icon: Icon, end, badge }) => (
            <NavLink
              key={href}
              to={href}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive ? 'bg-accent-soft text-accent-text' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
                )
              }
            >
              <Icon size={17} />
              <span className="flex-1">{name}</span>
              {badge && unread > 0 && (
                <span className="rounded-full bg-accent px-1.5 py-0.5 text-[11px] font-semibold leading-none text-on-accent" aria-label={`${unread} unread`}>
                  {unread}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-0.5 border-t border-line p-3">
          <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-2 hover:bg-surface-2 hover:text-ink">
            <ExternalLink size={17} /> View site
          </a>
          <button onClick={toggleTheme} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-2 hover:bg-surface-2 hover:text-ink">
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />} {theme === 'dark' ? 'Light theme' : 'Dark theme'}
          </button>
          <button onClick={signOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-2 hover:bg-surface-2 hover:text-ink">
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-canvas/90 px-4 backdrop-blur lg:hidden">
          <button className="icon-btn -ml-2" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}><Menu size={20} /></button>
          <span className="font-display font-semibold">{current?.name || 'Admin'}</span>
        </header>
        <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <Outlet context={{ refreshUnread }} />
        </main>
      </div>
    </div>
  )
}
