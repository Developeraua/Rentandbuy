import { db } from "@/db";
import { payments, unlocks } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";

export const dynamic = "force-dynamic";
export async function GET() {
  await ensureSeed();
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
  const pays = user.role === "super_admin"
    ? await db.select().from(payments).orderBy(desc(payments.id))
    : await db.select().from(payments).where(eq(payments.userId, user.id)).orderBy(desc(payments.id));
  const myUnlocks = user.role === "super_admin" ? await db.select().from(unlocks) : await db.select().from(unlocks).where(eq(unlocks.userId, user.id));
  return Response.json({ payments: pays, unlocks: myUnlocks });
}
