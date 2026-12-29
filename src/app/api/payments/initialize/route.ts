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
  if (!user && purpose !== "booking") {
    return Response.json({ error: "Please sign in first — then return to pay." }, { status: 401 });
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
  if (!user && purpose === "booking") {
    const admin = await db.select().from(users).where(eq(users.email, "rentandbuysite@gmail.com")).limit(1);
    systemUserId = admin[0]?.id ?? null;
  }

  const merchantId = process.env.OPAY_MERCHANT_ID || "";
const publicKey = process.env.OPAY_PUBLIC_KEY || "";
let authorizationUrl: string | null = null;
let gateway = "opay-demo";
if (merchantId && publicKey) {
  try {
    const site = process.env.NEXT_PUBLIC_SITE_URL || "https://rentandbuy.ng";
    const r = await fetch("https://liveapi.opaycheckout.com/api/v1/international/cashier/create", {
      method: "POST",
      headers: { Authorization: `Bearer ${publicKey}`, MerchantId: merchantId, "Content-Type": "application/json" },
      body: JSON.stringify({
        country: "NG", reference,
        amount: { total: amount * 100, currency: "NGN" },
        returnUrl: `${site}/payment/callback?reference=${reference}`,
        callbackUrl: `${site}/api/payments/webhook`,
        cancelUrl: `${site}/payment/callback?reference=${reference}`,
        expireAt: 30,
        product: { name: `RentAndBuy ${purpose}`, description: `Payment for ${purpose}` },
        userInfo: { userEmail: user ? user.email : (b.booking?.email || "guest@rentandbuy.ng"), userName: user?.name || b.booking?.name || "Guest" },
      }),
    });
    const d: any = await r.json();
    if (d.code === "00000" && d.data?.cashierUrl) { authorizationUrl = d.data.cashierUrl; gateway = "opay"; }
  } catch { /* fall back to demo checkout */ }
}

await db.insert(payments).values({
    userId: ownerUserId ?? systemUserId ?? 1, // guest bookings ride on the platform account
    listingId: b.listingId || null, purpose, amount, gateway, reference, status: "pending",
    bookingPayload: purpose === "booking" ? (b.booking || null) : null,
    guestKey: owner.guestKey || null,
    guestName: purpose === "booking" && !user ? (b.booking?.name || null) : null,
  });
  return Response.json({ reference, amount, gateway, authorizationUrl, mode: gateway === "opay" ? "live" : "demo" });
}

