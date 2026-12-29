import { db } from "@/db";
import { listings, users, unlocks } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed, getSettings } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await ensureSeed();
  const { id } = await params;
  const rows = await db.select().from(listings).where(eq(listings.id, Number(id))).limit(1);
  if (!rows[0]) return Response.json({ error: "Listing not found" }, { status: 404 });
  const l = rows[0];
  const user = await getCurrentUser();
  // Expired listings are hidden from everyone except their uploader / an admin.
  if (l.expiresAt && new Date(l.expiresAt) <= new Date()
      && !(user && (user.id === l.vendorId || user.role === "super_admin")))
    return Response.json({ error: "This listing has expired and is no longer available." }, { status: 410 });
  const vRows = await db.select().from(users).where(eq(users.id, l.vendorId)).limit(1);
  const vendor = vRows[0];
  const settings = await getSettings();
  // Category paywall toggle OFF => free for everyone, no payment verification.
  let unlocked = settings[`paywall_${l.category}`] === "0"
    || !!(user && (user.id === l.vendorId || user.role === "super_admin"));
  if (user && !unlocked) {
    const u = await db.select().from(unlocks).where(and(eq(unlocks.userId, user.id), eq(unlocks.listingId, l.id))).limit(1);
    unlocked = !!u[0];
  }
  const adminUpload = vendor?.role === "super_admin";
  // ALL categories: the uploader's identity (name, company, phone) stays hidden
  // until a verified payment. No vendor details are exposed pre-payment anywhere.
  const hideProfile = !unlocked;
  return Response.json({
    listing: { ...l, vendorName: hideProfile ? null : vendor?.name, vendorCompany: hideProfile ? null : vendor?.company },
    unlocked, phoneLocked: !unlocked,
    // uploaderIsAdmin is deliberately omitted pre-payment; only an unlocked viewer learns this is an admin post
    uploaderIsAdmin: unlocked ? adminUpload : undefined,
    profileLocked: hideProfile,
    vendorPhone: unlocked ? vendor?.phone : null,
    user: user ? { id: user.id, role: user.role, name: user.name } : null,
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
  const rows = await db.select().from(listings).where(eq(listings.id, Number(id))).limit(1);
  if (!rows[0]) return Response.json({ error: "Not found" }, { status: 404 });
  if (user.id !== rows[0].vendorId && user.role !== "super_admin") return Response.json({ error: "You can only edit your own listings." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const patch: any = {};
  ["nameType", "productType", "location", "waterSource", "electricitySource", "size", "description"].forEach(k => { if (b[k] !== undefined) patch[k] = b[k]; });
  if (b.price !== undefined) patch.price = Math.round(Number(b.price));
  if (Array.isArray(b.mediaUrls)) patch.mediaUrls = b.mediaUrls;
  if (b.isFeatured !== undefined) patch.isFeatured = !!b.isFeatured;
  const [row] = await db.update(listings).set(patch).where(eq(listings.id, Number(id))).returning();
  return Response.json({ listing: row });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
  const rows = await db.select().from(listings).where(eq(listings.id, Number(id))).limit(1);
  if (!rows[0]) return Response.json({ error: "Not found" }, { status: 404 });
  if (user.id !== rows[0].vendorId && user.role !== "super_admin") return Response.json({ error: "You can only delete your own listings." }, { status: 403 });
  await db.delete(listings).where(eq(listings.id, Number(id)));
  return Response.json({ ok: true });
}
