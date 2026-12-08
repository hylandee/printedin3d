-- Half off order circle picture pool: extra images list + storage bucket

-- Row holding the JSON list of extra pool image URLs (appended after built-in pictures)
INSERT INTO public.product_states (id, values) VALUES
  ('pool_extra', '{}')
ON CONFLICT (id) DO NOTHING;

-- Public bucket for cropped circle images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'half-off-images',
  'half-off-images',
  true,
  5242880,
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies (secret menu is code-gated, not auth-gated)
DROP POLICY IF EXISTS "public_read_half_off_images" ON storage.objects;
CREATE POLICY "public_read_half_off_images"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'half-off-images');

DROP POLICY IF EXISTS "public_insert_half_off_images" ON storage.objects;
CREATE POLICY "public_insert_half_off_images"
ON storage.objects
FOR INSERT
TO public
WITH CHECK (bucket_id = 'half-off-images');

DROP POLICY IF EXISTS "public_update_half_off_images" ON storage.objects;
CREATE POLICY "public_update_half_off_images"
ON storage.objects
FOR UPDATE
TO public
USING (bucket_id = 'half-off-images')
WITH CHECK (bucket_id = 'half-off-images');

DROP POLICY IF EXISTS "public_delete_half_off_images" ON storage.objects;
CREATE POLICY "public_delete_half_off_images"
ON storage.objects
FOR DELETE
TO public
USING (bucket_id = 'half-off-images');

-- product_states: allow insert/upsert of the pool_extra row from the secret menu
DROP POLICY IF EXISTS "public_insert_product_states" ON public.product_states;
CREATE POLICY "public_insert_product_states"
ON public.product_states
FOR INSERT
TO public
WITH CHECK (true);
