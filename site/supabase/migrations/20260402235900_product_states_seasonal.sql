-- Add seasonal row to product_states and allow public INSERT (needed for upsert)

-- Seed the seasonal row so it always exists
INSERT INTO public.product_states (id, values)
VALUES ('seasonal', '{}')
ON CONFLICT (id) DO NOTHING;

-- Allow public INSERT so upsert can create new rows (secret menu is code-gated)
DROP POLICY IF EXISTS "public_insert_product_states" ON public.product_states;
CREATE POLICY "public_insert_product_states"
  ON public.product_states
  FOR INSERT
  TO public
  WITH CHECK (true);
