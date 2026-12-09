import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { PageSpinner } from '../ui/Bits'

export default function ProtectedRoute({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const location = useLocation()

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, s) => active && setSession(s))
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  if (loading) return <div className="bg-canvas"><PageSpinner /></div>
  if (!session) return <Navigate to="/admin/login" state={{ from: location }} replace />
  return children
}
