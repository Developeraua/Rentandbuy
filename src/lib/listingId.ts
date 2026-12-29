import { db } from "@/db";
import { listings } from "@/db/schema";
import { eq, isNull } from "drizzle-orm";

const PREFIX: Record<string, string> = {
  accommodation: "ACC",
  hotel: "HTL",
  property: "PROP",
  product: "PRD",
};

export const codePrefix = (category: string) => PREFIX[category] || "GEN";

/** Build the next per-category ID, e.g. RAB-ACC-0001. */
export async function nextListingCode(category: string): Promise<string> {
  const rows = await db
    .select({ code: listings.listingCode })
    .from(listings)
    .where(eq(listings.category, category));
  let max = 0;
  for (const r of rows) {
    const m = r.code?.match(/(\d+)$/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `RAB-${codePrefix(category)}-${String(max + 1).padStart(4, "0")}`;
}

/** Insert a listing with a freshly generated unique ID, retrying on rare collisions. */
export async function insertWithCode(values: any) {
  let lastErr: any;
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = await nextListingCode(values.category);
    try {
      const [row] = await db.insert(listings).values({ ...values, listingCode: code }).returning();
      return row;
    } catch (e: any) {
      lastErr = e;
      const msg = String(e?.message || "");
      // unique violation on listing_code -> compute the next number and retry
      if (e?.code === "23505" || msg.includes("listing_code")) continue;
      throw e;
    }
  }
  throw lastErr || new Error("Could not assign a listing ID");
}

/** Assign IDs to any pre-existing listings that don't have one yet (idempotent). */
export async function backfillListingCodes() {
  const missing = await db.select().from(listings).where(isNull(listings.listingCode));
  for (const l of missing) {
    const code = await nextListingCode(l.category);
    try {
      await db.update(listings).set({ listingCode: code }).where(eq(listings.id, l.id));
    } catch {
      // collision: recompute next pass
    }
  }
}
