import { db } from "@/db";
import { payments } from "@/db/schema";
import { eq } from "drizzle-orm";
import { markVerified } from "../verify/route";
import crypto from "crypto";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const raw = await req.text();
  try {
    const evt = JSON.parse(raw);
    const reference = evt.payload?.reference || evt.data?.reference;
    const status = evt.payload?.status || evt.data?.status;
    if (reference && status === "SUCCESS") {
      const rows = await db.select().from(payments).where(eq(payments.reference, reference)).limit(1);
      const p = rows[0];
      const secret = process.env.OPAY_SECRET_KEY || "";
      const merchantId = process.env.OPAY_MERCHANT_ID || "";
      if (p && secret && merchantId) {
        const payload = JSON.stringify({ country: "NG", reference });
        const signature = crypto.createHmac("sha512", secret).update(payload).digest("hex");
        const r = await fetch("https://liveapi.opaycheckout.com/api/v1/international/cashier/status", {
          method: "POST",
          headers: { Authorization: `Bearer ${signature}`, MerchantId: merchantId, "Content-Type": "application/json" },
          body: payload,
        });
        const d: any = await r.json();
        if (d.data?.status === "SUCCESS" && (!d.data.amount || d.data.amount.total === p.amount * 100))
          await markVerified(p);
      }
    }
  } catch {}
  return Response.json({ ok: true });
}
