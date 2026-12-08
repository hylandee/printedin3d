-- Add color columns to waiting_list table

ALTER TABLE public.waiting_list
  ADD COLUMN IF NOT EXISTS color_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS color_hex TEXT NOT NULL DEFAULT '';
