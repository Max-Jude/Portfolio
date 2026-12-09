import { Link } from 'react-router-dom'
import { Pin } from 'lucide-react'
import { formatPostDate } from '../../lib/journey'
import PostCover from './PostCover'

export default function PostCard({ post }) {
  return (
    <article className="group card relative flex flex-col overflow-hidden transition-colors hover:border-accent/60">
      <div className="aspect-[16/9] overflow-hidden border-b border-line">
        <PostCover post={post} className="transition-transform duration-500 group-hover:scale-[1.03]" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[13px] text-ink-3">
          {formatPostDate(post.published_at || post.created_at)}
          {post.reading_minutes ? ` · ${post.reading_minutes} min read` : ''}
          {post.tags?.[0] && <span className="text-accent-text"> · {post.tags[0]}</span>}
          {post.is_pinned && <span className="ml-2 inline-flex items-center gap-1 rounded-md bg-accent-soft px-1.5 py-0.5 text-xs font-medium text-accent-text"><Pin size={11} /> Pinned</span>}
        </p>
        <h3 className="mt-1.5 font-display text-lg font-semibold tracking-tight text-ink">
          <Link to={`/journey/${post.slug}`} className="after:absolute after:inset-0 after:content-['']">{post.title}</Link>
        </h3>
        {post.excerpt && <p className="mt-2 line-clamp-3 text-[15px] leading-relaxed text-ink-2">{post.excerpt}</p>}
      </div>
    </article>
  )
}
