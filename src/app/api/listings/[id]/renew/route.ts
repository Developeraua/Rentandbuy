import { db } from "@/db";
import { listings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";
import { renewListing } from "@/lib/expiry";

export const dynamic = "force-dynamic";

/** POST /api/listings/:id/renew — extend expiry by 30 days from today. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await ensureSeed();
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in to renew a listing." }, { status: 401 });

  const { id } = await params;
  const rows = await db.select().from(listings).where(eq(listings.id, Number(id))).limit(1);
  if (!rows[0]) return Response.json({ error: "Listing not found" }, { status: 404 });
  const l = rows[0];
  if (user.id !== l.vendorId && user.role !== "super_admin")
    return Response.json({ error: "You can only renew your own listings." }, { status: 403 });

  const row = await renewListing(l.id);
  return Response.json({
    ok: true,
    listing: row,
    expiresAt: row?.expiresAt,
    message: `Renewed — now expires ${new Date(row!.expiresAt!).toLocaleString("en-NG")}`,
  });
}
