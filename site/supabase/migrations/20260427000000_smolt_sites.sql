-- smolt_sites: persisted admin-managed sites for Smolt-Z
CREATE TABLE IF NOT EXISTS public.smolt_sites (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  embed_url   TEXT NOT NULL,
  image_url   TEXT,
  bar_text    TEXT DEFAULT 'SMOLT-Z GAMES',
  color       TEXT DEFAULT '#1a1a2e',
  site_type   TEXT DEFAULT 'game',
  created_at  TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_smolt_sites_created_at ON public.smolt_sites(created_at);

ALTER TABLE public.smolt_sites ENABLE ROW LEVEL SECURITY;

-- Public read (anyone who has the code can see sites)
DROP POLICY IF EXISTS "smolt_sites_public_read" ON public.smolt_sites;
CREATE POLICY "smolt_sites_public_read"
  ON public.smolt_sites FOR SELECT TO public USING (true);

-- Public insert/delete (admin code is enforced in the app layer)
DROP POLICY IF EXISTS "smolt_sites_public_write" ON public.smolt_sites;
CREATE POLICY "smolt_sites_public_write"
  ON public.smolt_sites FOR ALL TO public USING (true) WITH CHECK (true);
