-- Each favorite customer can have a chosen image (index into the half off image pool) used for all of their orders
ALTER TABLE public.favorite_customers
ADD COLUMN IF NOT EXISTS image_index INTEGER;
