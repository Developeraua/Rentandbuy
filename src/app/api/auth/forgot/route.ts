import { db } from "@/db";
import { users, passwordResets } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ensureSeed } from "@/lib/seed";
import crypto from "crypto";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  await ensureSeed();
  const b = await req.json().catch(() => ({}));
  const rows = await db.select().from(users).where(eq(users.email, (b.email || "").toLowerCase())).limit(1);
  if (!rows[0]) return Response.json({ error: "No account found with that email." }, { status: 404 });
  const token = crypto.randomBytes(24).toString("hex");
  await db.insert(passwordResets).values({ userId: rows[0].id, token, expiresAt: new Date(Date.now() + 1000 * 60 * 60) });
  // In production this token is emailed via Resend/SMTP to the user.
  // Demo mode returns it so the flow can be tested without an SMTP provider.
  return Response.json({ ok: true, token, message: "Reset token created (demo mode: shown here, in production emailed to you)." });
}
