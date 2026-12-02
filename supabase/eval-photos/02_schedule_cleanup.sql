-- Run the cleanup function once a day at 03:00 Cairo time (01:00 UTC). Needs the pg_cron and pg_net extensions.
-- Replace <PROJECT_REF> and <CLEANUP_SECRET> (the same value as the function's CLEANUP_SECRET secret).
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'adaa-eval-photo-cleanup',
  '0 1 * * *',
  $$ select net.http_post(
       url := 'https://<PROJECT_REF>.supabase.co/functions/v1/adaa-photo-cleanup',
       headers := jsonb_build_object('Content-Type', 'application/json', 'x-cleanup-secret', '<CLEANUP_SECRET>'),
       body := '{}'::jsonb
     ); $$
);
-- Remove the schedule: select cron.unschedule('adaa-eval-photo-cleanup');
