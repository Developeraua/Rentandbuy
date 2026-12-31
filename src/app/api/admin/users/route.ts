import { db } from "@/db";
import { notifyUser } from "@/lib/notify";
import { users } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";
import { cleanUser } from "@/lib/helpers";

export const dynamic = "force-dynamic";
const ROOT_ADMIN_EMAIL = "rentandbuysite@gmail.com";

async function guard() {
  await ensureSeed();
  // Managing user/admin accounts: ACTIVE Super Admin only.
  const u = await getCurrentUser();
  if (!u || u.role !== "super_admin" || u.status !== "active") return null;
  return u;
}

export async function GET() {
  const admin = await guard();
  if (!admin) return Response.json({ error: "Active Super Admin only" }, { status: 403 });
  const rows = await db.select().from(users).orderBy(desc(users.id));
  return Response.json({ users: rows.map(cleanUser) });
}

export async function PATCH(req: Request) {
  await guard();
  const b = await req.json().catch(() => ({}));
  const id = Number(b.id);
  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!target) return Response.json({ error: "User not found." }, { status: 404 });
  // Root admin (founder) account stays protected from restriction by anyone.
  if (target.email === ROOT_ADMIN_EMAIL)
    return Response.json({ error: "The root Super Admin account cannot be modified." }, { status: 403 });
  const patch: any = {};
  if (b.status && ["active", "pending", "suspended"].includes(b.status)) patch.status = b.status;
  if (b.role && ["end_user", "vendor", "super_admin"].includes(b.role)) patch.role = b.role;
  const [row] = await db.update(users).set(patch).where(eq(users.id, id)).returning();
  return Response.json({ user: cleanUser(row) });
}

export async function DELETE(req: Request) {
  await guard();
  const id = Number(new URL(req.url).searchParams.get("id"));
  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (target?.email === ROOT_ADMIN_EMAIL) return Response.json({ error: "The root Super Admin account cannot be deleted." }, { status: 403 });
  await db.delete(users).where(eq(users.id, id));
  return Response.json({ ok: true });
}
