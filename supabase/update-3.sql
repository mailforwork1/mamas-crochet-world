-- Allow videos (MP4 / WebM) and bigger GIFs in the image storage (max 15 MB per file).
-- Supabase → SQL Editor → New query → paste → Run.
update storage.buckets
set file_size_limit = 15728640,
    allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm']
where id = 'media';
