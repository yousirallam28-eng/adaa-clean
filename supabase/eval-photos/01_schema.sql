-- Evaluation photos: private bucket + two columns on the evaluations table.
-- ASSUMPTION: the table is public.evaluations with an integer id. Check the real name before running.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('eval-photos', 'eval-photos', false, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

alter table public.evaluations
  add column if not exists photo_path text,
  add column if not exists photo_at timestamptz;

-- No storage policies are added on purpose: only the Edge Functions (service role) read or write this bucket.
