import { createHmac } from "crypto";
import { db } from "@/db";
import { payments, unlocks } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { paymentOwner } from "@/lib/payOwner";

export const dynamic = "force-dynamic";

export async function markVerified(p: any) {
  if (p.status === "verified") return p;
  await db.update(payments).set({ status: "verified" }).where(eq(payments.id, p.id));
  if (p.purpose === "listing_unlock" && p.listingId) {
    try { await db.insert(unlocks).values({ userId: p.userId, listingId: p.listingId, paymentId: p.id }); } catch { /* already unlocked */ }
  }
  return { ...p, status: "verified" };
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  const b = await req.json().catch(() => ({}));
  const rows = await db.select().from(payments).where(eq(payments.reference, b.reference || "")).limit(1);
  const p = rows[0];
  if (!p) return Response.json({ error: "Payment reference not found." }, { status: 404 });

  // Ownership check: a guest booking payment is owned by the browser that started it
  // (stable httpOnly guest cookie), so a guest can verify their own booking payment.
  if (!user) {
    if (p.purpose !== "booking") return Response.json({ error: "Sign in required" }, { status: 401 });
    const owner = await paymentOwner(false);
    if (!p.guestKey || p.guestKey !== owner.guestKey) return Response.json({ error: "This payment belongs to another browser." }, { status: 403 });
  } else if (p.userId !== user.id && user.role !== "super_admin" && !(p.purpose === "booking" && p.guestKey)) {
    return Response.json({ error: "This payment belongs to another account." }, { status: 403 });
  }
  if (p.status === "verified") return Response.json({ ok: true, payment: p, already: true });

  const secret = process.env.OPAY_SECRET_KEY || "";
const merchantId = process.env.OPAY_MERCHANT_ID || "";
if (secret && merchantId && p.gateway === "opay") {
  try {
    const payload = JSON.stringify({ country: "NG", reference: p.reference });
    const signature = createHmac("sha512", secret).update(payload).digest("hex");
    const r = await fetch("https://liveapi.opaycheckout.com/api/v1/international/cashier/status", {
      method: "POST",
      headers: { Authorization: `Bearer ${signature}`, MerchantId: merchantId, "Content-Type": "application/json" },
      body: payload,
    });
    const d: any = await r.json();
    if (!d.data || d.data.status !== "SUCCESS" || (d.data.amount && d.data.amount.total !== p.amount * 100))
      return Response.json({ error: "OPay verification failed or amount mismatch." }, { status: 400 });
  } catch { return Response.json({ error: "Could not reach OPay to verify." }, { status: 502 }); }
}
// Demo mode (no live key): the checkout modal has completed; server marks verified
  // (in live mode the webhook below does the same idempotently).
  const verified = await markVerified(p);
  return Response.json({ ok: true, payment: verified });
}


