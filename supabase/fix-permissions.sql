-- =====================================================================
-- Fix: "permission denied for table ..."
-- Paste into Supabase -> SQL Editor -> New query -> Run.
-- Safe to run more than once. It does not change or delete any data.
-- =====================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Visitors (and the admin) can read the public content
GRANT SELECT ON
  public.profile, public.projects, public.project_technologies,
  public.skills, public.experience, public.settings
TO anon, authenticated;

-- Visitors can send a message through the contact form (but not read any)
GRANT INSERT ON public.contact_messages TO anon;

-- The signed-in admin can manage everything
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.profile, public.projects, public.project_technologies,
  public.skills, public.experience, public.settings,
  public.contact_messages, public.github_meta
TO authenticated;

-- My Tech Journey (requires the latest schema.sql to have been run first)
GRANT SELECT ON public.journey_posts, public.journey_milestones TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.journey_posts, public.journey_milestones TO authenticated;

-- Credibility (requires the latest schema.sql to have been run first)
GRANT SELECT ON public.testimonials, public.certifications, public.services TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.testimonials, public.certifications, public.services TO authenticated;
