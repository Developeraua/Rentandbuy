import { db } from "@/db";
import { bypassKeys, listings, unlocks, users } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";
import crypto from "crypto";

export const dynamic = "force-dynamic";

// Unambiguous 11-character mixed alphabet (no 0/O, 1/I/L to avoid misreading).
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789abcdefghjkmnpqrstuvwxyz";

function makeCode(): string {
  const bytes = crypto.randomBytes(11);
  let out = "";
  for (let i = 0; i < 11; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

/** GET — list recently generated keys (newest first) for the Control page. */
export async function GET() {
  await ensureSeed();
  const rows = await db.select().from(bypassKeys).orderBy(desc(bypassKeys.id)).limit(25);
  return Response.json({ keys: rows });
}

/**
 * POST — generate a fresh one-time key bound to ONE specific listing.
 * Body: { listingId } | { listingCode } — ACTIVE Super Admin only.
 * Every click generates a NEW random 11-character code.
 */
export async function POST(req: Request) {
  await ensureSeed();
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "super_admin" || admin.status !== "active")
    return Response.json({ error: "Active Super Admin only" }, { status: 403 });
  const b = await req.json().catch(() => ({}));

  let listingId = Number(b.listingId);
  let listingCode: string | null = null;

  if (!listingId && b.listingCode) {
    const [l] = await db.select().from(listings).where(eq(listings.listingCode, String(b.listingCode).trim())).limit(1);
    if (!l) return Response.json({ error: "No listing found with that ID number." }, { status: 404 });
    listingId = l.id;
  }
  if (!listingId) return Response.json({ error: "Choose the listing the key should unlock." }, { status: 400 });

  const [l] = await db.select().from(listings).where(eq(listings.id, listingId)).limit(1);
  if (!l) return Response.json({ error: "Listing not found." }, { status: 404 });
  listingCode = l.listingCode || `#${l.id}`;

  const createdBy = `${admin.name} (${admin.email})`;

  // Guarantee uniqueness of the 11-char code.
  let code = makeCode();
  for (let i = 0; i < 10; i++) {
    const clash = await db.select({ id: bypassKeys.id }).from(bypassKeys).where(eq(bypassKeys.code, code)).limit(1);
    if (!clash[0]) break;
    code = makeCode();
  }

  const [row] = await db.insert(bypassKeys).values({
    code, listingId, listingCode, purpose: "listing_unlock", status: "active", createdBy,
  }).returning();

  return Response.json({
    key: row,
    // Human-friendly usage instruction for the holder of the key.
    message: `Key created for ${listingCode}. It unlocks that one listing once, then expires.`,
  }, { status: 201 });
}

/**
 * PUT — redeem a key: grants a one-time unlock to the ONE bound listing.
 * Idempotent-safe: an already-used key is rejected (never re-usable).
 * Body: { code }
 */
export async function PUT(req: Request) {
  await ensureSeed();
  const b = await req.json().catch(() => ({}));
  const raw = String(b.code || "").trim();

  if (!raw) return Response.json({ error: "Enter your access key." }, { status: 400 });
  if (!/^[A-Za-z0-9]{11}$/.test(raw))
    return Response.json({ error: "Invalid key format — it must be exactly 11 letters/numbers." }, { status: 400 });

  // Normalise ambiguous characters so honest typos still work (O->0, I/L->1).
  const norm = (s: string) => s.toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1");
  const rows = await db.select().from(bypassKeys);
  const key = rows.find(k => norm(k.code) === norm(raw));

  if (!key) return Response.json({ error: "This key does not exist. Check it and try again." }, { status: 404 });

  if (key.status === "used")
    return Response.json({
      error: "This key has already been used and has expired. Each key works once only.",
      expired: true, usedAt: key.usedAt,
    }, { status: 410 });

  const [listing] = await db.select().from(listings).where(eq(listings.id, key.listingId)).limit(1);
  if (!listing) return Response.json({ error: "The listing this key points to no longer exists." }, { status: 404 });

  const viewer = await getCurrentUser();

  // Atomic claim: only one request can flip active -> used.
  const claimed = await db.update(bypassKeys)
    .set({ status: "used", usedAt: new Date(), usedByUserId: viewer?.id ?? null })
    .where(and(eq(bypassKeys.id, key.id), eq(bypassKeys.status, "active")))
    .returning();

  if (!claimed[0])
    return Response.json({
      error: "This key was just used by someone else and has expired. Keys work once only.",
      expired: true,
    }, { status: 410 });

  // Grant the unlock for that single listing (user_id is null for guests).
  try { await db.insert(unlocks).values({ userId: viewer?.id ?? null, listingId: key.listingId }); }
  catch { /* already unlocked for this user */ }

  return Response.json({
    ok: true,
    listingId: key.listingId,
    listingCode: key.listingCode || listing.listingCode,
    nameType: listing.nameType,
    message: "Key accepted — access granted. This key is now expired and cannot be used again.",
    key: claimed[0],
  }, { status: 200 });
}
