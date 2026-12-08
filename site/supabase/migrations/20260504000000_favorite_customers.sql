-- Favorite customers: matched by the name typed when ordering, each with a discount in steps of 10%

CREATE TABLE IF NOT EXISTS public.favorite_customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    discount_percent INTEGER NOT NULL DEFAULT 10,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT favorite_customers_discount_range CHECK (discount_percent >= 0 AND discount_percent <= 100 AND discount_percent % 10 = 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_favorite_customers_name_lower ON public.favorite_customers (lower(name));

ALTER TABLE public.favorite_customers ENABLE ROW LEVEL SECURITY;

-- Secret menu is code-gated, not auth-gated (same approach as the other secret menu tables)
DROP POLICY IF EXISTS "public_read_favorite_customers" ON public.favorite_customers;
CREATE POLICY "public_read_favorite_customers"
ON public.favorite_customers
FOR SELECT
TO public
USING (true);

DROP POLICY IF EXISTS "public_insert_favorite_customers" ON public.favorite_customers;
CREATE POLICY "public_insert_favorite_customers"
ON public.favorite_customers
FOR INSERT
TO public
WITH CHECK (true);

DROP POLICY IF EXISTS "public_update_favorite_customers" ON public.favorite_customers;
CREATE POLICY "public_update_favorite_customers"
ON public.favorite_customers
FOR UPDATE
TO public
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "public_delete_favorite_customers" ON public.favorite_customers;
CREATE POLICY "public_delete_favorite_customers"
ON public.favorite_customers
FOR DELETE
TO public
USING (true);
