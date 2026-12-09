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

DROP POLICY IF EXISTS "Anyone can insert contact messages" ON contact_messages;
CREATE POLICY "Anyone can insert contact messages" ON contact_messages FOR INSERT WITH CHECK (true);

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
