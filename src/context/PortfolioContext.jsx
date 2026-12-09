import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { POST_LIST_COLUMNS, sortPosts } from '../lib/journey'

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
  show_journey: true,
  show_testimonials: true,
  show_certifications: true,
  show_services: true,
  booking_url: '',
  booking_label: '',
  services_intro: '',
  github_auto_import: true,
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

const demoPosts = [
  {
    id: 'demo-post-1', slug: 'why-i-started-writing', title: 'Why I started writing about my tech journey',
    excerpt: 'Notes on learning in public, and what I hope to get out of it.',
    cover_image: null, tags: ['Career', 'Learning'], status: 'published', is_pinned: true, reading_minutes: 1, published_at: '2026-11-20T12:00:00Z',
    content: "## Learning in public\n\nWriting forces me to understand things properly. If I can explain it, I probably get it.\n\n### What to expect\n\n- What I'm learning and why\n- Mistakes, and what they taught me\n- Projects from first idea to shipped\n\n> The best way to learn is to build, and the second best is to write about building.\n\n```js\nconst journey = ['learn', 'build', 'write', 'repeat']\n```\n",
  },
  {
    id: 'demo-post-2', slug: 'shipping-my-first-fullstack-app', title: 'Shipping my first full-stack app',
    excerpt: 'What went wrong, what went right, and what I would do differently.',
    cover_image: null, tags: ['Projects', 'React'], status: 'published', published_at: '2026-10-05T12:00:00Z',
    content: "Shipping taught me more than any tutorial. Here is the short version.\n\n## Lessons\n\n1. Start smaller than you think\n2. Deploy on day one\n3. Write things down\n",
  },
]

const demoMilestones = [
  { id: 'demo-ms-1', title: 'Wrote my first line of code', description: 'A tiny script that printed my name, and I was hooked.', milestone_date: '2019-09-01', category: 'learning', post_id: null },
  { id: 'demo-ms-2', title: 'Shipped my first full-stack app', description: 'React front end, Node API, deployed for real users.', milestone_date: '2021-04-01', category: 'project', post_id: 'demo-post-2' },
  { id: 'demo-ms-3', title: 'Joined my first engineering team', description: '', milestone_date: '2023-03-01', category: 'job', post_id: null },
]

const demoTestimonials = [
  { id: 'demo-t-1', author_name: 'Amara Okafor', author_role: 'Product Lead', company: 'Northwind Labs', quote: 'Reliable, thoughtful and fast. They took a vague idea and shipped something our customers genuinely love, and made the whole process feel calm.', avatar_url: null, source_url: '', is_published: true, sort_order: 0 },
  { id: 'demo-t-2', author_name: 'Daniel Mensah', author_role: 'Founder', company: 'Brightside Studio', quote: 'One of the clearest communicators I have worked with. Deadlines met, code easy to maintain.', avatar_url: null, source_url: '', is_published: true, sort_order: 1 },
  { id: 'demo-t-3', author_name: 'Sofia Reyes', author_role: 'Engineering Manager', company: 'Kite', quote: 'Raised the quality bar for the whole team and mentored two juniors along the way.', avatar_url: null, source_url: '', is_published: true, sort_order: 2 },
]

const demoCertifications = [
  { id: 'demo-c-1', kind: 'certification', title: 'AWS Certified Developer – Associate', issuer: 'Amazon Web Services', issued_date: '2024-05-01', expires_date: '2027-05-01', credential_id: '', credential_url: '' },
  { id: 'demo-c-2', kind: 'certification', title: 'Meta Front-End Developer Certificate', issuer: 'Coursera', issued_date: '2022-08-01', expires_date: null, credential_id: '', credential_url: '' },
  { id: 'demo-c-3', kind: 'award', title: 'Hackathon Winner, Best Developer Tool', issuer: 'Lagos Tech Week', issued_date: '2023-10-01', expires_date: null, credential_id: '', credential_url: '' },
]

const demoServices = [
  { id: 'demo-s-1', title: 'Web application development', icon: 'code', price_text: 'From $2,500', description: 'End-to-end builds, from first prototype to a production-ready product.', features: 'React and Node/Supabase stack\nClean, tested, documented code\nDeployment and handover', is_active: true, sort_order: 0 },
  { id: 'demo-s-2', title: 'Performance and code review', icon: 'wrench', price_text: 'From $600', description: 'A focused audit of your app with a prioritised list of fixes.', features: 'Speed and accessibility audit\nArchitecture feedback\nActionable written report', is_active: true, sort_order: 1 },
  { id: 'demo-s-3', title: 'Technical mentoring', icon: 'message', price_text: '$80 / hour', description: 'One-to-one sessions for developers growing into their next role.', features: 'Career and code guidance\nPair programming\nFlexible scheduling', is_active: true, sort_order: 2 },
]

export function PortfolioProvider({ children }) {
  const [profile, setProfile] = useState(defaultProfile)
  const [projects, setProjects] = useState([])
  const [skills, setSkills] = useState([])
  const [experience, setExperience] = useState([])
  const [settings, setSettings] = useState(defaultSettings)
  const [posts, setPosts] = useState([])
  const [milestones, setMilestones] = useState([])
  const [testimonials, setTestimonials] = useState([])
  const [certifications, setCertifications] = useState([])
  const [services, setServices] = useState([])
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
      setPosts(sortPosts(demoPosts))
      setMilestones(demoMilestones)
      setTestimonials(demoTestimonials)
      setCertifications(demoCertifications)
      setServices(demoServices)
      setDemo({ profile: true, projects: true, skills: true, experience: true })
      setLoading(false)
      return
    }

    try {
      const [p, pr, sk, ex, st, jp, jm, te, ce, sv] = await Promise.all([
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
        supabase.from('journey_posts').select(POST_LIST_COLUMNS).eq('status', 'published').order('published_at', { ascending: false, nullsFirst: false }),
        supabase.from('journey_milestones').select('*').order('milestone_date', { ascending: false }),
        supabase.from('testimonials').select('*').order('sort_order').order('created_at'),
        supabase.from('certifications').select('*').order('issued_date', { ascending: false, nullsFirst: false }),
        supabase.from('services').select('*').order('sort_order').order('created_at'),
      ])
      for (const r of [te, ce, sv]) if (r.error) console.warn('Credibility data unavailable:', r.error.message)
      setTestimonials(te.data || [])
      setCertifications(ce.data || [])
      setServices(sv.data || [])

      // Journey tables may not exist until the latest schema.sql has been run: treat that as "no content"
      if (jp.error) console.warn('Journey posts unavailable:', jp.error.message)
      if (jm.error) console.warn('Journey milestones unavailable:', jm.error.message)
      setPosts(sortPosts(jp.data || []))
      setMilestones(jm.data || [])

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
      posts,
      milestones,
      testimonials,
      certifications,
      services,
      loading,
      demo,
      usingDemo: Object.values(demo).some(Boolean),
      refresh: fetchAll,
    }),
    [profile, projects, skills, experience, settings, posts, milestones, testimonials, certifications, services, loading, demo, fetchAll]
  )

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext)
  if (!ctx) throw new Error('usePortfolio must be used within PortfolioProvider')
  return ctx
}
