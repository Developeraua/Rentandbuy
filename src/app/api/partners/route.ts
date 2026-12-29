import { db } from "@/db";
import { partners } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";

export const dynamic = "force-dynamic";

async function guardAdmin() {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u || u.role !== "super_admin" || u.status !== "active") return null;
  return u;
}

export async function GET() {
  await ensureSeed();
  const rows = await db.select().from(partners).orderBy(asc(partners.sortOrder), asc(partners.id));
  return Response.json({ partners: rows });
}

export async function POST(req: Request) {
  const admin = await guardAdmin();
  if (!admin) return Response.json({ error: "Active Super Admin only" }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  if (!b.name?.trim()) return Response.json({ error: "Partner name is required." }, { status: 400 });
  if (!b.imageUrl?.trim()) return Response.json({ error: "Logo image is required (upload a file or paste an image URL)." }, { status: 400 });
  if (String(b.imageUrl).length > 3_000_000) return Response.json({ error: "Logo image is too large (max ~2MB). Please compress it first." }, { status: 400 });
  const count = await db.select().from(partners);
  const [row] = await db.insert(partners).values({
    name: b.name.trim(), note: (b.note || "").trim(), imageUrl: String(b.imageUrl).trim(), sortOrder: count.length,
  }).returning();
  return Response.json({ partner: row }, { status: 201 });
}

export async function DELETE(req: Request) {
  const admin = await guardAdmin();
  if (!admin) return Response.json({ error: "Active Super Admin only" }, { status: 403 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  await db.delete(partners).where(eq(partners.id, id));
  return Response.json({ ok: true });
}
