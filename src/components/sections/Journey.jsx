import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { usePortfolio } from '../../context/PortfolioContext'
import PostCard from '../journey/PostCard'
import Section from './Section'

/** Homepage strip: the three most recent posts. */
export default function Journey() {
  const { posts } = usePortfolio()
  const latest = posts.slice(0, 3)
  if (!latest.length) return null
  return (
    <Section id="journey" title="Latest from My Tech Journey" description="What I'm learning, building and figuring out along the way.">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {latest.map((p) => <PostCard key={p.id} post={p} />)}
      </div>
      <Link to="/journey" className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-accent-text">
        Read the full journey <ArrowRight size={15} />
      </Link>
    </Section>
  )
}
