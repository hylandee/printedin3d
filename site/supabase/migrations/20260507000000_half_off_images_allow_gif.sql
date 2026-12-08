-- Allow animated GIF uploads in the half-off-images bucket (used by half off and favorite customer images)
UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif']
WHERE id = 'half-off-images';
