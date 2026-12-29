import { db } from "@/db";
import { payments } from "@/db/schema";
import { eq } from "drizzle-orm";
import { markVerified } from "../verify/route";
import crypto from "crypto";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const raw = await req.text();
  const secret = process.env.PAYSTACK_SECRET_KEY || "";
  if (!secret) return Response.json({ error: "Not configured" }, { status: 503 });
  const signature = req.headers.get("x-paystack-signature") || "";
  const expected = crypto.createHmac("sha512", secret).update(raw).digest("hex");
  if (signature !== expected) return Response.json({ error: "Invalid signature" }, { status: 401 });
  try {
    const evt = JSON.parse(raw);
    if (evt.event === "charge.success" && evt.data?.reference) {
      const rows = await db.select().from(payments).where(eq(payments.reference, evt.data.reference)).limit(1);
      const p = rows[0];
      if (p && evt.data.amount === p.amount * 100 && evt.data.currency === "NGN") {
        await markVerified(p);
      }
    }
  } catch {}
  return Response.json({ ok: true });
}
