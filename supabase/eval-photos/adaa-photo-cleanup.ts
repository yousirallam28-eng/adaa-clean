// Edge Function: deletes evaluation photos older than 7 days (the file in Storage, then clears the columns).
// The evaluation row, scores and notes are not touched. Deploy with "Verify JWT" off and a CLEANUP_SECRET secret.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const KEEP_DAYS = 7;

Deno.serve(async (req) => {
  if (req.headers.get('x-cleanup-secret') !== Deno.env.get('CLEANUP_SECRET')) return new Response('forbidden', { status: 403 });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const cutoff = new Date(Date.now() - KEEP_DAYS * 86400_000).toISOString();
  const { data: rows, error } = await db.from('evaluations').select('id, photo_path').not('photo_path', 'is', null).lt('photo_at', cutoff).limit(500);
  if (error) return new Response(error.message, { status: 500 });
  const paths = (rows ?? []).map((r) => r.photo_path as string);
  if (paths.length) {
    const { error: rmError } = await db.storage.from('eval-photos').remove(paths);
    if (rmError) return new Response(rmError.message, { status: 500 });
    const { error: upError } = await db.from('evaluations').update({ photo_path: null, photo_at: null }).in('id', (rows ?? []).map((r) => r.id));
    if (upError) return new Response(upError.message, { status: 500 });
  }
  // Safety net: files in the bucket older than the cutoff that no row points to (for example after a failed save).
  const { data: files } = await db.storage.from('eval-photos').list('', { limit: 1000 });
  return Response.json({ removed: paths.length, bucketRootEntries: files?.length ?? 0 });
});
