import { db } from "@/db";
import { payments, users, listings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed, getSettings } from "@/lib/seed";
import { paymentOwner, isValidPurpose } from "@/lib/payOwner";
import crypto from "crypto";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  await ensureSeed();
  const user = await getCurrentUser();
  const b = await req.json().catch(() => ({}));
  const purpose: any = isValidPurpose(b.purpose) ? b.purpose : "listing_unlock";

  // Everything except a booking payment requires a signed-in account.
  // Booking payments are allowed for guests (any site visitor) — paid before submit.
  if (!user && purpose === "vendor_upload_fee") {
    return Response.json({ error: "Please Pay securely with card or transfer. No account needed." }, { status: 401 });
  }
  if (purpose === "listing_unlock" && !b.listingId) return Response.json({ error: "Listing reference missing." }, { status: 400 });
  if (purpose === "booking" && (!b.booking || !b.booking.name?.trim() || !b.booking.type))
    return Response.json({ error: "Booking details are required before payment." }, { status: 400 });

  const s = await getSettings();

  // Resolve the fee server-side so the client can never dictate the amount.
  // Products carry their own (lower) unlock fee; accommodations/properties use unlock_fee.
  let amount: number;
  if (purpose === "vendor_upload_fee") amount = Number(s.vendor_upload_fee || 1000);
  else if (purpose === "booking") amount = Number(s.booking_fee || 2000);
  else {
    const [listing] = await db.select({ category: listings.category })
      .from(listings).where(eq(listings.id, Number(b.listingId))).limit(1);
    amount = listing?.category === "product"
      ? Number(s.product_unlock_fee || 200)
      : Number(s.unlock_fee || 1000);
  }
  const reference = "RAB-" + Date.now() + "-" + crypto.randomBytes(4).toString("hex").toUpperCase();

  // Owner: logged-in user, or a stable guest cookie id for booking payments.
  const owner = await paymentOwner(false); // no cookie set needed here
  const ownerUserId = user?.id ?? null;

  // Guest booking payments can't satisfy the NOT NULL userId foreign key, so we
  // attribute them to the platform owner (super admin) and keep the real guest's
  // details on the payment row itself (guestName/guestKey/bookingPayload).
  let systemUserId: number | null = null;
  if (!user) {
    const admin = await db.select().from(users).where(eq(users.email, "rentandbuysite@gmail.com")).limit(1);
    systemUserId = admin[0]?.id ?? null;
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY || "";
  if (!secretKey) return Response.json({ error: "Payment is not configured yet" }, { status: 503 });
  const email = user?.email || b.booking?.email || "guest@rentandbuy.ng";
  let authorizationUrl: string | null = null;
  const gateway = "paystack";
  try {
    const site = process.env.NEXT_PUBLIC_SITE_URL || "https://rentandbuy-mu.vercel.app";
    const r = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        amount: amount * 100,
        reference,
        currency: "NGN",
        callback_url: `${site}/payment/callback?reference=${reference}`,
        metadata: { purpose, listingId: b.listingId || null },
      }),
    });
    const d: any = await r.json();
    if (!d.status || !d.data?.authorization_url) {
      return Response.json({ error: d.message || "Could not start payment" }, { status: 502 });
    }
    authorizationUrl = d.data.authorization_url;
  } catch {
    return Response.json({ error: "Could not reach Paystack" }, { status: 502 });
  }

await db.insert(payments).values({
    userId: ownerUserId ?? systemUserId ?? 1, // guest bookings ride on the platform account
    listingId: b.listingId || null, purpose, amount, gateway, reference, status: "pending",
    bookingPayload: purpose === "booking" ? (b.booking || null) : null,
    guestKey: owner.guestKey || null,
    guestName: purpose === "booking" && !user ? (b.booking?.name || null) : null,
  });
  return Response.json({ reference, amount, gateway, authorizationUrl, mode: "live" });
}

