-- Waiting list entries never expire; they are only removed manually.

DROP POLICY IF EXISTS "public_can_read_waiting_list" ON public.waiting_list;
CREATE POLICY "public_can_read_waiting_list"
ON public.waiting_list
FOR SELECT
TO public
USING (true);

ALTER TABLE public.waiting_list
ALTER COLUMN expires_at SET DEFAULT ('infinity'::timestamptz);

UPDATE public.waiting_list
SET expires_at = 'infinity'::timestamptz
WHERE expires_at <> 'infinity'::timestamptz;
