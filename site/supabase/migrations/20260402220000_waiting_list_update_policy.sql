-- Allow updating joined_at for reordering (used by creator secret menu)
DROP POLICY IF EXISTS "public_can_update_waiting_list" ON public.waiting_list;
CREATE POLICY "public_can_update_waiting_list"
ON public.waiting_list
FOR UPDATE
TO public
USING (true)
WITH CHECK (true);
