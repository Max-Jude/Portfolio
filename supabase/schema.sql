-- =====================================================================
-- Portfolio database schema for Supabase
-- Paste this whole file into the Supabase SQL Editor and click Run.
-- It is safe to run more than once (and to re-run after updating the app).
-- =====================================================================

-- ---------- Tables ----------------------------------------------------

CREATE TABLE IF NOT EXISTS profile (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'Your Name',
  title TEXT DEFAULT 'Software Developer',
  introduction TEXT,
  about TEXT,
  email TEXT,
  github_url TEXT,
  linkedin_url TEXT,
  profile_image TEXT,
  location TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Columns added in later versions (no-ops if they already exist)
ALTER TABLE profile ADD COLUMN IF NOT EXISTS twitter_url TEXT;
ALTER TABLE profile ADD COLUMN IF NOT EXISTS website_url TEXT;
ALTER TABLE profile ADD COLUMN IF NOT EXISTS resume_url TEXT;
ALTER TABLE profile ADD COLUMN IF NOT EXISTS availability_status BOOLEAN DEFAULT TRUE;
ALTER TABLE profile ADD COLUMN IF NOT EXISTS availability_text TEXT;
ALTER TABLE profile ADD COLUMN IF NOT EXISTS years_experience INTEGER;

-- Only one profile row may exist
CREATE UNIQUE INDEX IF NOT EXISTS profile_singleton ON profile ((TRUE));

CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  short_description TEXT,
  detailed_description TEXT,
  problem_statement TEXT,
  features TEXT,            -- one feature per line
  highlights TEXT,
  category TEXT,
  technologies TEXT[] DEFAULT '{}',
  thumbnail_url TEXT,
  screenshots TEXT[] DEFAULT '{}',
  github_url TEXT,
  live_url TEXT,
  github_repo_id BIGINT,    -- set for projects imported from GitHub
  completion_date DATE,
  is_featured BOOLEAN DEFAULT FALSE,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- GitHub sync (added in a later version)
ALTER TABLE projects ADD COLUMN IF NOT EXISTS github_stars INTEGER;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS github_pushed_at TIMESTAMPTZ;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS github_synced_at TIMESTAMPTZ;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS github_synced_description TEXT;

-- Legacy table. The app now reads the `technologies` column above.
CREATE TABLE IF NOT EXISTS project_technologies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  technology TEXT NOT NULL,
  UNIQUE(project_id, technology)
);

CREATE TABLE IF NOT EXISTS skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT DEFAULT 'other',
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS experience (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL DEFAULT 'work' CHECK (type IN ('work', 'education')),
  title TEXT NOT NULL,
  organization TEXT NOT NULL,
  location TEXT,
  start_date DATE,
  end_date DATE,
  is_current BOOLEAN DEFAULT FALSE,
  description TEXT,
  highlights TEXT,          -- one achievement per line
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(name) <= 200),
  email TEXT NOT NULL CHECK (char_length(email) <= 320),
  subject TEXT CHECK (char_length(subject) <= 300),
  message TEXT NOT NULL CHECK (char_length(message) <= 6000),
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS github_meta (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT,
  last_synced_at TIMESTAMPTZ,
  repos_discovered INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------- Indexes ---------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_featured ON projects(is_featured);
CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_github_repo ON projects(github_repo_id) WHERE github_repo_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_skills_category ON skills(category);
CREATE INDEX IF NOT EXISTS idx_contact_read ON contact_messages(read);

-- ---------- updated_at triggers --------------------------------------

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS profile_updated_at ON profile;
CREATE TRIGGER profile_updated_at BEFORE UPDATE ON profile
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS projects_updated_at ON projects;
CREATE TRIGGER projects_updated_at BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS experience_updated_at ON experience;
CREATE TRIGGER experience_updated_at BEFORE UPDATE ON experience
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ---------- Row Level Security ---------------------------------------

ALTER TABLE profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_technologies ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE experience ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE github_meta ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Visitors (anonymous)
DROP POLICY IF EXISTS "Public can read profile" ON profile;
CREATE POLICY "Public can read profile" ON profile FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can read published projects" ON projects;
CREATE POLICY "Public can read published projects" ON projects FOR SELECT USING (status = 'published');

DROP POLICY IF EXISTS "Public can read project technologies" ON project_technologies;
CREATE POLICY "Public can read project technologies" ON project_technologies FOR SELECT
  USING (EXISTS (SELECT 1 FROM projects p WHERE p.id = project_id AND p.status = 'published'));

DROP POLICY IF EXISTS "Public can read skills" ON skills;
CREATE POLICY "Public can read skills" ON skills FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can read experience" ON experience;
CREATE POLICY "Public can read experience" ON experience FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can read settings" ON settings;
CREATE POLICY "Public can read settings" ON settings FOR SELECT USING (true);

-- When settings.contact_protected is true (see supabase/functions/README.md, Turnstile), direct
-- inserts from the browser are refused and messages must go through the submit-message function.
CREATE OR REPLACE FUNCTION public.contact_is_protected() RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT value = 'true'::jsonb FROM settings WHERE key = 'contact_protected'), FALSE)
$$;

DROP POLICY IF EXISTS "Anyone can insert contact messages" ON contact_messages;
CREATE POLICY "Anyone can insert contact messages" ON contact_messages FOR INSERT
  WITH CHECK (NOT public.contact_is_protected());

-- Admin (signed-in users only; there is no public sign-up)
DROP POLICY IF EXISTS "Authenticated can manage profile" ON profile;
CREATE POLICY "Authenticated can manage profile" ON profile FOR ALL
  USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated can manage projects" ON projects;
CREATE POLICY "Authenticated can manage projects" ON projects FOR ALL
  USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated can manage project technologies" ON project_technologies;
CREATE POLICY "Authenticated can manage project technologies" ON project_technologies FOR ALL
  USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated can manage skills" ON skills;
CREATE POLICY "Authenticated can manage skills" ON skills FOR ALL
  USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated can manage experience" ON experience;
CREATE POLICY "Authenticated can manage experience" ON experience FOR ALL
  USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated can manage messages" ON contact_messages;
CREATE POLICY "Authenticated can manage messages" ON contact_messages FOR ALL
  USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated can manage github_meta" ON github_meta;
CREATE POLICY "Authenticated can manage github_meta" ON github_meta FOR ALL
  USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated can manage settings" ON settings;
CREATE POLICY "Authenticated can manage settings" ON settings FOR ALL
  USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- ---------- Table privileges -----------------------------------------
-- Some Supabase projects do not grant API roles access to new tables
-- automatically. Without these you get "permission denied for table ...".
-- Row Level Security policies above still decide which rows each person can see.

GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON
  public.profile, public.projects, public.project_technologies,
  public.skills, public.experience, public.settings
TO anon, authenticated;

GRANT INSERT ON public.contact_messages TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.profile, public.projects, public.project_technologies,
  public.skills, public.experience, public.settings,
  public.contact_messages, public.github_meta
TO authenticated;

-- ---------- My Tech Journey (blog + milestones) -----------------------

CREATE TABLE IF NOT EXISTS journey_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT,
  content TEXT NOT NULL DEFAULT '',   -- Markdown
  cover_image TEXT,
  tags TEXT[] DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at TIMESTAMPTZ,           -- a future date schedules the post
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Added after the first Journey release (no-ops if they already exist)
ALTER TABLE journey_posts ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE journey_posts ADD COLUMN IF NOT EXISTS seo_title TEXT;
ALTER TABLE journey_posts ADD COLUMN IF NOT EXISTS seo_description TEXT;
ALTER TABLE journey_posts ADD COLUMN IF NOT EXISTS reading_minutes INTEGER;

UPDATE journey_posts
  SET reading_minutes = GREATEST(1, ROUND(COALESCE(array_length(regexp_split_to_array(trim(content), '\s+'), 1), 0) / 200.0))
  WHERE reading_minutes IS NULL AND content <> '';

CREATE TABLE IF NOT EXISTS journey_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  milestone_date DATE NOT NULL,
  category TEXT NOT NULL DEFAULT 'milestone'
    CHECK (category IN ('learning', 'project', 'job', 'certification', 'milestone')),
  post_id UUID REFERENCES journey_posts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_journey_posts_status ON journey_posts(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_journey_milestones_date ON journey_milestones(milestone_date DESC);

DROP TRIGGER IF EXISTS journey_posts_updated_at ON journey_posts;
CREATE TRIGGER journey_posts_updated_at BEFORE UPDATE ON journey_posts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE journey_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE journey_milestones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read published journey posts" ON journey_posts;
CREATE POLICY "Public can read published journey posts" ON journey_posts FOR SELECT
  USING (status = 'published' AND (published_at IS NULL OR published_at <= NOW()));

DROP POLICY IF EXISTS "Authenticated can manage journey posts" ON journey_posts;
CREATE POLICY "Authenticated can manage journey posts" ON journey_posts FOR ALL
  USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Public can read journey milestones" ON journey_milestones;
CREATE POLICY "Public can read journey milestones" ON journey_milestones FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated can manage journey milestones" ON journey_milestones;
CREATE POLICY "Authenticated can manage journey milestones" ON journey_milestones FOR ALL
  USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

GRANT SELECT ON public.journey_posts, public.journey_milestones TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.journey_posts, public.journey_milestones TO authenticated;

-- ---------- Credibility: testimonials, certifications & awards, services ----

CREATE TABLE IF NOT EXISTS testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_name TEXT NOT NULL,
  author_role TEXT,
  company TEXT,
  quote TEXT NOT NULL CHECK (char_length(quote) <= 1200),
  avatar_url TEXT,
  source_url TEXT,                    -- e.g. the LinkedIn recommendation
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL DEFAULT 'certification' CHECK (kind IN ('certification', 'award')),
  title TEXT NOT NULL,
  issuer TEXT,
  issued_date DATE,
  expires_date DATE,
  credential_id TEXT,
  credential_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  features TEXT,                      -- one per line
  price_text TEXT,                    -- free text, e.g. "From $500"
  icon TEXT NOT NULL DEFAULT 'code',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read published testimonials" ON testimonials;
CREATE POLICY "Public can read published testimonials" ON testimonials FOR SELECT USING (is_published = TRUE);
DROP POLICY IF EXISTS "Authenticated can manage testimonials" ON testimonials;
CREATE POLICY "Authenticated can manage testimonials" ON testimonials FOR ALL
  USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Public can read certifications" ON certifications;
CREATE POLICY "Public can read certifications" ON certifications FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated can manage certifications" ON certifications;
CREATE POLICY "Authenticated can manage certifications" ON certifications FOR ALL
  USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Public can read active services" ON services;
CREATE POLICY "Public can read active services" ON services FOR SELECT USING (is_active = TRUE);
DROP POLICY IF EXISTS "Authenticated can manage services" ON services;
CREATE POLICY "Authenticated can manage services" ON services FOR ALL
  USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

GRANT SELECT ON public.testimonials, public.certifications, public.services TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.testimonials, public.certifications, public.services TO authenticated;

-- ---------- Visitor stats (privacy-friendly: no cookies, no IPs stored) ----

-- A random salt that never leaves the database. Visitors are counted per day using
-- sha256(salt + day + ip + user agent), so nobody can be followed across days.
CREATE TABLE IF NOT EXISTS stats_secret (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  salt TEXT NOT NULL DEFAULT gen_random_uuid()::TEXT
);
INSERT INTO stats_secret (id) VALUES (1) ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS page_views (
  id BIGSERIAL PRIMARY KEY,
  day DATE NOT NULL DEFAULT CURRENT_DATE,
  path TEXT NOT NULL CHECK (char_length(path) <= 300),
  referrer TEXT CHECK (char_length(referrer) <= 200),
  device TEXT,
  visitor TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_page_views_day ON page_views(day);
CREATE INDEX IF NOT EXISTS idx_page_views_visitor ON page_views(visitor, created_at DESC);

-- Nobody reads or writes these tables directly; only the two functions below do.
ALTER TABLE stats_secret ENABLE ROW LEVEL SECURITY;
ALTER TABLE page_views ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.stats_secret, public.page_views FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.track_view(p_path TEXT, p_referrer TEXT DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  h JSON := COALESCE(NULLIF(current_setting('request.headers', TRUE), ''), '{}')::JSON;
  ua TEXT := COALESCE(h->>'user-agent', '');
  ip TEXT := split_part(COALESCE(h->>'x-forwarded-for', h->>'cf-connecting-ip', ''), ',', 1);
  pth TEXT;
  ref TEXT;
  dev TEXT;
  who TEXT;
  v_salt TEXT;
BEGIN
  IF ua = '' OR ua ~* '(bot|crawl|spider|slurp|preview|headless|curl|wget|python|axios|node-fetch|lighthouse|facebookexternalhit|whatsapp)' THEN
    RETURN;
  END IF;
  pth := left(split_part(split_part(COALESCE(p_path, '/'), '?', 1), '#', 1), 300);
  IF pth !~ '^/' OR pth LIKE '/admin%' THEN RETURN; END IF;
  ref := NULLIF(left(lower(trim(COALESCE(p_referrer, ''))), 200), '');
  dev := CASE WHEN ua ~* 'ipad|tablet' THEN 'tablet' WHEN ua ~* 'mobi|android|iphone' THEN 'mobile' ELSE 'desktop' END;

  SELECT s.salt INTO v_salt FROM stats_secret s WHERE s.id = 1;
  who := encode(sha256(convert_to(v_salt || CURRENT_DATE::TEXT || ip || ua, 'UTF8')), 'hex');

  -- Ignore rapid repeats of the same page by the same visitor
  IF EXISTS (SELECT 1 FROM page_views v WHERE v.visitor = who AND v.path = pth AND v.created_at > NOW() - INTERVAL '10 seconds') THEN
    RETURN;
  END IF;

  INSERT INTO page_views (path, referrer, device, visitor) VALUES (pth, ref, dev, who);

  -- Housekeeping: keep roughly 13 months
  IF random() < 0.01 THEN DELETE FROM page_views WHERE day < CURRENT_DATE - 400; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.stats_summary(p_days INTEGER DEFAULT 30)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n INTEGER := LEAST(GREATEST(COALESCE(p_days, 30), 1), 365);
  v_since DATE;
  res JSONB;
BEGIN
  IF auth.role() IS DISTINCT FROM 'authenticated' THEN RAISE EXCEPTION 'Not allowed'; END IF;
  v_since := CURRENT_DATE - (n - 1);
  SELECT jsonb_build_object(
    'days', n,
    'views', (SELECT COUNT(*) FROM page_views WHERE day >= v_since),
    'visitors', (SELECT COUNT(*) FROM (SELECT DISTINCT day, visitor FROM page_views WHERE day >= v_since) u),
    'daily', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('day', g.day::DATE, 'views', COALESCE(d.views, 0), 'visitors', COALESCE(d.visitors, 0)) ORDER BY g.day), '[]'::JSONB)
      FROM generate_series(v_since, CURRENT_DATE, INTERVAL '1 day') AS g(day)
      LEFT JOIN (SELECT day, COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors FROM page_views WHERE day >= v_since GROUP BY day) d ON d.day = g.day::DATE
    ),
    'pages', (SELECT COALESCE(jsonb_agg(t), '[]'::JSONB) FROM (SELECT path, COUNT(*) AS views FROM page_views WHERE day >= v_since GROUP BY path ORDER BY COUNT(*) DESC, path LIMIT 8) t),
    'referrers', (SELECT COALESCE(jsonb_agg(t), '[]'::JSONB) FROM (SELECT referrer, COUNT(*) AS views FROM page_views WHERE day >= v_since AND referrer IS NOT NULL GROUP BY referrer ORDER BY COUNT(*) DESC, referrer LIMIT 6) t),
    'devices', (SELECT COALESCE(jsonb_agg(t), '[]'::JSONB) FROM (SELECT device, COUNT(*) AS views FROM page_views WHERE day >= v_since GROUP BY device ORDER BY COUNT(*) DESC) t)
  ) INTO res;
  RETURN res;
END $$;

REVOKE EXECUTE ON FUNCTION public.track_view(TEXT, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.stats_summary(INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.track_view(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.stats_summary(INTEGER) TO authenticated;

-- ---------- Storage (profile photo, résumé, project images) ----------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'portfolio-media', 'portfolio-media', true, 10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE
  SET public = true,
      file_size_limit = 10485760,
      allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];

DROP POLICY IF EXISTS "Public can read portfolio media" ON storage.objects;
CREATE POLICY "Public can read portfolio media" ON storage.objects FOR SELECT
  USING (bucket_id = 'portfolio-media');

DROP POLICY IF EXISTS "Authenticated can upload portfolio media" ON storage.objects;
CREATE POLICY "Authenticated can upload portfolio media" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'portfolio-media' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated can update portfolio media" ON storage.objects;
CREATE POLICY "Authenticated can update portfolio media" ON storage.objects FOR UPDATE
  USING (bucket_id = 'portfolio-media' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated can delete portfolio media" ON storage.objects;
CREATE POLICY "Authenticated can delete portfolio media" ON storage.objects FOR DELETE
  USING (bucket_id = 'portfolio-media' AND auth.role() = 'authenticated');
