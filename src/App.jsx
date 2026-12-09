import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { ThemeProvider } from './context/ThemeContext'
import { PortfolioProvider } from './context/PortfolioContext'
import { FeedbackProvider } from './context/FeedbackContext'
import Layout from './components/layout/Layout'
import Home from './pages/Home'
import ProjectDetail from './pages/ProjectDetail'
import Tracker from './components/Tracker'
import Journey from './pages/Journey'
import JourneyPost from './pages/JourneyPost'
import NotFound from './pages/NotFound'
import ProtectedRoute from './components/admin/ProtectedRoute'
import AdminLayout from './components/admin/AdminLayout'
import { PageSpinner } from './components/ui/Bits'

// The admin area is only downloaded when someone visits /admin
const AdminLogin = lazy(() => import('./pages/admin/Login'))
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'))
const AdminProfile = lazy(() => import('./pages/admin/Profile'))
const AdminProjects = lazy(() => import('./pages/admin/Projects'))
const AdminExperience = lazy(() => import('./pages/admin/Experience'))
const AdminSkills = lazy(() => import('./pages/admin/Skills'))
const AdminMessages = lazy(() => import('./pages/admin/Messages'))
const AdminGitHub = lazy(() => import('./pages/admin/GitHub'))
const AdminJourney = lazy(() => import('./pages/admin/Journey'))
const AdminJourneyEditor = lazy(() => import('./pages/admin/JourneyEditor'))
const AdminTestimonials = lazy(() => import('./pages/admin/Testimonials'))
const AdminCredentials = lazy(() => import('./pages/admin/Credentials'))
const AdminServices = lazy(() => import('./pages/admin/Services'))
const AdminSettings = lazy(() => import('./pages/admin/Settings'))

export default function App() {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <FeedbackProvider>
          <PortfolioProvider>
            <BrowserRouter>
              <Tracker />
              <Suspense fallback={<div className="min-h-screen bg-canvas"><PageSpinner /></div>}>
                <Routes>
                  <Route path="/" element={<Layout />}>
                    <Route index element={<Home />} />
                    <Route path="projects/:id" element={<ProjectDetail />} />
                    <Route path="journey" element={<Journey />} />
                    <Route path="journey/:slug" element={<JourneyPost />} />
                  </Route>

                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route path="/admin" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="profile" element={<AdminProfile />} />
                    <Route path="projects" element={<AdminProjects />} />
                    <Route path="experience" element={<AdminExperience />} />
                    <Route path="journey" element={<AdminJourney />} />
                    <Route path="journey/new" element={<AdminJourneyEditor />} />
                    <Route path="journey/:id" element={<AdminJourneyEditor />} />
                    <Route path="skills" element={<AdminSkills />} />
                    <Route path="testimonials" element={<AdminTestimonials />} />
                    <Route path="credentials" element={<AdminCredentials />} />
                    <Route path="services" element={<AdminServices />} />
                    <Route path="messages" element={<AdminMessages />} />
                    <Route path="github" element={<AdminGitHub />} />
                    <Route path="settings" element={<AdminSettings />} />
                  </Route>

                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </PortfolioProvider>
        </FeedbackProvider>
      </MotionConfig>
    </ThemeProvider>
  )
}
