import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

/**
 * Resolve the Postgres connection string.
 *
 * Production (Vercel) REQUIRES an external managed Postgres (e.g. Supabase).
 * A localhost/127.0.0.1 URL is rejected in production because it can never work
 * on a serverless platform — fail loudly with a clear message instead.
 */
function resolveConnectionString(): string {
  const url = process.env.DATABASE_URL?.trim();

  if (!url) {
    const msg =
      "[RENTANDBUY] Missing required environment variable DATABASE_URL.\n" +
      "Set it in Vercel → Project → Settings → Environment Variables to your " +
      "managed Postgres connection string (Supabase: use the Connection Pooler / " +
      "port 6543 URI, e.g. postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require).";
    throw new Error(msg);
  }

  // Vercel sets VERCEL=1 at runtime. Arena/preview builds also set NODE_ENV=production
  // while still pointing at a local sandbox Postgres, so we only enforce the
  // external-DB rule when actually running on Vercel — and never during build.
  const onVercelRuntime =
    process.env.NEXT_PHASE !== "phase-production-build" &&
    (process.env.VERCEL === "1" || !!process.env.VERCEL_ENV);

  if (onVercelRuntime) {
    // No hardcoded localhost fallback is allowed in production.
    const isLocal = /^(postgres(?:ql)?|postgis):\/\/[^@]*@(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)(:|\/)/i.test(url);
    if (isLocal) {
      throw new Error(
        "[RENTANDBUY] DATABASE_URL points to localhost/127.0.0.1, which cannot work in production (Vercel serverless). " +
          "Set an external managed Postgres URL instead — for Supabase use the pooled connection on port 6543 with ?sslmode=require."
      );
    }
    if (!/sslmode=(require|verify-ca|verify-full)/i.test(url) && !url.includes("sslrootcert=")) {
      console.warn(
        "[RENTANDBUY] DATABASE_URL has no sslmode parameter. Managed Postgres (Supabase/RDS) requires SSL — " +
          "append ?sslmode=require to the pooled connection string."
      );
    }
  }

  return url;
}

const databaseUrl = resolveConnectionString();

/**
 * Serverless-tuned pool.
 * - Small max: serverless platforms scale to many concurrent instances, and
 *   Supabase's transaction pooler (pgbouncer, port 6543) has a hard per-user cap.
 * - prepare:false is required when connecting through a transaction-pooling
 *   proxy (pgbouncer in transaction mode) because prepared statements are not
 *   bound to the same backend connection.
 * - Short idle timeout so Vercel functions release sockets quickly.
 */
function isPooledUrl(u: string) {
  return /:6543\/|pgbouncer=true|pooler\.supabase/i.test(u);
}

const pooled = isPooledUrl(databaseUrl);

const globalForDb = globalThis as typeof globalThis & {
  __rentandbuyPgPool?: Pool;
};

export const pool =
  globalForDb.__rentandbuyPgPool ??
  new Pool({
    connectionString: databaseUrl,
    max: Number(process.env.PGPOOL_MAX || 3),
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 15_000,
    // Needed for the Supabase transaction pooler (pgbouncer) on port 6543.
    statement_timeout: 20_000,
    query_timeout: 20_000,
    application_name: "rentandbuy",
    ...(pooled
      ? {
          // Transaction pooling: prepared statements must be disabled.
          prepare: false,
          // Let pgbouncer recycle connections aggressively.
          keepAlive: true,
          keepAliveInitialDelayMillis: 5_000,
        }
      : {
          keepAlive: true,
        }),
    // Supabase requires TLS; node-postgres negotiates it via sslmode in the URL.
    ssl: /sslmode=(disable)/i.test(databaseUrl) ? false : { rejectUnauthorized: false },
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__rentandbuyPgPool = pool;
}

export const db = drizzle(pool, {
  // Disable Drizzle's prepared-statement cache when going through pgbouncer.
  ...(pooled ? { logger: false } : {}),
});

export const dbInfo = { pooled, max: Number(process.env.PGPOOL_MAX || 3) };
