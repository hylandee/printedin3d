-- Print suggestions submitted from the shop page
CREATE TABLE IF NOT EXISTS public.print_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    suggestion TEXT NOT NULL,
    starred BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_print_suggestions_created_at ON public.print_suggestions(created_at DESC);

ALTER TABLE public.print_suggestions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_can_insert_print_suggestions" ON public.print_suggestions;
CREATE POLICY "public_can_insert_print_suggestions"
ON public.print_suggestions
FOR INSERT
TO public
WITH CHECK (char_length(suggestion) > 0 AND char_length(suggestion) <= 500);

DROP POLICY IF EXISTS "public_can_read_print_suggestions" ON public.print_suggestions;
CREATE POLICY "public_can_read_print_suggestions"
ON public.print_suggestions
FOR SELECT
TO public
USING (true);

DROP POLICY IF EXISTS "public_can_update_print_suggestions" ON public.print_suggestions;
CREATE POLICY "public_can_update_print_suggestions"
ON public.print_suggestions
FOR UPDATE
TO public
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "public_can_delete_print_suggestions" ON public.print_suggestions;
CREATE POLICY "public_can_delete_print_suggestions"
ON public.print_suggestions
FOR DELETE
TO public
USING (true);
