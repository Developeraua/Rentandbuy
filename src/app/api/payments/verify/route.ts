import { db } from "@/db";
import { notifyAdmins } from "@/lib/notify";
import { payments, unlocks } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { paymentOwner } from "@/lib/payOwner";

export const dynamic = "force-dynamic";

export async function markVerified(p: any) {
  if (p.status === "verified") return p;
  await db.update(payments).set({ status: "verified" }).where(eq(payments.id, p.id));
  if (p.purpose === "listing_unlock" && p.listingId && !p.guestKey) {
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
    if (p.purpose === "vendor_upload_fee") return Response.json({ error: "Sign in required" }, { status: 401 });
    const owner = await paymentOwner(false);
    if (!p.guestKey || p.guestKey !== owner.guestKey) return Response.json({ error: "This payment belongs to another browser." }, { status: 403 });
  } else if (p.userId !== user.id && user.role !== "super_admin" && !p.guestKey) {
    return Response.json({ error: "This payment belongs to another account." }, { status: 403 });
  }
  if (p.status === "verified") return Response.json({ ok: true, payment: p, already: true });

  const secret = process.env.PAYSTACK_SECRET_KEY || "";
  if (!secret) return Response.json({ error: "Payment is not configured yet" }, { status: 503 });
  try {
    const r = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(p.reference)}`, {
      headers: { Authorization: `Bearer ${secret}` },
    });
    const d: any = await r.json();
    if (!d.status || d.data?.status !== "success" || d.data?.amount !== p.amount * 100 || d.data?.currency !== "NGN")
      return Response.json({ error: "Paystack verification failed or amount mismatch." }, { status: 400 });
  } catch { return Response.json({ error: "Could not reach Paystack to verify." }, { status: 502 }); }
  const verified = await markVerified(p);
  await notifyAdmins("Payment verified", "NGN " + Number(verified.amount).toLocaleString() + " - " + verified.purpose + " (" + verified.reference + ").", "/dashboard/admin");
  return Response.json({ ok: true, payment: verified });
}


