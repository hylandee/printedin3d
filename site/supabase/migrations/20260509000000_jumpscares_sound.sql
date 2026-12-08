-- Jumpscares: optional sound file played when the jumpscare triggers

ALTER TABLE public.jumpscares
ADD COLUMN IF NOT EXISTS sound_url TEXT;

-- Allow audio files in the existing jumpscares bucket (keeps GIF support)
UPDATE storage.buckets
SET
  allowed_mime_types = ARRAY[
    'image/gif',
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/ogg',
    'audio/webm',
    'audio/aac',
    'audio/mp4',
    'audio/x-m4a',
    'audio/m4a'
  ],
  file_size_limit = 15728640
WHERE id = 'jumpscares';
