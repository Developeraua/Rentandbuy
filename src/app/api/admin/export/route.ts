import { db } from "@/db";
import { users, listings, payments, bookingRequests, messages, unlocks } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { cleanUser } from "@/lib/helpers";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "super_admin") return Response.json({ error: "Super Admin only" }, { status: 403 });
  const format = new URL(req.url).searchParams.get("format") || "json";
  const [u, l, p, b, m, un] = await Promise.all([
    db.select().from(users), db.select().from(listings), db.select().from(payments),
    db.select().from(bookingRequests), db.select().from(messages), db.select().from(unlocks),
  ]);
  const data = { exportedAt: new Date().toISOString(), users: u.map(cleanUser), listings: l, payments: p, bookings: b, messages: m, unlocks: un };
  if (format === "csv") {
    const rows = [["Listing ID", "Category", "Name", "Price", "Location", "Date"], ...l.map((x: any) => [x.id, x.category, x.nameType, x.price, x.location, x.createdAt])];
    const csv = rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    return new Response(csv, { headers: { "Content-Type": "text/csv", "Content-Disposition": "attachment; filename=rentandbuy-listings.csv" } });
  }
  return new Response(JSON.stringify(data, null, 2), { headers: { "Content-Type": "application/json", "Content-Disposition": "attachment; filename=rentandbuy-export.json" } });
}
