import { usePortfolio } from '../context/PortfolioContext'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import Hero from '../components/sections/Hero'
import About from '../components/sections/About'
import Experience from '../components/sections/Experience'
import Skills from '../components/sections/Skills'
import Projects from '../components/sections/Projects'
import GitHubSection from '../components/sections/GitHubSection'
import Contact from '../components/sections/Contact'

export default function Home() {
  const { profile, settings, experience, skills, projects } = usePortfolio()
  useDocumentMeta({
    title: settings.site_title || `${profile.name} – ${profile.title}`,
    description: settings.site_description || profile.introduction,
  })

  return (
    <>
      <Hero />
      <About />
      {settings.show_experience !== false && experience.length > 0 && <Experience />}
      {skills.length > 0 && <Skills />}
      {projects.length > 0 && <Projects />}
      {settings.show_github !== false && <GitHubSection />}
      <Contact />
    </>
  )
}
