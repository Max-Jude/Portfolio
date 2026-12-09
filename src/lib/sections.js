import { githubUsername } from './format'

/** Which public sections exist right now. Shared by the Home page and the Navbar. */
export function buildSections({ profile, settings, experience, skills, projects, posts = [], testimonials = [], certifications = [], services = [] }) {
  const s = [{ id: 'about', label: 'About' }]
  if (settings.show_experience !== false && experience.length) s.push({ id: 'experience', label: 'Experience' })
  if (settings.show_certifications !== false && certifications.length) s.push({ id: 'credentials', label: 'Credentials', nav: false })
  if (skills.length) s.push({ id: 'skills', label: 'Skills' })
  if (projects.length) s.push({ id: 'projects', label: 'Projects' })
  if (settings.show_testimonials !== false && testimonials.length) s.push({ id: 'testimonials', label: 'Testimonials', nav: false })
  if (settings.show_services !== false && services.length) s.push({ id: 'work', label: 'Work with me' })
  if (settings.show_journey !== false && posts.length) s.push({ id: 'journey', label: 'Journey' })
  if (settings.show_github !== false && githubUsername(profile.github_url)) s.push({ id: 'github', label: 'GitHub' })
  s.push({ id: 'contact', label: 'Contact' })
  return s
}
