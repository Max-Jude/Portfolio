# What changed

## Bugs fixed
- **Dark mode toggle** now works. Tailwind v4 defaulted `dark:` to the OS setting; the app now uses the `.dark` class, with the saved theme applied before first paint (no flash).
- **Technologies** now appear on projects created in the admin. An empty legacy join table was overriding the real column.
- **Saving a project without a date** no longer fails (`''` is now stored as `NULL`).
- **Profile and project saves** no longer report success when they fail; errors are shown.
- **Navigation**: "Back to projects" scrolls to the section, opening a project starts at the top, and nav/footer links from sub-pages no longer reload the page.
- **Admin on mobile**: the sidebar is now a slide-in drawer (it was fixed-width and unusable on phones).
- **Profile photo** is visible on mobile (it was hidden below the `lg` breakpoint).
- **Dates** no longer show the wrong month in timezones behind UTC.
- **Skills** display in a logical category order instead of alphabetical.
- **Deployment**: added SPA rewrites (`vercel.json`, `_redirects`) so refreshing `/admin/login` no longer 404s.
- `schema.sql` is now re-runnable (it failed on a second run).
- Public pages no longer show admin-only instructions to visitors.

## New features
Reach and protection: link previews for LinkedIn/WhatsApp/X (`api/og.js`), `/sitemap.xml`, `/rss.xml`, privacy-friendly visitor stats on the dashboard, Cloudflare Turnstile on the contact form (`submit-message` function). **Re-run `supabase/schema.sql`.** · My Tech Journey: Markdown blog at `/journey` (admin editor with toolbar, live preview, image upload by button/paste/drop, tags, cover image, draft/publish/schedule) · homepage strip with the latest posts · milestones timeline · "Show My Tech Journey" setting. **Re-run `supabase/schema.sql`.** · Profile photo upload with crop · résumé upload + download button · project thumbnail & screenshot uploads · screenshots lightbox · all case-study fields editable · Experience & Education · working Settings (SEO title/description, section toggles, password change, system check) · message delete / mark unread / reply · project search, reorder and feature toggle · live GitHub section · GitHub import filters and "already imported" detection · setup checklist · toasts and confirm dialogs · scroll-spy navigation · skip link and accessibility pass · code-split admin area · custom favicon and SEO meta.

## Redesign
New design system: neutral surfaces with a single ultramarine accent, Bricolage Grotesque headings with Geist body text, an editorial layout with a sticky section rail, large featured-project rows, and matching light/dark themes (all text pairs meet WCAG AA).
