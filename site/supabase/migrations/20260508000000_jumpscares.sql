-- Jumpscares: trigger words mapped to GIFs that play full screen when typed anywhere on the site

CREATE TABLE IF NOT EXISTS public.jumpscares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trigger_word TEXT NOT NULL,
    gif_url TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_jumpscares_trigger_word_lower
ON public.jumpscares (lower(trigger_word));

ALTER TABLE public.jumpscares ENABLE ROW LEVEL SECURITY;

-- Secret menu is code-gated (not auth-gated), so access is open like the other secret menu tables
DROP POLICY IF EXISTS "public_select_jumpscares" ON public.jumpscares;
CREATE POLICY "public_select_jumpscares"
ON public.jumpscares
FOR SELECT
TO public
USING (true);

DROP POLICY IF EXISTS "public_insert_jumpscares" ON public.jumpscares;
CREATE POLICY "public_insert_jumpscares"
ON public.jumpscares
FOR INSERT
TO public
WITH CHECK (true);

DROP POLICY IF EXISTS "public_update_jumpscares" ON public.jumpscares;
CREATE POLICY "public_update_jumpscares"
ON public.jumpscares
FOR UPDATE
TO public
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "public_delete_jumpscares" ON public.jumpscares;
CREATE POLICY "public_delete_jumpscares"
ON public.jumpscares
FOR DELETE
TO public
USING (true);

-- Public bucket for the jumpscare GIFs
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'jumpscares',
  'jumpscares',
  true,
  15728640,
  ARRAY['image/gif']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "public_read_jumpscares_bucket" ON storage.objects;
CREATE POLICY "public_read_jumpscares_bucket"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'jumpscares');

DROP POLICY IF EXISTS "public_insert_jumpscares_bucket" ON storage.objects;
CREATE POLICY "public_insert_jumpscares_bucket"
ON storage.objects
FOR INSERT
TO public
WITH CHECK (bucket_id = 'jumpscares');

DROP POLICY IF EXISTS "public_update_jumpscares_bucket" ON storage.objects;
CREATE POLICY "public_update_jumpscares_bucket"
ON storage.objects
FOR UPDATE
TO public
USING (bucket_id = 'jumpscares')
WITH CHECK (bucket_id = 'jumpscares');

DROP POLICY IF EXISTS "public_delete_jumpscares_bucket" ON storage.objects;
CREATE POLICY "public_delete_jumpscares_bucket"
ON storage.objects
FOR DELETE
TO public
USING (bucket_id = 'jumpscares');
