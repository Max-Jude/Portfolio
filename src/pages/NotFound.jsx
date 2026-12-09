import { Link } from 'react-router-dom'
import { useDocumentMeta } from '../hooks/useDocumentMeta'

export default function NotFound() {
  useDocumentMeta({ title: 'Page not found', noindex: true })
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <div className="text-center">
        <p className="font-display text-8xl font-semibold tracking-tight text-line-strong">404</p>
        <h1 className="mt-4 font-display text-2xl font-semibold text-ink">Page not found</h1>
        <p className="mt-2 text-ink-2">The page you're looking for doesn't exist or has moved.</p>
        <Link to="/" className="btn btn-primary btn-lg mt-8">Back to home</Link>
      </div>
    </div>
  )
}
