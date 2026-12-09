import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

const PortfolioContext = createContext(null)

// Sample content so the site never looks empty before Supabase is configured
export const defaultProfile = {
  name: 'Alex Developer',
  title: 'Full-Stack Software Developer',
  introduction:
    'I build reliable, scalable software with clean architecture and modern tools, with a focus on clarity, performance and long-term maintainability.',
  about: `I'm a software developer who enjoys turning complex problems into simple, dependable products. I care about maintainable code, thoughtful system design and software people actually enjoy using.\n\nMy approach emphasizes clarity, performance and long-term maintainability. Whether I'm building full-stack applications, APIs or polished front ends, I aim for quality over quantity.\n\nI work across the stack, from carefully designed interfaces to robust back-end systems and databases.`,
  email: 'hello@example.com',
  github_url: 'https://github.com',
  linkedin_url: 'https://linkedin.com',
  twitter_url: '',
  website_url: '',
  profile_image: null,
  resume_url: null,
  location: 'Remote',
  availability_status: true,
  availability_text: 'Available for new projects',
  years_experience: 5,
}

export const defaultSettings = {
  site_title: '',
  site_description: '',
  show_experience: true,
  show_github: true,
}

const demoProjects = [
  {
    id: 'demo-1',
    title: 'TaskFlow',
    short_description: 'A calm project-management tool with real-time collaboration for small teams.',
    detailed_description:
      'TaskFlow is a full-stack project management application designed for small teams. It focuses on simplicity while providing powerful features like task boards, deadlines and activity feeds.',
    problem_statement: 'Many existing tools are either too complex or too limited for small teams.',
    features: 'Kanban boards\nReal-time updates\nTask assignment and deadlines\nActivity timeline\nDark mode',
    highlights: 'Built with React and Supabase, with an emphasis on performance and a calm, professional interface.',
    category: 'Web App',
    technologies: ['React', 'Supabase', 'Tailwind CSS', 'Framer Motion'],
    github_url: 'https://github.com',
    live_url: null,
    thumbnail_url: null,
    screenshots: [],
    is_featured: true,
    status: 'published',
    completion_date: '2025-11-01',
  },
  {
    id: 'demo-2',
    title: 'Portfolio Platform',
    short_description: 'A database-driven personal site with an admin dashboard and GitHub import.',
    detailed_description:
      'A complete personal developer portfolio with content management, GitHub integration and secure admin access.',
    category: 'Web App',
    technologies: ['React', 'Vite', 'Supabase', 'Tailwind CSS'],
    github_url: 'https://github.com',
    is_featured: true,
    status: 'published',
    completion_date: '2025-12-01',
  },
  {
    id: 'demo-3',
    title: 'API Toolkit',
    short_description: 'Reusable back-end utilities and API patterns for Node services.',
    category: 'Backend',
    technologies: ['Node.js', 'Express', 'PostgreSQL'],
    github_url: 'https://github.com',
    is_featured: false,
    status: 'published',
    completion_date: '2025-09-15',
  },
]

const demoSkills = [
  ['React', 'frontend'], ['Tailwind CSS', 'frontend'], ['Framer Motion', 'frontend'],
  ['JavaScript', 'languages'], ['TypeScript', 'languages'],
  ['Node.js', 'backend'], ['Supabase', 'backend'],
  ['PostgreSQL', 'database'],
  ['Git', 'tools'], ['Vite', 'tools'],
].map(([name, category], i) => ({ id: `demo-skill-${i}`, name, category, sort_order: i }))

const demoExperience = [
  {
    id: 'demo-exp-1', type: 'work', title: 'Senior Software Engineer', organization: 'Northwind Labs',
    location: 'Remote', start_date: '2023-03-01', end_date: null, is_current: true,
    description: 'Lead the web platform team, owning architecture, delivery and mentoring.',
    highlights: 'Cut page load time by 45% with route-level code splitting\nIntroduced a shared design system used by five product teams',
  },
  {
    id: 'demo-exp-2', type: 'work', title: 'Full-Stack Developer', organization: 'Brightside Studio',
    location: 'Lagos', start_date: '2020-06-01', end_date: '2023-02-01', is_current: false,
    description: 'Built and shipped client web applications from prototype to production.',
    highlights: 'Delivered 12 production apps on React and Node\nAutomated deployments, reducing release time from hours to minutes',
  },
  {
    id: 'demo-exp-3', type: 'education', title: 'B.Sc. Computer Science', organization: 'University of Ibadan',
    location: '', start_date: '2015-09-01', end_date: '2019-07-01', is_current: false, description: '', highlights: '',
  },
]

export function PortfolioProvider({ children }) {
  const [profile, setProfile] = useState(defaultProfile)
  const [projects, setProjects] = useState([])
  const [skills, setSkills] = useState([])
  const [experience, setExperience] = useState([])
  const [settings, setSettings] = useState(defaultSettings)
  const [loading, setLoading] = useState(true)
  const [demo, setDemo] = useState({ profile: true, projects: true, skills: true, experience: true })

  const fetchAll = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)

    if (!isSupabaseConfigured) {
      setProfile(defaultProfile)
      setProjects(demoProjects)
      setSkills(demoSkills)
      setExperience(demoExperience)
      setSettings(defaultSettings)
      setDemo({ profile: true, projects: true, skills: true, experience: true })
      setLoading(false)
      return
    }

    try {
      const [p, pr, sk, ex, st] = await Promise.all([
        supabase.from('profile').select('*').order('created_at').limit(1).maybeSingle(),
        supabase
          .from('projects')
          .select('*, project_technologies ( technology )')
          .eq('status', 'published')
          .order('sort_order', { ascending: true })
          .order('completion_date', { ascending: false, nullsFirst: false }),
        supabase.from('skills').select('*').order('category').order('sort_order'),
        supabase
          .from('experience')
          .select('*')
          .order('is_current', { ascending: false })
          .order('start_date', { ascending: false, nullsFirst: false }),
        supabase.from('settings').select('key, value'),
      ])

      const next = { profile: true, projects: true, skills: true, experience: true }

      if (p.data) {
        // A saved profile is used as-is: never mix sample values into real data
        setProfile(p.data)
        next.profile = false
      } else {
        setProfile(defaultProfile)
      }

      if (pr.data && pr.data.length > 0) {
        setProjects(
          pr.data.map((row) => {
            // The `technologies` column is the source of truth; the legacy junction table is merged in.
            const fromColumn = Array.isArray(row.technologies) ? row.technologies : []
            const fromJoin = (row.project_technologies || []).map((t) => t.technology)
            return { ...row, technologies: [...new Set([...fromColumn, ...fromJoin])] }
          })
        )
        next.projects = false
      } else {
        setProjects(demoProjects)
      }

      if (sk.data && sk.data.length > 0) {
        setSkills(sk.data)
        next.skills = false
      } else {
        setSkills(demoSkills)
      }

      if (ex.data && ex.data.length > 0) {
        setExperience(ex.data)
        next.experience = false
      } else {
        setExperience(demoExperience)
      }

      const s = { ...defaultSettings }
      for (const row of st.data || []) s[row.key] = row.value
      setSettings(s)
      setDemo(next)
    } catch (err) {
      console.error('Error fetching portfolio data:', err)
      setProfile(defaultProfile)
      setProjects(demoProjects)
      setSkills(demoSkills)
      setExperience(demoExperience)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  const value = useMemo(
    () => ({
      profile,
      projects,
      skills,
      experience,
      settings,
      loading,
      demo,
      usingDemo: Object.values(demo).some(Boolean),
      refresh: fetchAll,
    }),
    [profile, projects, skills, experience, settings, loading, demo, fetchAll]
  )

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext)
  if (!ctx) throw new Error('usePortfolio must be used within PortfolioProvider')
  return ctx
}
