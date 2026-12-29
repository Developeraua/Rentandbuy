// ==========================================================================
//  Supabase Edge Function: purge-expired-listing-media
//  Runs daily (scheduled) and deletes bucket objects that belonged to
//  expired listings, so no orphan files remain in Storage.
//
//  Deploy:
//    supabase functions deploy purge-expired-listing-media
//
//  Schedule it (runs 00:05 daily, after the 00:00 DB purge):
//    SELECT cron.schedule(
//      'rentandbuy-purge-expired-media',
//      '5 0 * * *',
//      $$
//      SELECT net.http_post(
//        url    := 'https://<PROJECT_REF>.functions.supabase.co/purge-expired-listing-media',
//        headers:= '{"Content-Type":"application/json","Authorization":"Bearer <SERVICE_ROLE_KEY>"}'::jsonb,
//        body   := '{}'::jsonb
//      );
//      $$
//    );
// ==========================================================================
// deno-lint-ignore-file no-explicit-any
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const BUCKETS = ["site_pictures"]; // buckets that may hold listing media

Deno.serve(async () => {
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // 1. Delete expired rows (in case the pg_cron DB job has not run yet)
  const { data: deleted, error } = await admin
    .from("listings")
    .delete()
    .not("expires_at", "is", null)
    .lt("expires_at", new Date().toISOString())
    .select("id, media_urls");

  if (error) return new Response(JSON.stringify({ ok: false, error: error.message }), { status: 500 });

  // 2. Collect bucket paths from the deleted rows' media URLs
  const paths: string[] = [];
  for (const row of deleted ?? []) {
    for (const raw of (row.media_urls as string[]) ?? []) {
      try {
        const u = new URL(raw);
        const m = u.pathname.match(/^\/storage\/v1\/object\/(?:public|authenticated)\/([^/]+)\/(.+)$/);
        if (m && BUCKETS.includes(m[1])) paths.push(decodeURIComponent(m[2]));
      } catch { /* data URL / external URL — nothing to delete */ }
    }
  }

  // 3. Remove the objects from each bucket
  let removed = 0;
  if (paths.length) {
    const { error: rmErr } = await admin.storage.from(BUCKETS[0]).remove(paths);
    if (!rmErr) removed = paths.length;
  }

  return new Response(JSON.stringify({ ok: true, deletedRows: deleted?.length ?? 0, removedFiles: removed }), {
    headers: { "Content-Type": "application/json" },
  });
});
