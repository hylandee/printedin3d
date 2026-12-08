-- Seed the custom_menu_items row in product_states so it exists for upsert operations
INSERT INTO public.product_states (id, values, updated_at)
VALUES ('custom_menu_items', '{}', now())
ON CONFLICT (id) DO NOTHING;
