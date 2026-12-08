-- Lock down writes: the public can read, join the waiting list, suggest a
-- print and add a review. Everything else needs a signed-in admin.
--
-- Before this, every table and both storage buckets let anyone holding the
-- public anon key insert, update and delete, and the in-page access codes only
-- hid buttons.

-- ── Admins ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS on with no policies: not readable or writable through the API.
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;

INSERT INTO public.admins (user_id)
VALUES ('46ef6ea3-2293-482e-8624-b78fde0cb02a')
ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.admins WHERE user_id = (SELECT auth.uid()));
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- ── Drop every existing policy on the app's tables and buckets ─────────────
-- Dropped by lookup rather than by name, so policies added outside these
-- migration files (e.g. from the dashboard) can't leave a hole open.

DO $$
DECLARE
  p RECORD;
BEGIN
  FOR p IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'waiting_list', 'product_states', 'smolt_sites',
        'print_suggestions', 'favorite_customers', 'jumpscares'
      )
  LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I', p.policyname, p.schemaname, p.tablename);
  END LOOP;

  FOR p IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND (coalesce(qual, '') || coalesce(with_check, '')) ~ '(half-off-images|jumpscares)'
  LOOP
    EXECUTE format('DROP POLICY %I ON storage.objects', p.policyname);
  END LOOP;
END $$;

-- ── Tables: public read, admin write ────────────────────────────────────────

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'waiting_list', 'product_states', 'smolt_sites',
    'print_suggestions', 'favorite_customers', 'jumpscares'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY "public_read" ON public.%I FOR SELECT TO anon, authenticated USING (true)', t
    );
    EXECUTE format(
      'CREATE POLICY "admin_write" ON public.%I FOR ALL TO authenticated '
      'USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()))', t
    );
  END LOOP;
END $$;

-- ── Public inserts ──────────────────────────────────────────────────────────

-- Joining the waiting list. Visitors can't mark their order ready or backdate
-- joined_at to jump the queue.
CREATE POLICY "public_join_waiting_list"
ON public.waiting_list
FOR INSERT
TO anon, authenticated
WITH CHECK (
  char_length(trim(name)) BETWEEN 1 AND 60
  AND char_length(product) BETWEEN 1 AND 120
  AND char_length(avatar_color) <= 300
  AND char_length(color_name) <= 60
  AND char_length(color_hex) <= 20
  AND char_length(coalesce(color_name2, '')) <= 60
  AND char_length(coalesce(color_hex2, '')) <= 20
  AND order_ready = false
  AND joined_at BETWEEN now() - INTERVAL '5 minutes' AND now() + INTERVAL '5 minutes'
  AND expires_at = 'infinity'::timestamptz
);

CREATE POLICY "public_suggest_print"
ON public.print_suggestions
FOR INSERT
TO anon, authenticated
WITH CHECK (
  char_length(trim(suggestion)) BETWEEN 1 AND 500
  AND starred = false
);

-- ── Reviews ─────────────────────────────────────────────────────────────────
-- Reviews are one JSON array in product_states ('user_reviews'). Writing that
-- row directly would let a reviewer replace everyone's reviews, so the public
-- appends through this function instead. "Verified" is decided here, by
-- whether the name is on the waiting list, not by the browser.

CREATE OR REPLACE FUNCTION public.add_review(
  p_name TEXT,
  p_text TEXT,
  p_item TEXT,
  p_rating INTEGER DEFAULT 5
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_name TEXT := trim(coalesce(p_name, ''));
  v_text TEXT := trim(coalesce(p_text, ''));
  v_item TEXT := coalesce(p_item, '');
  v_reviews JSONB;
  v_len INTEGER;
BEGIN
  IF char_length(v_name) NOT BETWEEN 1 AND 60
     OR char_length(v_text) NOT BETWEEN 1 AND 1000
     OR char_length(v_item) > 120 THEN
    RAISE EXCEPTION 'invalid review';
  END IF;

  INSERT INTO public.product_states (id, "values")
  VALUES ('user_reviews', ARRAY['[]'])
  ON CONFLICT (id) DO NOTHING;

  SELECT coalesce(("values")[1], '[]')::jsonb
  INTO v_reviews
  FROM public.product_states
  WHERE id = 'user_reviews'
  FOR UPDATE;

  IF jsonb_typeof(v_reviews) IS DISTINCT FROM 'array' THEN
    v_reviews := '[]'::jsonb;
  END IF;

  v_reviews := v_reviews || jsonb_build_array(jsonb_build_object(
    'id', 'rev-' || floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint
            || '-' || floor(random() * 100000)::int,
    'name', v_name,
    'text', v_text,
    'item', v_item,
    'unverified', NOT EXISTS (
      SELECT 1 FROM public.waiting_list w
      WHERE lower(trim(w.name)) = lower(v_name)
    ),
    'createdAt', floor(extract(epoch FROM now()) * 1000)::bigint,
    'rating', least(5, greatest(1, coalesce(p_rating, 5)))
  ));

  -- Keep the newest 200, as the site did.
  v_len := jsonb_array_length(v_reviews);
  IF v_len > 200 THEN
    SELECT jsonb_agg(e ORDER BY i)
    INTO v_reviews
    FROM jsonb_array_elements(v_reviews) WITH ORDINALITY AS r (e, i)
    WHERE i > v_len - 200;
  END IF;

  UPDATE public.product_states
  SET "values" = ARRAY[v_reviews::text], updated_at = now()
  WHERE id = 'user_reviews';
END;
$$;

REVOKE ALL ON FUNCTION public.add_review(TEXT, TEXT, TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.add_review(TEXT, TEXT, TEXT, INTEGER) TO anon, authenticated;

-- ── Storage: public read, admin write ───────────────────────────────────────

CREATE POLICY "app_buckets_public_read"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id IN ('half-off-images', 'jumpscares'));

CREATE POLICY "app_buckets_admin_insert"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id IN ('half-off-images', 'jumpscares') AND (SELECT public.is_admin()));

CREATE POLICY "app_buckets_admin_update"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id IN ('half-off-images', 'jumpscares') AND (SELECT public.is_admin()))
WITH CHECK (bucket_id IN ('half-off-images', 'jumpscares') AND (SELECT public.is_admin()));

CREATE POLICY "app_buckets_admin_delete"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id IN ('half-off-images', 'jumpscares') AND (SELECT public.is_admin()));
