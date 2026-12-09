import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Github, Linkedin, Mail, Twitter, Globe, ArrowUp } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { buildSections } from '../../lib/sections'

export default function Footer() {
  const { profile, settings, experience, skills, projects, posts, testimonials, certifications, services } = usePortfolio()
  const year = new Date().getFullYear()
  const sections = useMemo(
    () => buildSections({ profile, settings, experience, skills, projects, posts, testimonials, certifications, services }),
    [profile, settings, experience, skills, projects, posts, testimonials, certifications, services]
  )

  const socials = [
    [profile.github_url, Github, 'GitHub'],
    [profile.linkedin_url, Linkedin, 'LinkedIn'],
    [profile.twitter_url, Twitter, 'X / Twitter'],
    [profile.website_url, Globe, 'Website'],
    [profile.email && `mailto:${profile.email}`, Mail, 'Email'],
  ].filter(([href]) => href)

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <p className="font-display text-xl font-semibold tracking-tight text-ink">{profile.name}</p>
            <p className="mt-2 text-sm text-ink-2">{profile.title}</p>
            <div className="mt-5 flex gap-1">
              {socials.map(([href, Icon, label]) => (
                <a
                  key={label}
                  href={href}
                  target={href.startsWith('mailto:') ? undefined : '_blank'}
                  rel="noopener noreferrer"
                  className="icon-btn"
                  aria-label={label}
                >
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>

          <nav aria-label="Footer">
            <ul className="grid grid-cols-2 gap-x-12 gap-y-2.5 text-sm">
              {sections.map((s) => (
                <li key={s.id}>
                  <Link to={`/#${s.id}`} className="text-ink-2 transition-colors hover:text-ink">
                    {s.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-sm text-ink-3">
          <p>© {year} {profile.name}. All rights reserved.</p>
          <Link to="/" className="inline-flex items-center gap-1.5 hover:text-ink" aria-label="Back to top">
            Back to top <ArrowUp size={14} />
          </Link>
        </div>
      </div>
    </footer>
  )
}
