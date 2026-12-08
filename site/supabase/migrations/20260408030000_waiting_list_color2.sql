-- Add second color columns for Rock-in-the-box (head color + box color)
ALTER TABLE public.waiting_list
  ADD COLUMN IF NOT EXISTS color_name2 text,
  ADD COLUMN IF NOT EXISTS color_hex2 text;
