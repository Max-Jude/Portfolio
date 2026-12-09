import { hueFrom, cn } from '../lib/format'

/** Project thumbnail, or a generated tinted panel when there is no image. */
export default function ProjectVisual({ project, className, eager = false }) {
  if (project.thumbnail_url) {
    return (
      <img
        src={project.thumbnail_url}
        alt={`${project.title} preview`}
        loading={eager ? 'eager' : 'lazy'}
        className={cn('size-full object-cover', className)}
      />
    )
  }
  const h = hueFrom(project.title)
  return (
    <div
      className={cn('flex size-full items-center justify-center bg-surface-2', className)}
      style={{ backgroundImage: `linear-gradient(135deg, hsl(${h} 75% 55% / .24), hsl(${(h + 55) % 360} 75% 55% / .10))` }}
      role="img"
      aria-label={`${project.title} (no preview image)`}
    >
      <span className="font-display text-6xl font-semibold" style={{ color: `hsl(${h} 60% 52%)`, opacity: 0.85 }}>
        {(project.title || '?').trim()[0]?.toUpperCase()}
      </span>
    </div>
  )
}
