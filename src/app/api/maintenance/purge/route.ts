import { purgeExpiredListings } from "@/lib/expiry";
import { ensureSeed } from "@/lib/seed";

export const dynamic = "force-dynamic";

/**
 * GET/POST /api/maintenance/purge
 * Permanently deletes every expired listing and cleans up any bucket media.
 * Safe to call from a cron job / scheduled task. Also run opportunistically
 * by the app itself on listing reads.
 */
async function run(req: Request) {
  await ensureSeed();
  const url = new URL(req.url);
  // Optional shared secret; if set, callers must provide ?key= or x-purge-key
  const secret = process.env.PURGE_SECRET;
  if (!secret) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (secret) {
    const provided = url.searchParams.get("key") || req.headers.get("x-purge-key");
    if (provided !== secret) return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await purgeExpiredListings();
  return Response.json({ ok: true, ...result, ranAt: new Date().toISOString() });
}

export async function GET(req: Request) { return run(req); }
export async function POST(req: Request) { return run(req); }
