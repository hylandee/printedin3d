-- Each favorite customer's image is now its own uploaded file (public URL in the half-off-images bucket),
-- separate from the half off image pool.
ALTER TABLE public.favorite_customers
ADD COLUMN IF NOT EXISTS image_url TEXT;
