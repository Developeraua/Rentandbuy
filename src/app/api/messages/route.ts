import { db } from "@/db";
import { messages } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";
import { isValidEmail, isValidNigerianPhone } from "@/lib/helpers";

export const dynamic = "force-dynamic";
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "super_admin") return Response.json({ error: "Super Admin only" }, { status: 403 });
  const rows = await db.select().from(messages).orderBy(desc(messages.id));
  return Response.json({ messages: rows });
}
export async function POST(req: Request) {
  await ensureSeed();
  const b = await req.json().catch(() => ({}));
  if (!b.name?.trim() || !b.message?.trim()) return Response.json({ error: "Name and message are required." }, { status: 400 });
  if (b.tel && !isValidNigerianPhone(b.tel)) return Response.json({ error: "Please enter a valid Nigerian phone number." }, { status: 400 });
  if (b.email && !isValidEmail(b.email)) return Response.json({ error: "Please enter a valid email." }, { status: 400 });
  const [row] = await db.insert(messages).values({ name: b.name.trim(), tel: b.tel || "", email: b.email || "", subject: b.subject || "", message: b.message.trim() }).returning();
  // Production: email a copy to rentandbuysite@gmail.com via Resend/SMTP here.
  // The message is durably saved and visible in the Super Admin dashboard regardless.
  console.log(`[RENTANDBUY] New message for rentandbuysite@gmail.com from ${row.name}: ${row.subject || row.message.slice(0, 80)}`);
  return Response.json({ message: row }, { status: 201 });
}
export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "super_admin") return Response.json({ error: "Super Admin only" }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  if (b.action === "delete") { await db.delete(messages).where(eq(messages.id, Number(b.id))); return Response.json({ ok: true }); }
  const [row] = await db.update(messages).set({ isRead: true }).where(eq(messages.id, Number(b.id))).returning();
  return Response.json({ message: row });
}
