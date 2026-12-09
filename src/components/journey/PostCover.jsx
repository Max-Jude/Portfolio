import { hueFrom, cn } from '../../lib/format'

/** Cover image, or a generated tinted panel when the post has none. */
export default function PostCover({ post, className, eager = false }) {
  if (post.cover_image) {
    return <img src={post.cover_image} alt="" loading={eager ? 'eager' : 'lazy'} className={cn('size-full object-cover', className)} />
  }
  const h = hueFrom(post.title)
  return (
    <div
      className={cn('flex size-full items-center justify-center bg-surface-2', className)}
      style={{ backgroundImage: `linear-gradient(135deg, hsl(${h} 75% 55% / .24), hsl(${(h + 55) % 360} 75% 55% / .10))` }}
      aria-hidden="true"
    >
      <span className="font-display text-5xl font-semibold" style={{ color: `hsl(${h} 60% 52%)`, opacity: 0.85 }}>
        {(post.title || '?').trim()[0]?.toUpperCase()}
      </span>
    </div>
  )
}
