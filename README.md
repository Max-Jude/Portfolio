# Developer Portfolio

A database-driven portfolio built with **React 19, Vite, Tailwind CSS v4, Framer Motion and Supabase**, with a full admin dashboard. Everything on the public site (photo, résumé, projects, skills, experience) is managed from `/admin`, with no code changes needed.

## Quick start

```bash
npm install
cp .env.example .env      # then fill in your Supabase values
npm run dev
```

Without a `.env`, the site still runs and shows **sample content**, so you can explore the design immediately.

## Supabase setup (about 5 minutes)

1. Create a project at [supabase.com](https://supabase.com).
2. **SQL Editor → New query**, paste all of `supabase/schema.sql`, and click **Run**.
   This creates the tables, security policies **and the `portfolio-media` storage bucket** used for your profile photo, résumé and project images.
   It is safe to re-run at any time. **If you used an earlier version of this project, run it again** to add the new tables, columns and storage bucket.
3. **Authentication → Users → Add user**, and create your admin account (email + password). There is no public sign-up.
4. **Project Settings → API**: copy the Project URL and `anon` key into `.env`:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
5. Restart `npm run dev`, open `/admin/login`, and sign in.

Then open **Settings → System check**. It verifies every table, the storage bucket and your sign-in, and tells you exactly what to fix if something is missing.

## Features

**Public site**
- Hero with profile photo, availability badge, résumé download and social links
- About, Experience & Education timeline, Skills, Projects, live GitHub section, Contact
- Featured projects get a large layout; the rest sit in a filterable grid
- Project case-study pages with screenshots lightbox and next/previous navigation
- Light and dark themes (saved per visitor), responsive down to 320px, keyboard accessible, reduced-motion aware
- Contact form with validation, spam trap, rate limiting and an email fallback so no message is lost

**Admin dashboard** (`/admin`)
- **Profile**: upload and frame your photo (drag + zoom), upload a PDF résumé, edit bio, links and availability
- **Projects**: full editor (thumbnail, screenshots, case-study fields, technologies), search, publish/unpublish, feature, reorder, delete
- **Experience**: work history and education
- **Skills**: add, rename, recategorise, delete
- **Messages**: read/unread, reply by email, delete, unread badge
- **GitHub import**: pull repositories in as draft projects (no token needed for public repos)
- **Settings**: page title and SEO description, show/hide sections, change password, system check
- Setup checklist on the dashboard, mobile-friendly layout, toast feedback and confirmation dialogs

## Automation (optional)
CV import, email alerts for new messages and automatic GitHub sync use three small server functions. One-time setup is in `supabase/functions/README.md`. Without them everything else still works.

## Photo and image tips
- Profile photo: any JPG/PNG/WebP up to 8 MB. It is cropped to a 4:5 portrait and optimised automatically.
- Project thumbnails: landscape (16:9 or 16:10) looks best. Images are resized to 1600px max.
- Résumé: PDF up to 10 MB.

## Deploying

Build with `npm run build` and deploy the `dist` folder to Vercel, Netlify or Cloudflare Pages. Add the two `VITE_` environment variables in your host's dashboard.
`vercel.json` and `public/_redirects` are included so refreshing on `/admin/login` or `/projects/...` works instead of showing a 404.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Site shows "Alex Developer" | Normal until you save your own profile in `/admin/profile`. |
| "permission denied for table …" | Run `supabase/fix-permissions.sql` in the Supabase SQL Editor (or re-run the latest `schema.sql`, which now includes it). |
| Upload says the bucket does not exist | Re-run `supabase/schema.sql`. |
| Upload says it was not permitted | Make sure you are signed in and the schema's storage policies were applied. |
| "Email not confirmed" on login | In Supabase: Authentication → Users → confirm the user (or disable email confirmation). |
| Forgot your password | Supabase dashboard → Authentication → Users → send a password reset. |
| GitHub import: rate limit | Add a personal access token (no scopes needed for public repos) to raise the limit. |

## Project structure

```
src/
  components/  layout/ (navbar, footer, scroll handling) · sections/ · admin/ · ui/ (modal, fields, uploads)
  context/     Theme, Portfolio (data), Feedback (toasts + confirm dialogs)
  lib/         supabase client, storage/upload helpers, formatters, GitHub fetcher
  pages/       Home, ProjectDetail, NotFound, admin/*
supabase/schema.sql   re-runnable schema, policies and storage bucket
```
