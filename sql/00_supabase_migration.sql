-- =============================================================================
--  RENTANDBUY - FULL SUPABASE MIGRATION
--  Paste into: Supabase Dashboard -> SQL Editor -> New query -> Run
--
--  Creates every app table with indexes, unique constraints, foreign keys,
--  and Row Level Security (RLS) enabled with NO public policies.
--
--  The Next.js app connects server-side only, using DATABASE_URL
--  (Supabase connection pooler, port 6543, pgbouncer, SSL).
--  anon / authenticated PostgREST roles therefore get NO access at all.
--
--  Safe to re-run: every statement is idempotent (IF NOT EXISTS / DO blocks).
-- =============================================================================


-- =============================================================================
--  0. EXTENSIONS
-- =============================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- gen_random_uuid()

-- pg_cron is pre-installed on Supabase. On a plain Postgres it may be absent,
-- so guard it instead of failing the whole migration.
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_cron not available - schedule the expiry deletion via the app purge endpoint instead.';
END $$;


-- =============================================================================
--  1. ENUM TYPES
-- =============================================================================
DO $$ BEGIN
  CREATE TYPE user_role  AS ENUM ('end_user', 'vendor', 'super_admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE user_status AS ENUM ('active', 'pending', 'suspended');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE listing_category AS ENUM ('accommodation', 'hotel', 'property', 'product');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_purpose AS ENUM ('listing_unlock', 'vendor_upload_fee', 'booking');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM ('pending', 'verified', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE booking_status AS ENUM ('new', 'contacted', 'closed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE key_status AS ENUM ('active', 'used');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- =============================================================================
--  2. TABLES
-- =============================================================================

-- users -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
  id            serial PRIMARY KEY,
  name          text        NOT NULL,
  company       text        DEFAULT '',
  service_type  text        DEFAULT '',
  email         text        NOT NULL,
  phone         text        NOT NULL,
  password_hash text        NOT NULL,
  role          user_role   NOT NULL DEFAULT 'end_user',
  status        user_status NOT NULL DEFAULT 'active',
  created_at    timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.users IS 'Registered accounts. password_hash is bcrypt; never exposed via API.';

-- listings --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.listings (
  id                 serial PRIMARY KEY,
  listing_code       text UNIQUE,                     -- auto ID e.g. RAB-HTL-0001
  vendor_id          integer     NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category           listing_category NOT NULL,
  name_type          text        NOT NULL,
  product_type       text        DEFAULT '',
  price              integer     NOT NULL,
  location           text        NOT NULL,
  water_source       text        DEFAULT '',
  electricity_source text        DEFAULT '',
  size               text        DEFAULT '',
  description        text        DEFAULT '',
  media_urls         jsonb       DEFAULT '[]'::jsonb,
  is_featured        boolean     DEFAULT false,
  created_at         timestamptz NOT NULL DEFAULT now(),
  -- 7-day auto-expiry for admin-uploaded accommodation/property.
  -- NULL = never expires (hotels, products, vendor uploads).
  expires_at         timestamptz DEFAULT (now() + interval '7 days')
);

-- payments --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
  id              serial PRIMARY KEY,
  user_id         integer         NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  listing_id      integer,
  purpose         payment_purpose NOT NULL,
  amount          integer         NOT NULL,
  gateway         text            DEFAULT 'paystack',
  reference       text            NOT NULL,
  status          payment_status  NOT NULL DEFAULT 'pending',
  consumed        boolean         DEFAULT false,
  booking_payload jsonb,
  guest_key       text,
  guest_name      text,
  created_at      timestamptz     NOT NULL DEFAULT now()
);

-- unlocks ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.unlocks (
  id         serial PRIMARY KEY,
  user_id    integer     REFERENCES public.users(id) ON DELETE CASCADE,
  listing_id integer     NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  payment_id integer     REFERENCES public.payments(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON COLUMN public.unlocks.user_id IS 'NULL when the unlock was granted to a guest.';

-- booking_requests ------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.booking_requests (
  id          serial PRIMARY KEY,
  user_id     integer        REFERENCES public.users(id) ON DELETE SET NULL,
  name        text           NOT NULL,
  type        text           NOT NULL,
  description text           DEFAULT '',
  location    text           DEFAULT '',
  price_min   integer        DEFAULT 0,
  price_max   integer        DEFAULT 0,
  notify_at   text           DEFAULT '',
  status      booking_status NOT NULL DEFAULT 'new',
  is_read     boolean        DEFAULT false,
  created_at  timestamptz    NOT NULL DEFAULT now()
);

-- messages --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.messages (
  id         serial PRIMARY KEY,
  name       text        NOT NULL,
  tel        text        DEFAULT '',
  email      text        DEFAULT '',
  subject    text        DEFAULT '',
  message    text        NOT NULL,
  is_read    boolean     DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- site_settings ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_settings (
  id    serial PRIMARY KEY,
  key   text NOT NULL,
  value text NOT NULL DEFAULT ''
);

-- partners --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.partners (
  id         serial PRIMARY KEY,
  name       text        NOT NULL,
  note       text        DEFAULT '',
  image_url  text        NOT NULL,
  sort_order integer     DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- password_resets -------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.password_resets (
  id         serial PRIMARY KEY,
  user_id    integer     NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token      text        NOT NULL,
  expires_at timestamptz NOT NULL,
  used       boolean     DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- bypass_keys -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bypass_keys (
  id              serial PRIMARY KEY,
  code            text        NOT NULL,
  listing_id      integer     NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  listing_code    text,
  purpose         text        NOT NULL DEFAULT 'listing_unlock',
  status          key_status  NOT NULL DEFAULT 'active',
  created_by      text,
  used_by_user_id integer     REFERENCES public.users(id) ON DELETE SET NULL,
  used_at         timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- audit_logs ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id            bigserial PRIMARY KEY,
  actor_user_id integer REFERENCES public.users(id) ON DELETE SET NULL,
  actor_email   text,
  action        text    NOT NULL,
  entity        text,
  entity_id     text,
  details       jsonb,
  ip_address    text,
  created_at    timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.audit_logs IS 'Append-only audit trail for Control Center actions.';


-- =============================================================================
--  3. CONSTRAINTS (named, so re-runs are no-ops)
-- =============================================================================
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_reference_unique') THEN
    ALTER TABLE public.payments
      ADD CONSTRAINT payments_reference_unique UNIQUE (reference);
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'constraint payments_reference_unique skipped';
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'unlock_user_listing_unique') THEN
    ALTER TABLE public.unlocks
      ADD CONSTRAINT unlock_user_listing_unique UNIQUE (user_id, listing_id);
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'constraint unlock_user_listing_unique skipped';
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'site_settings_key_unique') THEN
    ALTER TABLE public.site_settings
      ADD CONSTRAINT site_settings_key_unique UNIQUE (key);
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'constraint site_settings_key_unique skipped';
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_email_unique') THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_email_unique UNIQUE (email);
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'constraint users_email_unique skipped';
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'password_resets_token_unique') THEN
    ALTER TABLE public.password_resets
      ADD CONSTRAINT password_resets_token_unique UNIQUE (token);
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'constraint password_resets_token_unique skipped';
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'bypass_keys_code_unique') THEN
    ALTER TABLE public.bypass_keys
      ADD CONSTRAINT bypass_keys_code_unique UNIQUE (code);
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'constraint bypass_keys_code_unique skipped';
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_amount_positive') THEN
    ALTER TABLE public.payments
      ADD CONSTRAINT payments_amount_positive CHECK (amount > 0);
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'constraint payments_amount_positive skipped';
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'listings_price_positive') THEN
    ALTER TABLE public.listings
      ADD CONSTRAINT listings_price_positive CHECK (price > 0);
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'constraint listings_price_positive skipped';
END $$;


-- =============================================================================
--  4. INDEXES
-- =============================================================================
CREATE INDEX IF NOT EXISTS listings_vendor_idx      ON public.listings (vendor_id);
CREATE INDEX IF NOT EXISTS listings_category_idx    ON public.listings (category);
CREATE INDEX IF NOT EXISTS listings_created_idx     ON public.listings (created_at DESC);
CREATE INDEX IF NOT EXISTS listings_expires_idx     ON public.listings (expires_at);
CREATE INDEX IF NOT EXISTS listings_featured_idx    ON public.listings (is_featured) WHERE is_featured;
CREATE INDEX IF NOT EXISTS listings_location_idx    ON public.listings (location);

CREATE INDEX IF NOT EXISTS payments_user_idx        ON public.payments (user_id);
CREATE INDEX IF NOT EXISTS payments_listing_idx     ON public.payments (listing_id);
CREATE INDEX IF NOT EXISTS payments_status_idx      ON public.payments (status);
CREATE INDEX IF NOT EXISTS payments_created_idx     ON public.payments (created_at DESC);

CREATE INDEX IF NOT EXISTS unlocks_user_idx         ON public.unlocks (user_id);
CREATE INDEX IF NOT EXISTS unlocks_listing_idx      ON public.unlocks (listing_id);

CREATE INDEX IF NOT EXISTS bookings_user_idx        ON public.booking_requests (user_id);
CREATE INDEX IF NOT EXISTS bookings_status_idx      ON public.booking_requests (status);
CREATE INDEX IF NOT EXISTS bookings_created_idx     ON public.booking_requests (created_at DESC);

CREATE INDEX IF NOT EXISTS messages_read_idx        ON public.messages (is_read);
CREATE INDEX IF NOT EXISTS messages_created_idx     ON public.messages (created_at DESC);

CREATE INDEX IF NOT EXISTS resets_user_idx          ON public.password_resets (user_id);
CREATE INDEX IF NOT EXISTS resets_expires_idx       ON public.password_resets (expires_at);

CREATE INDEX IF NOT EXISTS bypass_keys_listing_idx  ON public.bypass_keys (listing_id);
CREATE INDEX IF NOT EXISTS bypass_keys_status_idx   ON public.bypass_keys (status);
CREATE INDEX IF NOT EXISTS bypass_keys_used_idx     ON public.bypass_keys (used_at);

CREATE INDEX IF NOT EXISTS audit_actor_idx          ON public.audit_logs (actor_user_id);
CREATE INDEX IF NOT EXISTS audit_entity_idx         ON public.audit_logs (entity, entity_id);
CREATE INDEX IF NOT EXISTS audit_created_idx        ON public.audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS partners_sort_idx        ON public.partners (sort_order);


-- =============================================================================
--  5. ROW LEVEL SECURITY - enabled on EVERY app table, NO public policies
-- =============================================================================
-- The Next.js server connects with the postgres role via DATABASE_URL, which
-- bypasses RLS. Supabase anon / authenticated PostgREST roles get NO access.
-- =============================================================================

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users','listings','payments','unlocks','booking_requests',
    'messages','site_settings','partners','password_resets',
    'bypass_keys','audit_logs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', t);
    -- Supabase-only API roles (anon / authenticated). Skipped safely on plain Postgres.
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
      EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      EXECUTE format('REVOKE ALL ON public.%I FROM authenticated', t);
    END IF;

    EXECUTE COALESCE(
      (
        SELECT string_agg(format('DROP POLICY IF EXISTS %I ON public.%I', polname, t), '; ')
        FROM pg_policy WHERE polrelid = format('public.%I', t)::regclass
      ),
      'SELECT 1'
    );
  END LOOP;

  -- Remove any default privileges the Supabase API roles may hold.
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon';
    EXECUTE 'REVOKE ALL ON SCHEMA public FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM authenticated';
    EXECUTE 'REVOKE ALL ON SCHEMA public FROM authenticated';
  END IF;
END $$;

-- Assert nothing was left unprotected
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users','listings','payments','unlocks','booking_requests',
    'messages','site_settings','partners','password_resets',
    'bypass_keys','audit_logs'
  ]
  LOOP
    IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = format('public.%I', t)::regclass) THEN
      RAISE EXCEPTION 'RLS is not enabled on %', t;
    END IF;
  END LOOP;
END $$;


-- =============================================================================
--  6. AUTO-DELETE EXPIRED LISTINGS - daily at 00:00 UTC
--     Hotels & products have expires_at IS NULL, so they are never deleted.
-- =============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'cron') THEN
    IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rentandbuy-delete-expired-listings') THEN
      PERFORM cron.schedule(
        'rentandbuy-delete-expired-listings',
        '0 0 * * *',
        'DELETE FROM public.listings WHERE expires_at IS NOT NULL AND expires_at < now()'
      );
    END IF;
    RAISE NOTICE 'pg_cron job registered: rentandbuy-delete-expired-listings (daily 00:00 UTC)';
  ELSE
    RAISE NOTICE 'pg_cron not installed - expiry deletion runs via /api/maintenance/purge instead.';
  END IF;
END $$;


-- =============================================================================
--  7. VERIFY - run these SELECTs to confirm the migration
-- =============================================================================
-- SELECT table_name FROM information_schema.tables
--   WHERE table_schema = 'public' ORDER BY table_name;
--
-- SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class
--   WHERE relnamespace = 'public'::regnamespace AND relkind = 'r';
--
-- SELECT tablename, policyname FROM pg_policies WHERE schemaname = 'public';
--
-- SELECT jobid, jobname, schedule, active FROM cron.job;
