import { usePortfolio } from '../context/PortfolioContext'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import Hero from '../components/sections/Hero'
import About from '../components/sections/About'
import Experience from '../components/sections/Experience'
import Skills from '../components/sections/Skills'
import Projects from '../components/sections/Projects'
import Certifications from '../components/sections/Certifications'
import Testimonials from '../components/sections/Testimonials'
import Services from '../components/sections/Services'
import Journey from '../components/sections/Journey'
import GitHubSection from '../components/sections/GitHubSection'
import Contact from '../components/sections/Contact'

export default function Home() {
  const { profile, settings, experience, skills, projects, posts, testimonials, certifications, services } = usePortfolio()
  useDocumentMeta({
    title: settings.site_title || `${profile.name} – ${profile.title}`,
    description: settings.site_description || profile.introduction,
  })

  return (
    <>
      <Hero />
      <About />
      {settings.show_experience !== false && experience.length > 0 && <Experience />}
      {settings.show_certifications !== false && certifications.length > 0 && <Certifications />}
      {skills.length > 0 && <Skills />}
      {projects.length > 0 && <Projects />}
      {settings.show_testimonials !== false && testimonials.length > 0 && <Testimonials />}
      {settings.show_services !== false && services.length > 0 && <Services />}
      {settings.show_journey !== false && posts.length > 0 && <Journey />}
      {settings.show_github !== false && <GitHubSection />}
      <Contact />
    </>
  )
}
