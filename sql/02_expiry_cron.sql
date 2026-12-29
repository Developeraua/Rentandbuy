-- ==========================================================================
--  RENTANDBUY — AUTO-DELETE EXPIRED LISTINGS (pg_cron, daily at 00:00)
--  Run this AFTER 01_expiry_schema.sql
--  Requires the pg_cron extension (available on Supabase by default).
-- ==========================================================================

-- 1. Enable pg_cron (Supabase has it pre-installed; this is a safe no-op if so)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Grant usage so the job can run in this database
GRANT USAGE ON SCHEMA cron TO postgres;


-- ==========================================================================
--  2. Schedule the daily purge at 00:00 UTC
--     Permanently deletes listings whose expires_at has passed.
--     Because listing photos in this build are stored inline inside the
--     listings row (media_urls jsonb), deleting the row also deletes its
--     images — no orphan rows remain.
-- ==========================================================================
SELECT cron.schedule(
  'rentandbuy-delete-expired-listings',
  '0 0 * * *',
  $$
  DELETE FROM listings
  WHERE expires_at IS NOT NULL
    AND expires_at < now();
  $$
);


-- ==========================================================================
--  3. (Optional but recommended) Also purge related unlock rows so
--     "My Unlocked Listings" never references deleted listings.
--     Run this only if you want the extra cleanup — it replaces the job above.
-- ==========================================================================
-- SELECT cron.unschedule('rentandbuy-delete-expired-listings');
--
-- SELECT cron.schedule(
--   'rentandbuy-delete-expired-listings',
--   '0 0 * * *',
--   $$
--   WITH gone AS (
--     DELETE FROM listings
--     WHERE expires_at IS NOT NULL AND expires_at < now()
--     RETURNING id
--   )
--   DELETE FROM unlocks WHERE listing_id IN (SELECT id FROM gone);
--   $$
-- );


-- ==========================================================================
--  4. VERIFY the job is registered
-- ==========================================================================
SELECT jobid, jobname, schedule, active
FROM cron.job
WHERE jobname = 'rentandbuy-delete-expired-listings';

-- Manually trigger it once right now (optional test):
-- SELECT cron.run_job('rentandbuy-delete-expired-listings'::regclass);
-- Or run the delete yourself:
-- DELETE FROM listings WHERE expires_at IS NOT NULL AND expires_at < now();
