-- Product states table: stores out-of-stock items/colors for real-time sync across all users

CREATE TABLE IF NOT EXISTS public.product_states (
  id TEXT PRIMARY KEY,          -- 'oos_items' | 'oos_colors'
  values TEXT[] NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Seed the two rows so they always exist
INSERT INTO public.product_states (id, values) VALUES
  ('oos_items', '{}'),
  ('oos_colors', '{}')
ON CONFLICT (id) DO NOTHING;

-- Enable RLS
ALTER TABLE public.product_states ENABLE ROW LEVEL SECURITY;

-- Anyone can read (so all visitors see OOS state)
DROP POLICY IF EXISTS "public_read_product_states" ON public.product_states;
CREATE POLICY "public_read_product_states"
  ON public.product_states
  FOR SELECT
  TO public
  USING (true);

-- Anyone can update (secret menu is code-gated, not auth-gated)
DROP POLICY IF EXISTS "public_update_product_states" ON public.product_states;
CREATE POLICY "public_update_product_states"
  ON public.product_states
  FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

-- Enable realtime for this table
ALTER PUBLICATION supabase_realtime ADD TABLE public.product_states;
