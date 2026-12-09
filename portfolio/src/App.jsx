import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { ThemeProvider } from './context/ThemeContext'
import { PortfolioProvider } from './context/PortfolioContext'
import { FeedbackProvider } from './context/FeedbackContext'
import Layout from './components/layout/Layout'
import Home from './pages/Home'
import ProjectDetail from './pages/ProjectDetail'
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
const AdminSettings = lazy(() => import('./pages/admin/Settings'))

export default function App() {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <FeedbackProvider>
          <PortfolioProvider>
            <BrowserRouter>
              <Suspense fallback={<div className="min-h-screen bg-canvas"><PageSpinner /></div>}>
                <Routes>
                  <Route path="/" element={<Layout />}>
                    <Route index element={<Home />} />
                    <Route path="projects/:id" element={<ProjectDetail />} />
                  </Route>

                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route path="/admin" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="profile" element={<AdminProfile />} />
                    <Route path="projects" element={<AdminProjects />} />
                    <Route path="experience" element={<AdminExperience />} />
                    <Route path="skills" element={<AdminSkills />} />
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
