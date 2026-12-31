import { db } from "@/db";
import { notifyAdmins } from "@/lib/notify";
import { bookingRequests, users, payments } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed, getSettings } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeed();
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
  let rows;
  if (user.role === "vendor" || user.role === "super_admin") rows = await db.select().from(bookingRequests).orderBy(desc(bookingRequests.id));
  else rows = await db.select().from(bookingRequests).where(eq(bookingRequests.userId, user.id)).orderBy(desc(bookingRequests.id));
  return Response.json({ requests: rows });
}

export async function POST(req: Request) {
  await ensureSeed();
  const user = await getCurrentUser();
  const b = await req.json().catch(() => ({}));
  const s = await getSettings();
  const fee = Number(s.booking_fee || 2000);
  const ADMIN_BYPASS = false; // set true to let Super Admin book without paying

  // A booking request is only saved after a verified booking payment.
  if (!b.paymentReference) {
    return Response.json({ error: "Payment required before your booking can be submitted.", needsPayment: true, amount: fee }, { status: 402 });
  }
  if (!b.name?.trim() || !b.type) return Response.json({ error: "Name and type of request are required." }, { status: 400 });

  const [pay] = await db.select().from(payments).where(eq(payments.reference, String(b.paymentReference))).limit(1);
  if (!pay || pay.purpose !== "booking") return Response.json({ error: "Invalid booking payment reference." }, { status: 400 });
  if (pay.status !== "verified") return Response.json({ error: "Your payment has not been verified yet. Complete checkout first.", needsPayment: true, amount: fee }, { status: 402 });
  if (pay.consumed) return Response.json({ error: "This payment has already been used for a booking. Each booking needs its own verified payment.", needsPayment: true, amount: fee }, { status: 402 });
  const bypass = user?.role === "super_admin" && ADMIN_BYPASS;

  // Consume the payment (one booking per payment) and save the request.
  const payload = (pay.bookingPayload || {}) as any;
  await db.update(payments).set({ consumed: true }).where(eq(payments.id, pay.id));
  const name = (b.name || payload.name || "").trim();
  const [row] = await db.insert(bookingRequests).values({
    userId: user?.id ?? null,
    name, type: b.type || payload.type || "Accommodation",
    description: b.description || payload.description || "", location: b.location || payload.location || "",
    priceMin: Math.round(Number(b.priceMin || payload.priceMin) || 0), priceMax: Math.round(Number(b.priceMax || payload.priceMax) || 0),
    notifyAt: b.notifyAt || payload.notifyAt || "", status: "new", isRead: false,
  }).returning();
  void bypass;
  await notifyAdmins("New booking request", row.name + " requested " + row.type + ".", "/dashboard/admin");
  return Response.json({ request: row, paidReference: pay.reference, guest: !user }, { status: 201 });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || !(user.role === "vendor" || user.role === "super_admin") || (user.role === "super_admin" && user.status !== "active"))
    return Response.json({ error: "Super Admin / Vendor only" }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const patch: any = {};
  if (b.status) patch.status = b.status;
  if (b.isRead !== undefined) patch.isRead = !!b.isRead;
  if (b.served !== undefined) { if (user.role !== "super_admin") return Response.json({ error: "Admin only" }, { status: 403 }); patch.served = !!b.served; patch.isRead = true; }
  const [row] = await db.update(bookingRequests).set(patch).where(eq(bookingRequests.id, Number(b.id))).returning();
  return Response.json({ request: row });
}

export async function DELETE(req: Request) {
  // Booking removal: ACTIVE Super Admin / Vendor only.
  const user = await getCurrentUser();
  if (!user || !(user.role === "vendor" || user.role === "super_admin") || (user.role === "super_admin" && user.status !== "active"))
    return Response.json({ error: "Super Admin / Vendor only" }, { status: 403 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  await db.delete(bookingRequests).where(eq(bookingRequests.id, id));
  return Response.json({ ok: true });
}
