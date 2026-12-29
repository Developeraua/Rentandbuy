import { getCurrentUser } from "@/lib/auth";
import { ensureSeed, getSettings } from "@/lib/seed";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeed();
  const s = await getSettings();
  return Response.json({ photo: s.founder_photo || "" });
}

export async function PATCH(req: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "super_admin" || admin.status !== "active")
    return Response.json({ error: "Active Super Admin only" }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const photo = String(b.photo ?? "");
  if (photo.length > 4_000_000) return Response.json({ error: "Photo too large (max ~3MB). Please compress it first." }, { status: 400 });
  const ex = await db.select().from(siteSettings).where(eq(siteSettings.key, "founder_photo")).limit(1);
  if (ex[0]) await db.update(siteSettings).set({ value: photo }).where(eq(siteSettings.key, "founder_photo"));
  else await db.insert(siteSettings).values({ key: "founder_photo", value: photo });
  return Response.json({ ok: true, photo });
}
