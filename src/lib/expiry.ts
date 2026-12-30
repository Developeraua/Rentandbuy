import { db } from "@/db";
import { listings, users } from "@/db/schema";
import { and, lt, isNotNull, eq, inArray, or, gt, sql } from "drizzle-orm";
import { isNull } from "drizzle-orm";
import { EXPIRY_MS, isExpiringCategory, expiryDateFrom } from "./expiryShared";

export { EXPIRY_DAYS, EXPIRY_MS, isExpiringCategory, expiryDateFrom, expiryState } from "./expiryShared";

type Row = { id: number; listingCode: string | null; mediaUrls: string[] | null; category: string };

/** Extract Supabase Storage paths from a listing's media URLs (if any). */
function storageObjectsFrom(row: Row): { bucket: string; path: string }[] {
  const out: { bucket: string; path: string }[] = [];
  for (const raw of row.mediaUrls || []) {
    try {
      const u = new URL(raw);
      // /storage/v1/object/public/<bucket>/<path>
      const m = u.pathname.match(/^\/storage\/v1\/object\/(?:public|authenticated)\/([^/]+)\/(.+)$/);
      if (m) out.push({ bucket: m[1], path: decodeURIComponent(m[2]) });
    } catch { /* data URL or relative path — nothing stored in a bucket */ }
  }
  return out;
}

/** Delete media objects from Supabase Storage so no orphan files remain. */
async function purgeStorageObjects(objects: { bucket: string; path: string }[]) {
  const url = process.env.NEXT_PUBLIC_SUPABSE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || objects.length === 0) return { attempted: 0, deleted: 0 };

  const byBucket = new Map<string, string[]>();
  for (const o of objects) {
    if (!byBucket.has(o.bucket)) byBucket.set(o.bucket, []);
    byBucket.get(o.bucket)!.push(o.path);
  }

  let deleted = 0;
  for (const [bucket, paths] of byBucket) {
    try {
      const r = await fetch(`${url}/storage/v1/object/${bucket}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ prefixes: paths }),
      });
      if (r.ok) deleted += paths.length;
    } catch { /* network error — leave for the next sweep */ }
  }
  return { attempted: objects.length, deleted };
}

/**
 * Permanently delete every expired listing.
 * Returns the deleted rows so the caller can clean up related data/storage.
 */
export async function purgeExpiredListings(): Promise<{ deleted: number; storage: { attempted: number; deleted: number } }> {
  const expired: Row[] = await db
    .select({ id: listings.id, listingCode: listings.listingCode, mediaUrls: listings.mediaUrls, category: listings.category })
    .from(listings)
    .where(and(isNotNull(listings.expiresAt), lt(listings.expiresAt, new Date())));

  if (expired.length === 0) return { deleted: 0, storage: { attempted: 0, deleted: 0 } };

  // Clean up media files stored in a bucket before removing the rows.
  const objects = expired.flatMap(storageObjectsFrom);
  const storage = await purgeStorageObjects(objects);

  const ids = expired.map(e => e.id);
  await db.delete(listings).where(inArray(listings.id, ids));

  return { deleted: ids.length, storage };
}

/** Opportunistic sweep — runs at most once every 10 minutes per server instance. */
let lastSweep = 0;
export async function maybePurgeExpired() {
  const now = Date.now();
  if (now - lastSweep < 10 * 60 * 1000) return null;
  lastSweep = now;
  try { return await purgeExpiredListings(); } catch { return null; }
}

/** Extend a listing's expiry by 30 days from right now. */
export async function renewListing(id: number) {
  const next = expiryDateFrom(new Date());
  const [row] = await db.update(listings).set({ expiresAt: next }).where(eq(listings.id, id)).returning();
  return row;
}

/** SQL fragment used by every read query so expired listings never display. */
export const notExpiredCondition = () =>
  or(sql`${listings.expiresAt} IS NULL`, gt(listings.expiresAt, new Date()));
