-- Waiting list table: shared across all visitors, auto-expires after 2 weeks

CREATE TABLE IF NOT EXISTS public.waiting_list (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    product TEXT NOT NULL,
    avatar_color TEXT NOT NULL DEFAULT '#805AD5',
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '14 days')
);

CREATE INDEX IF NOT EXISTS idx_waiting_list_expires_at ON public.waiting_list(expires_at);
CREATE INDEX IF NOT EXISTS idx_waiting_list_joined_at ON public.waiting_list(joined_at);

ALTER TABLE public.waiting_list ENABLE ROW LEVEL SECURITY;

-- Anyone can read the waiting list (public visibility)
DROP POLICY IF EXISTS "public_can_read_waiting_list" ON public.waiting_list;
CREATE POLICY "public_can_read_waiting_list"
ON public.waiting_list
FOR SELECT
TO public
USING (expires_at > NOW());

-- Anyone can insert into the waiting list (no auth required)
DROP POLICY IF EXISTS "public_can_insert_waiting_list" ON public.waiting_list;
CREATE POLICY "public_can_insert_waiting_list"
ON public.waiting_list
FOR INSERT
TO public
WITH CHECK (true);

-- Anyone can delete from the waiting list (self-removal by name match)
DROP POLICY IF EXISTS "public_can_delete_waiting_list" ON public.waiting_list;
CREATE POLICY "public_can_delete_waiting_list"
ON public.waiting_list
FOR DELETE
TO public
USING (true);
