import { db } from "@/db";
import { users, passwordResets } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { hashPassword } from "@/lib/auth";
import { passwordStrength } from "@/lib/helpers";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  if (!b.token || !b.password) return Response.json({ error: "Token and new password are required." }, { status: 400 });
  if (b.password !== b.confirm) return Response.json({ error: "Passwords do not match." }, { status: 400 });
  if (passwordStrength(b.password) < 3) return Response.json({ error: "Password too weak — 8+ chars, uppercase, number, symbol." }, { status: 400 });
  const rows = await db.select().from(passwordResets).where(and(eq(passwordResets.token, b.token), eq(passwordResets.used, false))).limit(1);
  const tr = rows[0];
  if (!tr || new Date(tr.expiresAt) < new Date()) return Response.json({ error: "This reset link is invalid or expired. Request a new one." }, { status: 400 });
  await db.update(users).set({ passwordHash: await hashPassword(b.password) }).where(eq(users.id, tr.userId));
  await db.update(passwordResets).set({ used: true }).where(eq(passwordResets.id, tr.id));
  return Response.json({ ok: true });
}
