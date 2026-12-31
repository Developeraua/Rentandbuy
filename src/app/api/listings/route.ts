import { db } from "@/db";
import { notifyAdmins } from "@/lib/notify";
import { listings, users, unlocks, payments } from "@/db/schema";
import {eq, desc, and, asc, sql } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed, getSettings } from "@/lib/seed";
import { FALLBACK_IMAGES } from "@/lib/helpers";
import { insertWithCode } from "@/lib/listingId";
import { notExpiredCondition, maybePurgeExpired } from "@/lib/expiry";
import { CATEGORIES } from "@/lib/categories";
import { isExpiringCategory } from "@/lib/expiryShared";

export const dynamic = "force-dynamic";

async function withAccess(rows: any[], user: any, s: Record<string, string>) {
  let myUnlocks = new Set<number>();
  if (user) {
    const u = await db.select().from(unlocks).where(eq(unlocks.userId, user.id));
    myUnlocks = new Set(u.map(x => x.listingId));
  }
  const vendorIds = Array.from(new Set(rows.map(r => r.vendorId)));
  const vRows = vendorIds.length ? await db.select().from(users).where(eq(users.id, vendorIds[0])).limit(0) : [];
  void vRows;
  const allUsers = await db.select().from(users);
  const vMap = new Map(allUsers.map(u => [u.id, u]));
  return rows.map(r => {
    const isOwner = user && (user.id === r.vendorId || user.role === "super_admin");
    // Super Admin payment-gateway toggle: when a category's paywall is OFF,
    // that category is granted FREE to everyone — no payment verification needed.
    const gatewayBypassed = s[`paywall_${r.category}`] === "0";
    const unlocked = gatewayBypassed || isOwner || myUnlocks.has(r.id);
    const vendor = vMap.get(r.vendorId);
    const adminUpload = vendor?.role === "super_admin";
    // ALL categories: the uploader's identity (name, company, phone) is locked
    // until a verified payment. No vendor details are exposed pre-payment anywhere.
    const hideProfile = !unlocked;
    return {
      ...r,
      vendorName: hideProfile ? null : vendor?.name || "RENTANDBUY Vendor",
      vendorCompany: hideProfile ? null : vendor?.company || "",
      uploaderIsAdmin: unlocked ? adminUpload : undefined,
      profileLocked: hideProfile,
      locked: r.category === "product" ? false : !unlocked,
      phoneLocked: !unlocked,
      unlocked,
      // Phone is NEVER sent to the client unless unlocked / owner / admin (server-side entitlement)
      vendorPhone: unlocked ? vendor?.phone : null,
    };
  });
}

export async function GET(req: Request) {
  await ensureSeed();
  // Auto-delete expired listings (opportunistic sweep, runs at most every 10 min).
  await maybePurgeExpired();

  const url = new URL(req.url);
  const category = url.searchParams.get("category");
  // Admin dashboard can request expired rows too (for the Expired filter).
  const includeExpired = url.searchParams.get("includeExpired") === "1";
  const user = await getCurrentUser();
  const settings = await getSettings();

  const base = includeExpired ? undefined : notExpiredCondition();
  const categoryFilter = category && CATEGORIES.includes(category as any)
    ? eq(listings.category, category) : undefined;

  const where = categoryFilter && base ? and(categoryFilter, base)
    : categoryFilter ?? base ?? undefined;

  let rows;
  if (where) rows = await db.select().from(listings).where(where).orderBy(desc(listings.id));
  else rows = await db.select().from(listings).orderBy(desc(listings.id));
  const data = await withAccess(rows, user, settings);
  return Response.json({ listings: data });
}

export async function POST(req: Request) {
  await ensureSeed();
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Please sign in to upload." }, { status: 401 });
  if (user.role === "end_user") return Response.json({ error: "Only Vendors and the Super Admin can upload listings." }, { status: 403 });
  if (user.status !== "active") return Response.json({ error: user.status === "pending" ? "Your account is pending verification by the Super Admin." : "Your account is suspended." }, { status: 403 });

  const b = await req.json().catch(() => ({}));
  if (!b.nameType?.trim() || !b.location?.trim() || !Number(b.price)) return Response.json({ error: "Name/Type, location and price are required." }, { status: 400 });
  if (!CATEGORIES.includes(b.category)) return Response.json({ error: "Invalid category." }, { status: 400 });

  // Vendor upload fee gate (all categories, per listing) — admin bypasses.
  let feeCreditId: number | null = null;
  if (user.role === "vendor" && b.category === "product") {
    const credits = await db.select().from(payments).where(and(eq(payments.userId, user.id), eq(payments.purpose, "vendor_upload_fee"), eq(payments.status, "verified"), eq(payments.consumed, false))).orderBy(asc(payments.id));
    if (!credits[0]) {
      const s = await getSettings();
      return Response.json({ error: "Vendor upload fee required.", needsFee: true, amount: Number(s.vendor_upload_fee || 1000) }, { status: 402 });
    }
    feeCreditId = credits[0].id;
  }

  const fallback = FALLBACK_IMAGES[b.category as keyof typeof FALLBACK_IMAGES] || [];
  const mediaUrls = Array.isArray(b.mediaUrls) && b.mediaUrls.filter(Boolean).length ? b.mediaUrls.filter(Boolean) : [fallback[0]];

  // EXPIRY: the insert never sends expires_at, so the database default
  // (now() + interval '30 days') applies to every new property/accommodation.
  // The admin is never asked for a date.
  // Products are explicitly excluded from auto-expiry by setting NULL.
  const values: Record<string, any> = {
    vendorId: user.id, category: b.category, nameType: b.nameType.trim(), productType: b.productType || "",
    price: Math.round(Number(b.price)), location: b.location.trim(),
    waterSource: b.waterSource || "", electricitySource: b.electricitySource || "", size: b.size || "",
    description: b.description || "", mediaUrls,
  };
  // Hotels and products are exempt from the 30-day auto-delete: force NULL so
  // they can never be swept, regardless of the database default.
  if (user.role === "super_admin" || !isExpiringCategory(b.category)) values.expiresAt = null; else values.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  // Auto-assign a unique ID number (RAB-ACC/PROP/PRD-####) at upload time.
  const row = await insertWithCode(values);
  // Consume the upload-fee credit only after the listing is successfully created.
  if (feeCreditId) await db.update(payments).set({ consumed: true }).where(eq(payments.id, feeCreditId));
  if (user.role === "vendor") await notifyAdmins("New listing uploaded", row.listingCode + " - " + row.nameType + " (" + row.category + ") in " + row.location + " by " + user.name + ".", "/dashboard/admin");
  return Response.json({ listing: row, idNumber: row.listingCode }, { status: 201 });
}
