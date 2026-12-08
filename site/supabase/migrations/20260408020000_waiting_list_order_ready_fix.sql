-- Fix: Add order_ready column to waiting_list table (idempotent)
ALTER TABLE public.waiting_list
  ADD COLUMN IF NOT EXISTS order_ready boolean NOT NULL DEFAULT false;
