import { cn } from '../../lib/format'

/** Editorial layout: title sits in a sticky left rail on desktop, content to the right. */
export default function Section({ id, title, description, children, className }) {
  return (
    <section id={id} className={cn('scroll-mt-16 border-t border-line py-16 md:py-24', className)} aria-labelledby={`${id}-title`}>
      <div className="mx-auto grid max-w-6xl gap-8 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-3">
          <div className="lg:sticky lg:top-24">
            <h2 id={`${id}-title`} className="font-display text-3xl font-semibold tracking-tight text-ink md:text-[2rem]">
              {title}
            </h2>
            {description && <p className="mt-3 max-w-xs text-[15px] leading-relaxed text-ink-2">{description}</p>}
          </div>
        </div>
        <div className="lg:col-span-9">{children}</div>
      </div>
    </section>
  )
}
