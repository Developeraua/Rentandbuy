import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { isValidNigerianPhone, normalizePhone, cleanUser } from "@/lib/helpers";

export const dynamic = "force-dynamic";
export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const patch: any = {};
  if (b.name?.trim()) patch.name = b.name.trim();
  if (b.company !== undefined) patch.company = b.company;
  if (b.serviceType !== undefined) patch.serviceType = b.serviceType;
  if (b.phone) {
    if (!isValidNigerianPhone(b.phone)) return Response.json({ error: "Enter a valid Nigerian phone number." }, { status: 400 });
    patch.phone = normalizePhone(b.phone);
  }
  const [row] = await db.update(users).set(patch).where(eq(users.id, user.id)).returning();
  return Response.json({ user: cleanUser(row) });
}
