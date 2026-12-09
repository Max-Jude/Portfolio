import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowRight, Download, Github, Linkedin, MapPin, Twitter, Globe } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import { initials } from '../../lib/format'

const container = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } } }
const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } } }

export default function Hero() {
  const { profile, projects, skills, loading } = usePortfolio()

  const socials = [
    [profile.github_url, Github, 'GitHub'],
    [profile.linkedin_url, Linkedin, 'LinkedIn'],
    [profile.twitter_url, Twitter, 'X / Twitter'],
    [profile.website_url, Globe, 'Website'],
  ].filter(([href]) => href)

  const stats = [
    profile.years_experience > 0 && { value: `${profile.years_experience}+`, label: 'Years of experience' },
    projects.length > 0 && { value: projects.length, label: projects.length === 1 ? 'Project' : 'Projects' },
    skills.length > 0 && { value: skills.length, label: 'Technologies' },
  ].filter(Boolean)

  return (
    <section id="home" className="relative overflow-hidden pt-16" aria-label="Introduction">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 sm:px-8 md:pb-24 md:pt-20 lg:grid-cols-12 lg:gap-8">
        <motion.div className="lg:col-span-7" variants={container} initial="hidden" animate="show">
          {profile.availability_status && profile.availability_text && (
            <motion.p
              variants={item}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1.5 pl-3 pr-4 text-sm text-ink-2"
            >
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex size-2 rounded-full bg-success" />
              </span>
              {profile.availability_text}
            </motion.p>
          )}

          <motion.h1
            variants={item}
            className="mt-6 font-display text-[2.75rem] font-semibold leading-[1.02] tracking-tight text-ink sm:text-6xl lg:text-7xl"
          >
            {loading ? <span className="inline-block h-14 w-72 animate-pulse rounded-lg bg-surface-2" /> : profile.name}
          </motion.h1>

          <motion.p variants={item} className="mt-4 font-display text-xl font-medium text-accent-text sm:text-2xl">
            {profile.title}
          </motion.p>

          <motion.p variants={item} className="mt-5 max-w-xl text-base leading-relaxed text-ink-2 sm:text-lg">
            {profile.introduction}
          </motion.p>

          <motion.div variants={item} className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/#projects" className="btn btn-primary btn-lg">
              View projects <ArrowRight size={16} />
            </Link>
            {profile.resume_url ? (
              <a href={profile.resume_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-lg">
                <Download size={16} /> Download résumé
              </a>
            ) : (
              <Link to="/#contact" className="btn btn-secondary btn-lg">
                Contact me
              </Link>
            )}
          </motion.div>

          <motion.div variants={item} className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-ink-2">
            <div className="-ml-2 flex gap-1">
              {socials.map(([href, Icon, label]) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="icon-btn" aria-label={label}>
                  <Icon size={19} />
                </a>
              ))}
            </div>
            {profile.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={15} className="text-ink-3" /> {profile.location}
              </span>
            )}
          </motion.div>
        </motion.div>

        <motion.div
          className="mx-auto w-full max-w-[19rem] sm:max-w-sm lg:col-span-5 lg:max-w-none lg:pl-8"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.2, ease: 'easeOut' }}
        >
          <div className="relative">
            <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-[2rem] border border-accent/40 sm:translate-x-4 sm:translate-y-4" aria-hidden="true" />
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-line bg-surface-2">
              {profile.profile_image ? (
                <img src={profile.profile_image} alt={`Portrait of ${profile.name}`} className="size-full object-cover" fetchPriority="high" />
              ) : (
                <div
                  className="flex size-full items-center justify-center"
                  style={{ backgroundImage: 'linear-gradient(160deg, var(--accent-soft), var(--surface-2))' }}
                  role="img"
                  aria-label={`${profile.name} monogram`}
                >
                  <span className="font-display text-8xl font-semibold text-accent-text">{initials(profile.name)}</span>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      {stats.length > 0 && !loading && (
        <div className="border-t border-line bg-surface">
          <dl className="mx-auto grid max-w-6xl grid-cols-3 divide-x divide-line px-5 sm:px-8">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col px-3 py-6 first:pl-0 last:pr-0 sm:px-8 sm:first:pl-0">
                <dt className="order-2 mt-0.5 text-[13px] text-ink-3 sm:text-sm">{s.label}</dt>
                <dd className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  )
}
