-- ==========================================================================
--  RENTANDBUY — 7-DAY AUTO-EXPIRY FOR ADMIN-UPLOADED PROPERTIES/ACCOMMODATIONS
--  Run this in the Supabase SQL Editor, in this exact order.
--  (Identical SQL was applied to the app database.)
-- ==========================================================================


-- ==========================================================================
--  STEP 1 — Add the expires_at column
-- ==========================================================================
ALTER TABLE listings
  ADD COLUMN IF NOT EXISTS expires_at timestamptz;


-- ==========================================================================
--  STEP 2 — Default value: now() + interval '7 days'
--           (as requested; the app overrides to NULL for rows that must not
--            expire — vendor uploads and products)
-- ==========================================================================
ALTER TABLE listings
  ALTER COLUMN expires_at SET DEFAULT (now() + interval '7 days');


-- ==========================================================================
--  STEP 3 — Backfill existing rows: expires_at = created_at + 7 days
-- ==========================================================================
UPDATE listings
SET expires_at = created_at + interval '7 days'
WHERE expires_at IS NULL;


-- ==========================================================================
--  STEP 4 — Scope the rule correctly:
--           ONLY admin-uploaded (super_admin) accommodations & properties
--           keep the 7-day expiry. Vendor uploads and products never expire.
-- ==========================================================================
UPDATE listings l
SET expires_at = NULL
FROM users u
WHERE l.vendor_id = u.id
  AND (u.role <> 'super_admin' OR l.category = 'product');

-- Optional: index so expiry lookups stay fast on large tables
CREATE INDEX IF NOT EXISTS listings_expires_at_idx ON listings (expires_at);


-- ==========================================================================
--  STEP 5 — VERIFY: see every listing with its expiry state
-- ==========================================================================
SELECT
  l.id,
  l.listing_code,
  l.category,
  u.role                    AS uploader_role,
  l.created_at,
  l.expires_at,
  CASE
    WHEN l.expires_at IS NULL                    THEN 'never expires'
    WHEN l.expires_at <  now()                   THEN 'EXPIRED'
    WHEN l.expires_at <= now() + interval '2 days' THEN 'expiring soon'
    ELSE 'active — ' || CEILING(EXTRACT(EPOCH FROM (l.expires_at - now())) / 86400)::text || ' days left'
  END AS state
FROM listings l
JOIN users u ON u.id = l.vendor_id
ORDER BY l.id;
