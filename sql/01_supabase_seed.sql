-- =============================================================================
--  RENTANDBUY - SEED DATA
--  Run AFTER 00_supabase_migration.sql
--
--  Contains: default site_settings (service fees, paywall flags, contact info)
--  and the category list reference.
--
--  NOTE: NO admin password, NO user rows, NO secrets are inserted here.
--        The first Super Admin account is created through /signup in the app
--        using the ADMIN_SECRET_KEY environment variable (bcrypt-hashed).
-- =============================================================================

INSERT INTO public.site_settings (key, value) VALUES
  -- ---- Service fees (Naira integers) ----
  ('unlock_fee',         '1000'),   -- accommodation / property unlock
  ('product_unlock_fee', '200'),    -- product vendor-phone unlock
  ('vendor_upload_fee',  '1000'),   -- per listing upload
  ('booking_fee',        '2000'),   -- booking request submission

  -- ---- Payment gateway bypass toggles (1 = payment required, 0 = free) ----
  ('paywall_accommodation', '1'),
  ('paywall_hotel',         '1'),
  ('paywall_property',      '1'),
  ('paywall_product',       '1'),

  -- ---- Public contact details ----
  ('site_email',      'rentandbuysite@gmail.com'),
  ('admin_phone',     '09068865057'),
  ('secondary_email', 'dikko.devs@gmail.com'),

  -- ---- Social / business profiles ----
  ('facebook',  'https://www.facebook.com/profile.php?id=61597417172081'),
  ('instagram', 'https://www.instagram.com/rentandbuyng?dmpr=MWVyNXFyem13bjgwMw=='),
  ('google',    'https://share.google/kPJTXD0k7l9duLcxj'),
  ('x',         'https://x.com/rentandbuy'),
  ('whatsapp',  'https://wa.me/2349068865057'),
  ('youtube',   'https://youtube.com/@rentandbuy'),
  ('tiktok',    'https://tiktok.com/@rentandbuy'),

  -- ---- Brand media (leave empty; upload from the Admin Dashboard) ----
  ('founder_photo', '')

ON CONFLICT (key) DO NOTHING;


-- =============================================================================
--  CATEGORY REFERENCE
--  Categories are an enum on listings.category. Current set:
--    accommodation | hotel | property | product
--
--  Expiry rule (enforced in code + pg_cron in the migration file):
--    accommodation, property  -> expires_at = now() + 7 days (admin uploads)
--    hotel, product           -> expires_at IS NULL (never auto-deleted)
-- =============================================================================

-- Only relevant if you kept the listing_category ENUM. Adds 'hotel' if missing.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'listing_category') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_enum
      WHERE enumlabel = 'hotel'
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'listing_category')
    ) THEN
      ALTER TYPE public.listing_category ADD VALUE 'hotel';
    END IF;
  END IF;
END $$;

-- Nothing else to seed: users, listings, payments, bookings, messages,
-- partners and bypass keys are all created live through the app.
